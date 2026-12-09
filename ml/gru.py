"""GRU model that reads a patient's hourly record and outputs a sepsis risk every hour."""
from __future__ import annotations

import numpy as np
import pandas as pd
import torch
from torch import nn

from .data import DEMO, MEASURED

STATIC = ["Age", "Gender", "HospAdmTime"]


class Normaliser:
    """Mean/std from the training set only, saved with the model for serving."""

    def fit(self, df: pd.DataFrame):
        cols = MEASURED + STATIC + ["ICULOS"]
        self.cols = cols
        self.mean = df[cols].mean().fillna(0).to_dict()
        self.std = df[cols].std().replace(0, 1).fillna(1).to_dict()
        return self

    def to_dict(self):
        return {"cols": self.cols, "mean": self.mean, "std": self.std}

    @classmethod
    def from_dict(cls, d):
        n = cls(); n.cols, n.mean, n.std = d["cols"], d["mean"], d["std"]; return n


def patient_tensor(p: pd.DataFrame, norm: Normaliser) -> np.ndarray:
    """One patient -> [hours, features]: forward-filled z-scores (missing -> 0, the mean)
    plus a 0/1 mask saying whether each measurement was actually taken that hour."""
    p = p.sort_values("hour")
    raw = p[MEASURED]
    mask = raw.notna().to_numpy(dtype=np.float32)
    ff = raw.ffill()
    z = np.stack([(ff[c].to_numpy(dtype=np.float32) - norm.mean[c]) / norm.std[c] for c in MEASURED], 1)
    z = np.nan_to_num(z, nan=0.0)
    extra = [((p[c].ffill().to_numpy(dtype=np.float32) - norm.mean[c]) / norm.std[c]) for c in STATIC + ["ICULOS"]]
    extra = np.nan_to_num(np.stack(extra, 1), nan=0.0)
    return np.concatenate([z, mask, extra], 1).astype(np.float32)


N_FEATURES = len(MEASURED) * 2 + len(STATIC) + 1


class SepsisGRU(nn.Module):
    def __init__(self, n_in: int = N_FEATURES, hidden: int = 96, layers: int = 2, dropout: float = 0.2):
        super().__init__()
        self.inp = nn.Sequential(nn.Linear(n_in, hidden), nn.ReLU())
        self.gru = nn.GRU(hidden, hidden, num_layers=layers, batch_first=True, dropout=dropout)
        self.head = nn.Sequential(nn.Dropout(dropout), nn.Linear(hidden, 1))

    def forward(self, x, h=None):
        out, h = self.gru(self.inp(x), h)
        return self.head(out).squeeze(-1), h
