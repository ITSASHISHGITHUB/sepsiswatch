"""Train and compare: qSOFA-lite rule vs XGBoost vs GRU.

Usage:  python -m ml.train --data data/setA  [--epochs 8]
`--data` can be a folder of p*.psv files, a .zip of that folder, or the combined .gz file.
Writes artifacts/results.json, artifacts/gru.pt, artifacts/norm.json, artifacts/xgb.json
and a small set of test patients for the dashboard replay.
"""
from __future__ import annotations

import argparse
import json
import time
import zipfile
from pathlib import Path

import numpy as np
import pandas as pd
import torch
import xgboost as xgb
from torch import nn

from .data import LABEL, load_combined, load_psv_dir, patient_split
from .features import build_features, qsofa_lite_score
from .gru import N_FEATURES, Normaliser, SepsisGRU, patient_tensor
from .metrics import alert_stats, hourly_metrics, pick_threshold

ART = Path(__file__).resolve().parent.parent / "artifacts"


def load_any(path: str) -> pd.DataFrame:
    p = Path(path)
    if p.is_dir():
        return load_psv_dir(p)
    if p.suffix == ".zip":
        out = p.with_suffix("")
        if not out.exists():
            with zipfile.ZipFile(p) as z:
                z.extractall(out)
        dirs = [d for d in out.rglob("*") if d.is_dir() and any(d.glob("p*.psv"))] or [out]
        return pd.concat([load_psv_dir(d) for d in dirs], ignore_index=True)
    return load_combined(p)


def evaluate(name, frame, p_val, p_test, val, test, results):
    v = pd.DataFrame({"patient_id": val["patient_id"].to_numpy(), "hour": val["hour"].to_numpy(),
                      "y": val[LABEL].to_numpy(), "p": p_val})
    t = pd.DataFrame({"patient_id": test["patient_id"].to_numpy(), "hour": test["hour"].to_numpy(),
                      "y": test[LABEL].to_numpy(), "p": p_test})
    thr = pick_threshold(v)
    results[name] = {**hourly_metrics(t["y"], t["p"]), **alert_stats(t, thr)}
    print(name, json.dumps(results[name], indent=1))
    return t


def batches(tensors, labels, bs, shuffle, rng):
    idx = np.arange(len(tensors))
    if shuffle:
        rng.shuffle(idx)
    for i in range(0, len(idx), bs):
        chunk = idx[i:i + bs]
        T = max(len(tensors[j]) for j in chunk)
        x = np.zeros((len(chunk), T, N_FEATURES), np.float32)
        y = np.zeros((len(chunk), T), np.float32)
        m = np.zeros((len(chunk), T), np.float32)
        for k, j in enumerate(chunk):
            n = len(tensors[j]); x[k, :n] = tensors[j]; y[k, :n] = labels[j]; m[k, :n] = 1
        yield torch.from_numpy(x), torch.from_numpy(y), torch.from_numpy(m), chunk


