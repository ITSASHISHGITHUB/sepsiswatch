"""Precompute everything the static demo needs, so it can run on free static hosting
(GitHub Pages) with no server: hourly risk for each replay patient, the alert hour,
the top drivers and the alert note at that hour, plus the model results.

Usage: python -m ml.export_static   ->  web/public/data/demo.json
"""
import json
import math
from pathlib import Path

from api.engine import Engine
from api.notes import write_note

ROOT = Path(__file__).resolve().parent.parent
SHOWN = ["HR", "MAP", "Resp", "Temp", "O2Sat", "Lactate"]


def clean(v):
    return None if v is None or (isinstance(v, float) and math.isnan(v)) else round(float(v), 1)


def main():
    eng = Engine()
    out = {"threshold": eng.threshold, "patients": [],
           "results": json.load(open(ROOT / "artifacts" / "results.json"))}
    for pid, g in eng.replay.groupby("patient_id"):
        g = g.sort_values("hour").reset_index(drop=True)
        risk = eng.risk_series(g)
        filled = g[SHOWN].ffill()
        alert_hour = next((int(h) for h, r in enumerate(risk) if r >= eng.threshold), None)
        note = None
        if alert_hour is not None:
            rows = g.iloc[: alert_hour + 1]
            drivers = eng.drivers(rows)
            note = write_note(str(pid), alert_hour, float(risk[alert_hour]), drivers, eng.threshold)
            note["drivers"] = drivers
        onset = g.index[g["SepsisLabel"] == 1]
        out["patients"].append({
            "patient_id": str(pid),
            "risk": [round(float(r), 4) for r in risk],
            "vitals": [{c: clean(filled.iloc[i][c]) for c in SHOWN} for i in range(len(g))],
            "alert_hour": alert_hour,
            "onset_hour": int(onset[0]) + 6 if len(onset) else None,
            "note": note,
        })
    dest = ROOT / "web" / "public" / "data"
    dest.mkdir(parents=True, exist_ok=True)
    json.dump(out, open(dest / "demo.json", "w"))
    print("wrote", dest / "demo.json", len(out["patients"]), "patients")


if __name__ == "__main__":
    main()
