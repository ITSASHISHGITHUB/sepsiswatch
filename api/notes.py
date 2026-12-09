"""Turns model drivers into a short nurse-style alert note with an LLM.

Guardrails:
- The LLM only gets the facts below, and must quote numbers from them.
- After generation, every number in the note is checked against the facts;
  if any number was invented, the note is replaced by a template.
- Every note ends with a decision-support disclaimer.
Provider order: Groq (GROQ_API_KEY), then a local Ollama (OLLAMA_URL), then the template.
"""
from __future__ import annotations

import os
import re

import httpx

DISCLAIMER = "Decision support only. Not a diagnosis; clinical assessment required."

SYSTEM = ("You write ICU early-warning notes for nurses. Use only the facts given. "
          "Quote numbers exactly as given and never add new numbers, diagnoses or treatments. "
          "Write 2-3 short sentences in SBAR style: situation, then the main reasons.")


def facts_text(pid: str, hour: int, risk: float, drivers: list[dict], thr: float) -> str:
    state = "above" if risk >= thr else "below"
    lines = [f"Patient {pid}, ICU hour {hour}. Sepsis risk score {risk:.2f}, {state} the alert threshold of {thr:.2f}."]
    for d in drivers:
        trend = f", was {d['six_hours_ago']} {d['unit']} about 6 hours ago" if d["six_hours_ago"] is not None else ""
        lines.append(f"- {d['label']}: {d['latest']} {d['unit']}{trend}")
    return "\n".join(lines)


def template(pid, hour, risk, drivers, thr) -> str:
    reasons = "; ".join(
        f"{d['label']} {d['latest']} {d['unit']}" + (f" (from {d['six_hours_ago']})" if d["six_hours_ago"] is not None else "")
        for d in drivers) or "no single dominant variable"
    state = "is above" if risk >= thr else "is below"
    return f"Patient {pid}, ICU hour {hour}: sepsis risk {risk:.2f} {state} the alert threshold of {thr:.2f}. Main contributors: {reasons}."


def numbers_ok(note: str, facts: str) -> bool:
    allowed = set(re.findall(r"\d+(?:\.\d+)?", facts))
    return all(n in allowed for n in re.findall(r"\d+(?:\.\d+)?", note))


def _call(messages) -> tuple[str, str] | None:
    if os.getenv("GROQ_API_KEY"):
        r = httpx.post("https://api.groq.com/openai/v1/chat/completions", timeout=15,
                       headers={"Authorization": f"Bearer {os.environ['GROQ_API_KEY']}"},
                       json={"model": os.getenv("GROQ_MODEL", "llama-3.1-8b-instant"),
                             "messages": messages, "temperature": 0.1, "max_tokens": 160})
        r.raise_for_status()
        return r.json()["choices"][0]["message"]["content"].strip(), "groq"
    if os.getenv("OLLAMA_URL"):
        r = httpx.post(f"{os.environ['OLLAMA_URL'].rstrip('/')}/api/chat", timeout=30,
                       json={"model": os.getenv("OLLAMA_MODEL", "gemma3:4b"), "messages": messages,
                             "stream": False, "options": {"temperature": 0.1}})
        r.raise_for_status()
        return r.json()["message"]["content"].strip(), "ollama"
    return None


def write_note(pid: str, hour: int, risk: float, drivers: list[dict], thr: float) -> dict:
    facts = facts_text(pid, hour, risk, drivers, thr)
    source, text = "template", template(pid, hour, risk, drivers, thr)
    try:
        got = _call([{"role": "system", "content": SYSTEM}, {"role": "user", "content": facts}])
        if got:
            note, provider = got
            if numbers_ok(note, facts):
                source, text = provider, note
            else:
                source = f"template (rejected {provider} output with invented numbers)"
    except Exception as e:  # provider down or slow: the template still works
        source = f"template ({type(e).__name__})"
    return {"note": f"{text} {DISCLAIMER}", "source": source, "facts": facts}
