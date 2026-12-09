import type { PatientRecord, VitalsRow } from "@/services/demo/interfaces/demo.interface";

/** Per-patient view at a given replay hour. */
export interface PatientSnapshot {
  id: string;
  risk: number[];          // risk up to and including the current hour
  current: number;
  vitals: Partial<VitalsRow>;
  alerting: boolean;
  alertHour: number | null; // first hour the threshold was crossed during this replay
  note: PatientRecord["note"];
  onsetHour: number | null;
}

export function snapshotAt(p: PatientRecord, hour: number, threshold: number): PatientSnapshot {
  const h = Math.min(hour, p.risk.length - 1);
  const risk = p.risk.slice(0, h + 1);
  const firstCross = risk.findIndex((r) => r >= threshold);
  return {
    id: p.patient_id, risk, current: risk[h] ?? 0, vitals: p.vitals[h] ?? {},
    alerting: (risk[h] ?? 0) >= threshold, alertHour: firstCross >= 0 ? firstCross : null,
    note: p.alert_hour != null && h >= p.alert_hour ? p.note : null, onsetHour: p.onset_hour,
  };
}

export const leadHours = (p: PatientRecord) =>
  p.alert_hour != null && p.onset_hour != null ? p.onset_hour - p.alert_hour : null;

export const sortByRisk = (a: PatientSnapshot, b: PatientSnapshot) => b.current - a.current;
