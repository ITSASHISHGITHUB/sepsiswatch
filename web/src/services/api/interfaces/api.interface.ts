import type { AlertNoteData, VitalsRow } from "@/services/demo/interfaces/demo.interface";

export interface ReplayFramePatient {
  patient_id: string; hour: number; risk: number; alert: boolean; septic_label: number;
  vitals: Partial<Record<keyof VitalsRow, number | null>>;
}
export interface ReplayFrame { hour?: number; threshold?: number; patients?: ReplayFramePatient[]; done?: boolean }
export interface ExplainResponse extends AlertNoteData { risk: number }
export interface LoginResponse { access_token: string; role: string }
