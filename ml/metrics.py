"""Evaluation that answers what an ICU team actually asks.

- AUROC / AUPRC at the patient-hour level (AUPRC matters because sepsis is rare).
- At an alert threshold chosen on the validation set:
  * sensitivity: share of septic patients who got an alert before onset,
  * lead time: hours between the first alert and clinical onset,
  * alert load: false alert episodes per non-septic patient per day.
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.metrics import average_precision_score, roc_auc_score


def hourly_metrics(y: np.ndarray, p: np.ndarray) -> dict:
    return {"auroc": float(roc_auc_score(y, p)), "auprc": float(average_precision_score(y, p)),
            "prevalence": float(np.mean(y))}


def _onset_hour(g: pd.DataFrame):
    """Clinical onset = first hour with label 1, plus 6 (the label is shifted 6h early)."""
    pos = g.loc[g["y"] == 1, "hour"]
    return None if pos.empty else int(pos.iloc[0]) + 6


def alert_stats(df: pd.DataFrame, thr: float) -> dict:
    """df has columns patient_id, hour, y, p."""
    caught, leads, septic = 0, [], 0
    false_episodes, non_septic_hours = 0, 0
    for _, g in df.sort_values(["patient_id", "hour"]).groupby("patient_id"):
        onset = _onset_hour(g)
        alert = (g["p"].to_numpy() >= thr)
        hours = g["hour"].to_numpy()
        if onset is not None:
            septic += 1
            before = alert & (hours < onset)
            if before.any():
                caught += 1
                leads.append(onset - hours[before.argmax()])
        else:
            non_septic_hours += len(g)
            rising = alert & ~np.r_[False, alert[:-1]]
            false_episodes += int(rising.sum())
    return {
        "threshold": float(thr),
        "sensitivity": caught / max(septic, 1),
        "median_lead_hours": float(np.median(leads)) if leads else 0.0,
        "false_alerts_per_patient_day": false_episodes / max(non_septic_hours / 24, 1e-9),
        "septic_patients": septic,
    }


def pick_threshold(df: pd.DataFrame, target_sensitivity: float = 0.8) -> float:
    """Highest threshold that still catches `target_sensitivity` of septic patients
    before onset (on the validation set), so alerts stay as rare as possible."""
    best = float(df["p"].min())
    for thr in np.quantile(df["p"], np.linspace(0.5, 0.999, 120)):
        if alert_stats(df, thr)["sensitivity"] >= target_sensitivity:
            best = float(thr)
    return best
