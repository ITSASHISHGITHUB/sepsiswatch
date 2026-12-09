"""Loads the trained GRU and scores patients hour by hour, plus 'why' explanations."""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import pandas as pd
import torch

from ml.data import MEASURED
from ml.gru import Normaliser, SepsisGRU, patient_tensor

ART = Path(__file__).resolve().parent.parent / "artifacts"

# Variables we try to explain with, and how they read to a nurse.
KEY_VARS = {"HR": "heart rate", "MAP": "mean arterial pressure", "SBP": "systolic BP",
            "Resp": "respiratory rate", "Temp": "temperature", "O2Sat": "SpO2",
            "Lactate": "lactate", "WBC": "white cell count", "Creatinine": "creatinine",
            "Platelets": "platelets", "Bilirubin_total": "bilirubin"}
UNITS = {"HR": "bpm", "MAP": "mmHg", "SBP": "mmHg", "Resp": "/min", "Temp": "°C", "O2Sat": "%",
         "Lactate": "mmol/L", "WBC": "×10⁹/L", "Creatinine": "mg/dL", "Platelets": "×10⁹/L",
         "Bilirubin_total": "mg/dL"}


class Engine:
    def __init__(self, art: Path = ART):
        meta = json.load(open(art / "norm.json"))
        self.norm = Normaliser.from_dict(meta)
        self.threshold = float(meta["threshold"])
        self.model = SepsisGRU()
        self.model.load_state_dict(torch.load(art / "gru.pt", map_location="cpu"))
        self.model.eval()
        replay = art / "replay.json"
        self.replay = pd.read_json(replay) if replay.exists() else pd.DataFrame()

    @torch.no_grad()
    def risk_series(self, rows: pd.DataFrame) -> np.ndarray:
        x = torch.from_numpy(patient_tensor(rows, self.norm)).unsqueeze(0)
        return torch.sigmoid(self.model(x)[0])[0].numpy()

    def risk_now(self, rows: pd.DataFrame) -> float:
        return float(self.risk_series(rows)[-1])

    def drivers(self, rows: pd.DataFrame, top: int = 3) -> list[dict]:
        """Occlusion: hide one variable's history and see how much the current risk drops.
        Big drop = that variable is pushing the risk up."""
        base = self.risk_now(rows)
        out = []
        for c, label in KEY_VARS.items():
            if rows[c].notna().sum() == 0:
                continue
            hidden = rows.copy(); hidden[c] = np.nan
            delta = base - self.risk_now(hidden)
            if delta <= 0:
                continue
            series = rows[c].dropna()
            first6 = rows[c].iloc[max(0, len(rows) - 7):].dropna()
            out.append({"var": c, "label": label, "unit": UNITS[c], "impact": round(float(delta), 3),
                        "latest": round(float(series.iloc[-1]), 1),
                        "six_hours_ago": round(float(first6.iloc[0]), 1) if len(first6) > 1 else None})
        return sorted(out, key=lambda d: -d["impact"])[:top]
