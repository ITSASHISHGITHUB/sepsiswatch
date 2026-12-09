"""Writes FAKE patient files in the PhysioNet format, only to smoke-test the pipeline.
These are not real patients and no result from them means anything."""
import sys
from pathlib import Path

import numpy as np

COLS = ("HR|O2Sat|Temp|SBP|MAP|DBP|Resp|EtCO2|BaseExcess|HCO3|FiO2|pH|PaCO2|SaO2|AST|BUN|Alkalinephos|"
        "Calcium|Chloride|Creatinine|Bilirubin_direct|Glucose|Lactate|Magnesium|Phosphate|Potassium|"
        "Bilirubin_total|TroponinI|Hct|Hgb|PTT|WBC|Fibrinogen|Platelets|Age|Gender|Unit1|Unit2|"
        "HospAdmTime|ICULOS|SepsisLabel").split("|")


def main(out: str, n: int = 300):
    rng = np.random.default_rng(0)
    out = Path(out); out.mkdir(parents=True, exist_ok=True)
    for i in range(n):
        T = int(rng.integers(15, 60)); septic = rng.random() < 0.12
        onset = int(rng.integers(10, T)) if septic else None
        rows = []
        for t in range(T):
            drift = max(0, t - (onset - 12)) / 12 if septic else 0
            v = {c: np.nan for c in COLS}
            v.update(HR=80 + 25 * drift + rng.normal(0, 5), O2Sat=97 - 3 * drift + rng.normal(0, 1),
                     Temp=37 + 1.2 * drift + rng.normal(0, .2), SBP=120 - 25 * drift + rng.normal(0, 6),
                     MAP=85 - 18 * drift + rng.normal(0, 4), DBP=70 + rng.normal(0, 4),
                     Resp=16 + 8 * drift + rng.normal(0, 2), Age=60, Gender=1, Unit1=1, Unit2=0,
                     HospAdmTime=-5, ICULOS=t + 1,
                     SepsisLabel=int(septic and t >= onset - 6))
            if t % 6 == 0:
                v["Lactate"] = 1.2 + 2.5 * drift + rng.normal(0, .3)
                v["WBC"] = 9 + 6 * drift + rng.normal(0, 1)
            rows.append("|".join("NaN" if (isinstance(v[c], float) and np.isnan(v[c])) else f"{v[c]:.2f}"
                                 if isinstance(v[c], float) else str(v[c]) for c in COLS))
        (out / f"p{i:06d}.psv").write_text("|".join(COLS) + "\n" + "\n".join(rows) + "\n")


if __name__ == "__main__":
    main(sys.argv[1])
