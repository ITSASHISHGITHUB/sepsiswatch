export const pct = (v: number | null | undefined, d = 1) => (v == null ? "n/a" : `${(v * 100).toFixed(d)}%`);
export const num = (v: number | null | undefined, d = 3) => (v == null ? "n/a" : v.toFixed(d));
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const MODEL_LABELS: Record<string, string> = { qsofa_lite: "qSOFA-lite (rule)", xgboost: "XGBoost", gru: "GRU" };
export const prettyFeature = (n: string) => n.replace(/_/g, " ");
