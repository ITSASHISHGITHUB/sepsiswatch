import type { DemoData, ModelMetrics } from "@/services/demo/interfaces/demo.interface";
import { MODEL_LABELS } from "@/utils/helpers";

export const modelRows = (d: DemoData): (ModelMetrics & { key: string; name: string })[] =>
  (["qsofa_lite", "xgboost", "gru"] as const).map((k) => ({ ...d.results[k], key: k, name: MODEL_LABELS[k] }));

export const maxHours = (d: DemoData) => Math.max(...d.patients.map((p) => p.risk.length));
