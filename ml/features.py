"""Hand-built features for the XGBoost baseline.

Every feature at hour t uses only data from hours <= t, so nothing leaks from the future.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from .data import DEMO, LABS, MEASURED, VITALS

TREND_VITALS = ["HR", "O2Sat", "Temp", "SBP", "MAP", "Resp"]


def build_features(raw: pd.DataFrame) -> pd.DataFrame:
    df = raw.sort_values(["patient_id", "hour"]).copy()
    g = df.groupby("patient_id")

    # How long since each lab was last measured (missingness is informative in the ICU).
    feats = {}
    for c in LABS + VITALS:
        measured = df[c].notna()
        last_idx = df["hour"].where(measured)
        last_idx = last_idx.groupby(df["patient_id"]).ffill()
        feats[f"{c}_age"] = (df["hour"] - last_idx).fillna(999)

    ff = df[MEASURED].groupby(df["patient_id"]).ffill()
    for c in MEASURED:
        feats[c] = ff[c]

    # 6-hour rolling statistics and slope for the main vitals.
    for c in TREND_VITALS:
        s = ff[c]
        roll = s.groupby(df["patient_id"]).rolling(6, min_periods=1)
        feats[f"{c}_mean6"] = roll.mean().reset_index(level=0, drop=True)
        feats[f"{c}_min6"] = roll.min().reset_index(level=0, drop=True)
        feats[f"{c}_max6"] = roll.max().reset_index(level=0, drop=True)
        feats[f"{c}_delta6"] = s - s.groupby(df["patient_id"]).shift(6)

    # Simple clinical combinations.
    feats["shock_index"] = ff["HR"] / ff["SBP"]
    feats["qsofa_lite"] = (ff["Resp"] >= 22).astype(float) + (ff["SBP"] <= 100).astype(float)

    for c in DEMO:
        feats[c] = df[c]

    out = pd.DataFrame(feats, index=df.index)
    out.insert(0, "patient_id", df["patient_id"])
    out.insert(1, "hour", df["hour"])
    out["SepsisLabel"] = df["SepsisLabel"]
    return out


def qsofa_lite_score(raw: pd.DataFrame) -> np.ndarray:
    """Bedside-rule baseline. Real qSOFA has 3 criteria; GCS (mental status) is not in
    this dataset, so this uses the two available ones: Resp >= 22 and SBP <= 100.
    Returns 0, 0.5 or 1."""
    df = raw.sort_values(["patient_id", "hour"])
    ff = df[["Resp", "SBP"]].groupby(df["patient_id"]).ffill()
    s = (ff["Resp"] >= 22).astype(float) + (ff["SBP"] <= 100).astype(float)
    return (s / 2).to_numpy()
