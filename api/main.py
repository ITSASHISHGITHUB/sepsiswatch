"""SepsisWatch API.

GET  /health
GET  /results              model comparison (from training)
POST /score                score one patient's hourly rows
WS   /ws/replay            replays test patients hour by hour, as if live
POST /explain              LLM alert note for a patient at an hour
Run: uvicorn api.main:app --port 8000
"""
from __future__ import annotations

import asyncio
import json
import os

import pandas as pd
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from .engine import ART, KEY_VARS, Engine
from .notes import write_note

app = FastAPI(title="SepsisWatch")
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("CORS_ORIGINS", "*").split(","),
                   allow_methods=["*"], allow_headers=["*"])
engine = Engine()
SHOWN = ["HR", "MAP", "Resp", "Temp", "O2Sat", "Lactate"]


class ScoreIn(BaseModel):
    rows: list[dict]


class ExplainIn(BaseModel):
    patient_id: str
    hour: int


@app.get("/health")
def health():
    return {"ok": True, "threshold": engine.threshold, "replay_patients": int(engine.replay["patient_id"].nunique()) if len(engine.replay) else 0}


@app.get("/results")
def results():
    return json.load(open(ART / "results.json"))


@app.post("/score")
def score(body: ScoreIn):
    rows = pd.DataFrame(body.rows)
    rows["hour"] = range(len(rows))
    for c in engine.norm.cols:
        if c not in rows:
            rows[c] = float("nan")
    s = engine.risk_series(rows)
    return {"risk": [round(float(v), 4) for v in s], "threshold": engine.threshold,
            "alert": bool(s[-1] >= engine.threshold)}


def _patient(pid: str) -> pd.DataFrame:
    return engine.replay[engine.replay["patient_id"] == pid].sort_values("hour")


@app.post("/explain")
def explain(body: ExplainIn):
    rows = _patient(body.patient_id)
    rows = rows[rows["hour"] <= body.hour]
    risk = engine.risk_now(rows)
    drivers = engine.drivers(rows)
    return {"risk": risk, "drivers": drivers, **write_note(body.patient_id, body.hour, risk, drivers, engine.threshold)}


@app.websocket("/ws/replay")
async def replay(ws: WebSocket):
    """Sends one message per ICU hour with every patient's latest vitals and risk."""
    await ws.accept()
    speed = float(ws.query_params.get("seconds_per_hour", "1.5"))
    pats = {pid: g.sort_values("hour").reset_index(drop=True) for pid, g in engine.replay.groupby("patient_id")}
    risks = {pid: engine.risk_series(g) for pid, g in pats.items()}
    horizon = max(len(g) for g in pats.values())
    try:
        for h in range(horizon):
            frame = []
            for pid, g in pats.items():
                if h >= len(g):
                    continue
                row = g.iloc[h]
                filled = g.iloc[: h + 1][SHOWN].ffill().iloc[-1]
                frame.append({"patient_id": pid, "hour": h, "risk": round(float(risks[pid][h]), 4),
                              "alert": bool(risks[pid][h] >= engine.threshold),
                              "septic_label": int(row["SepsisLabel"]),
                              "vitals": {c: (None if pd.isna(filled[c]) else round(float(filled[c]), 1)) for c in SHOWN}})
            await ws.send_json({"hour": h, "threshold": engine.threshold, "patients": frame})
            await asyncio.sleep(speed)
        await ws.send_json({"done": True})
    except WebSocketDisconnect:
        pass
