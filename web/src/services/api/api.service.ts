import { API_URL, WS_URL } from "@/utils/constants";
import type { ExplainResponse, LoginResponse, ReplayFrame } from "./interfaces/api.interface";

let token: string | null = null;

/** Free-tier servers sleep when idle. Subscribers (the wake-up banner) hear about every retry. */
type WakeListener = (attempt: number, max: number) => void;
const wakeListeners = new Set<WakeListener>();
export const onWake = (l: WakeListener) => { wakeListeners.add(l); return () => { wakeListeners.delete(l); }; };
const notifyWake = (attempt: number, max: number) => wakeListeners.forEach((l) => l(attempt, max));
const MAX_TRIES = 8;
const backoffMs = (i: number) => Math.min(2000 * 2 ** i, 15000);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** fetch with exponential backoff on network errors and 502/503/504 (cold start). */
async function fetchRetry(url: string, init: RequestInit): Promise<Response> {
  let last: unknown;
  for (let i = 0; i < MAX_TRIES; i++) {
    try {
      const r = await fetch(url, init);
      if (![502, 503, 504].includes(r.status)) { if (i > 0) notifyWake(0, MAX_TRIES); return r; }
      last = new Error(`HTTP ${r.status}`);
    } catch (e) { last = e; }
    notifyWake(i + 1, MAX_TRIES);
    await sleep(backoffMs(i));
  }
  notifyWake(0, MAX_TRIES);
  throw last instanceof Error ? last : new Error("server unreachable");
}

/** Wake the gateway (and through it, nothing else) as soon as the live page opens. */
export const warmUp = () => fetchRetry(`${API_URL}/health`, {}).then(() => undefined).catch(() => undefined);

/** Live mode: logs into the gateway with the demo clinician account (demo-only credentials). */
async function ensureToken(): Promise<string> {
  if (token) return token;
  const r = await fetchRetry(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: process.env.NEXT_PUBLIC_DEMO_USER || "clinician",
      password: process.env.NEXT_PUBLIC_DEMO_PASSWORD || "clinician-demo",
    }),
  });
  if (!r.ok) throw new Error(`login failed: ${r.status}`);
  token = ((await r.json()) as LoginResponse).access_token;
  return token;
}

async function authed<T>(path: string, init: RequestInit = {}): Promise<T> {
  const t = await ensureToken();
  const r = await fetchRetry(`${API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}`, ...(init.headers || {}) },
  });
  if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
  return r.json() as Promise<T>;
}

export const explainAlert = (patient_id: string, hour: number) =>
  authed<ExplainResponse>("/alerts/explain", { method: "POST", body: JSON.stringify({ patient_id, hour }) });

/** WebSocket replay (FastAPI). If the socket closes before any frame arrives the API is probably asleep: retry with backoff. */
export function openReplaySocket(secondsPerHour: number, onFrame: (f: ReplayFrame) => void, onClose: () => void) {
  const base = WS_URL || API_URL.replace(/^http/, "ws");
  let ws: WebSocket | null = null;
  let stopped = false;
  let tries = 0;
  let gotFrame = false;
  const connect = () => {
    ws = new WebSocket(`${base}/ws/replay?seconds_per_hour=${secondsPerHour}`);
    ws.onmessage = (e) => { if (!gotFrame) { gotFrame = true; notifyWake(0, MAX_TRIES); } onFrame(JSON.parse(e.data)); };
    ws.onclose = ws.onerror = () => {
      if (stopped) return;
      if (!gotFrame && tries < MAX_TRIES) { notifyWake(++tries, MAX_TRIES); setTimeout(() => !stopped && connect(), backoffMs(tries - 1)); return; }
      onClose();
    };
  };
  connect();
  return () => { stopped = true; ws?.close(); notifyWake(0, MAX_TRIES); };
}