def gru_predict(model, tensors):
    model.eval(); out = []
    with torch.no_grad():
        for x, _, m, chunk in batches(tensors, [np.zeros(len(t)) for t in tensors], 256, False, None):
            prob = torch.sigmoid(model(x)[0]).numpy()
            for k, j in enumerate(chunk):
                out.append(prob[k, :len(tensors[j])])
    return np.concatenate(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True)
    ap.add_argument("--epochs", type=int, default=8)
    ap.add_argument("--max-patients", type=int, default=0)
    a = ap.parse_args()
    ART.mkdir(exist_ok=True)
    torch.manual_seed(7); rng = np.random.default_rng(7)

    t0 = time.time()
    raw = load_any(a.data).sort_values(["patient_id", "hour"]).reset_index(drop=True)
    if a.max_patients:
        keep = raw["patient_id"].drop_duplicates().iloc[:a.max_patients]
        raw = raw[raw["patient_id"].isin(keep)].reset_index(drop=True)
    split = patient_split(raw)
    print(f"loaded {raw['patient_id'].nunique()} patients, {len(raw)} hours in {time.time()-t0:.0f}s")
    parts = {k: raw[raw["patient_id"].isin(v)].reset_index(drop=True) for k, v in split.items()}
    tr, va, te = parts["train"], parts["val"], parts["test"]
    results = {"data": {k: {"patients": int(v["patient_id"].nunique()), "hours": int(len(v)),
                            "septic_patients": int(v.groupby("patient_id")[LABEL].max().sum())}
                        for k, v in parts.items()}}

    # 1. Bedside rule baseline.
    evaluate("qsofa_lite", None, qsofa_lite_score(va), qsofa_lite_score(te), va, te, results)

    # 2. XGBoost on hand-built features.
    F = {k: build_features(v) for k, v in parts.items()}
    cols = [c for c in F["train"].columns if c not in ("patient_id", "hour", LABEL)]
    pos_w = float((F["train"][LABEL] == 0).sum() / max((F["train"][LABEL] == 1).sum(), 1))
    clf = xgb.XGBClassifier(n_estimators=400, max_depth=6, learning_rate=0.05, subsample=0.8,
                            colsample_bytree=0.8, scale_pos_weight=pos_w, eval_metric="aucpr",
                            tree_method="hist", n_jobs=2, early_stopping_rounds=40)
    clf.fit(F["train"][cols], F["train"][LABEL], eval_set=[(F["val"][cols], F["val"][LABEL])], verbose=False)
    evaluate("xgboost", None, clf.predict_proba(F["val"][cols])[:, 1], clf.predict_proba(F["test"][cols])[:, 1],
             F["val"], F["test"], results)
    clf.save_model(ART / "xgb.json")
    imp = sorted(zip(cols, clf.feature_importances_), key=lambda x: -x[1])[:15]
    results["xgboost"]["top_features"] = [[c, float(v)] for c, v in imp]

    # 3. GRU on the raw hourly sequence.
    norm = Normaliser().fit(tr)
    def tens(d):
        T, Y = [], []
        for _, g in d.groupby("patient_id", sort=True):
            T.append(patient_tensor(g, norm)); Y.append(g.sort_values("hour")[LABEL].to_numpy(np.float32))
        return T, Y
    Ttr, Ytr = tens(tr); Tva, Yva = tens(va); Tte, Yte = tens(te)
    model = SepsisGRU()
    opt = torch.optim.AdamW(model.parameters(), lr=2e-3, weight_decay=1e-4)
    lossf = nn.BCEWithLogitsLoss(reduction="none", pos_weight=torch.tensor(min(pos_w, 30.0)))
    best, best_state, history = -1, None, []
    for ep in range(a.epochs):
        model.train(); tot = 0
        for x, y, m, _ in batches(Ttr, Ytr, 64, True, rng):
            logit, _ = model(x)
            loss = (lossf(logit, y) * m).sum() / m.sum()
            opt.zero_grad(); loss.backward(); nn.utils.clip_grad_norm_(model.parameters(), 1.0); opt.step()
            tot += loss.item()
        pv = gru_predict(model, Tva)
        auprc = hourly_metrics(np.concatenate(Yva), pv)["auprc"]
        history.append({"epoch": ep + 1, "train_loss": tot, "val_auprc": auprc})
        print(f"epoch {ep+1} loss {tot:.1f} val AUPRC {auprc:.4f}")
        if auprc > best:
            best, best_state = auprc, {k: v.clone() for k, v in model.state_dict().items()}
    model.load_state_dict(best_state)
    # Sort val/test frames the same way the tensors were built (patient, hour).
    va_s = va.sort_values(["patient_id", "hour"]); te_s = te.sort_values(["patient_id", "hour"])
    evaluate("gru", None, gru_predict(model, Tva), gru_predict(model, Tte), va_s, te_s, results)
    results["gru"]["history"] = history
    torch.save(model.state_dict(), ART / "gru.pt")
    json.dump({**norm.to_dict(), "threshold": results["gru"]["threshold"]}, open(ART / "norm.json", "w"))

    # Replay set for the dashboard: a few test patients, septic and not, raw hourly rows.
    sep = te.groupby("patient_id")[LABEL].max()
    pick = list(sep[sep == 1].index[:6]) + list(sep[sep == 0].index[:6])
    te[te["patient_id"].isin(pick)].to_json(ART / "replay.json", orient="records")

    json.dump(results, open(ART / "results.json", "w"), indent=1)
    print(f"done in {time.time()-t0:.0f}s")


if __name__ == "__main__":
    main()
