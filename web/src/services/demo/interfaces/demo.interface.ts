export type VitalsRow = Record<"HR" | "MAP" | "Resp" | "Temp" | "O2Sat" | "Lactate", number | null>;
export interface Driver { var: string; label: string; unit: string; impact: number; latest: number | null; six_hours_ago: number | null }
export interface AlertNoteData { note: string; source: string; facts: string; drivers: Driver[] }
export interface PatientRecord {
  patient_id: string; risk: number[]; vitals: VitalsRow[];
  alert_hour: number | null; onset_hour: number | null; note: AlertNoteData | null;
}
export interface SplitCounts { patients: number; hours: number; septic_patients: number }
export interface ModelMetrics {
  auroc: number; auprc: number; prevalence?: number; threshold: number; sensitivity: number;
  median_lead_hours: number | null; false_alerts_per_patient_day: number; septic_patients: number;
}
export interface DemoResults {
  data: { train: SplitCounts; val: SplitCounts; test: SplitCounts };
  qsofa_lite: ModelMetrics;
  xgboost: ModelMetrics & { top_features: [string, number][] };
  gru: ModelMetrics & { history: { epoch: number; train_loss: number; val_auprc: number }[] };
}
export interface DemoData { threshold: number; results: DemoResults; patients: PatientRecord[] }
