"""Load the PhysioNet 2019 Sepsis Challenge data and split it by patient.

The raw data is one pipe-separated file per ICU stay, one row per hour.
SepsisLabel is already shifted by the challenge organisers: it becomes 1 six hours
before the clinical sepsis onset (t_sepsis - 6). Predicting it at hour t therefore
means predicting sepsis 6 hours ahead.
"""
from __future__ import annotations

import gzip
import io
from pathlib import Path

import numpy as np
import pandas as pd

VITALS = ["HR", "O2Sat", "Temp", "SBP", "MAP", "DBP", "Resp", "EtCO2"]
LABS = ["BaseExcess", "HCO3", "FiO2", "pH", "PaCO2", "SaO2", "AST", "BUN", "Alkalinephos",
        "Calcium", "Chloride", "Creatinine", "Bilirubin_direct", "Glucose", "Lactate",
        "Magnesium", "Phosphate", "Potassium", "Bilirubin_total", "TroponinI", "Hct", "Hgb",
        "PTT", "WBC", "Fibrinogen", "Platelets"]
DEMO = ["Age", "Gender", "Unit1", "Unit2", "HospAdmTime", "ICULOS"]
MEASURED = VITALS + LABS
LABEL = "SepsisLabel"


def load_combined(path: str | Path) -> pd.DataFrame:
    """Read the combined file written by the browser download step.

    First line is the original PSV header; every other line is `patient_id|row`.
    """
    path = Path(path)
    opener = gzip.open if path.suffix == ".gz" else open
    with opener(path, "rt") as f:
        header = f.readline().strip().split("|")
        body = f.read()
    df = pd.read_csv(io.StringIO(body), sep="|", header=None, names=["patient_id"] + header,
                     na_values=["NaN"], low_memory=False)
    df["hour"] = df.groupby("patient_id").cumcount()
    return df


def load_psv_dir(directory: str | Path) -> pd.DataFrame:
    """Read a folder of original p*.psv files (the format PhysioNet ships)."""
    frames = []
    for p in sorted(Path(directory).glob("p*.psv")):
        d = pd.read_csv(p, sep="|")
        d.insert(0, "patient_id", p.stem)
        frames.append(d)
    df = pd.concat(frames, ignore_index=True)
    df["hour"] = df.groupby("patient_id").cumcount()
    return df


def patient_split(df: pd.DataFrame, seed: int = 7, frac=(0.7, 0.15, 0.15)):
    """Split by patient, never by row, so no patient appears in two sets.

    Stratified on whether the patient ever becomes septic, so every split has
    the same share of septic stays.
    """
    septic = df.groupby("patient_id")[LABEL].max()
    rng = np.random.default_rng(seed)
    out = {"train": [], "val": [], "test": []}
    for _, ids in septic.groupby(septic):
        ids = ids.index.to_numpy().copy()
        rng.shuffle(ids)
        n_tr = int(len(ids) * frac[0])
        n_va = int(len(ids) * frac[1])
        out["train"] += list(ids[:n_tr])
        out["val"] += list(ids[n_tr:n_tr + n_va])
        out["test"] += list(ids[n_tr + n_va:])
    return {k: set(v) for k, v in out.items()}


def forward_fill(df: pd.DataFrame) -> pd.DataFrame:
    """Carry each patient's last measurement forward in time (no look-ahead)."""
    df = df.sort_values(["patient_id", "hour"]).copy()
    df[MEASURED] = df.groupby("patient_id")[MEASURED].ffill()
    return df
