import { API_URL, WS_URL } from "@/utils/constants";
import type { ExplainResponse, LoginResponse, ReplayFrame } from "./interfaces/api.interface";

let token: string | null = null;

/** Live mode: logs into the gateway with the demo clinician account (demo-only credentials). */
async function ensureToken(): Promise<string> {
  if (token) return token;
  const r = await fetch(`${API_URL}/auth/login`, {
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
  const r = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}`, ...(init.headers || {}) },
  });
  if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
  return r.json() as Promise<T>;
}

export const explainAlert = (patient_id: string, hour: number) =>
  authed<ExplainResponse>("/alerts/explain", { method: "POST", body: JSON.stringify({ patient_id, hour }) });

/** WebSocket replay is served by the FastAPI service directly (WS_URL), or derived from API_URL. */
export function openReplaySocket(secondsPerHour: number, onFrame: (f: ReplayFrame) => void, onClose: () => void) {
  const base = WS_URL || API_URL.replace(/^http/, "ws");
  const ws = new WebSocket(`${base}/ws/replay?seconds_per_hour=${secondsPerHour}`);
  ws.onmessage = (e) => onFrame(JSON.parse(e.data));
  ws.onclose = onClose;
  ws.onerror = onClose;
  return () => ws.close();
}
