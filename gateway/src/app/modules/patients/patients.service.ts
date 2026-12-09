import { Injectable, NotFoundException } from '@nestjs/common';
import { ReplayFrame, ReplaySource } from './replay-source';

export interface PatientSeries {
  patient_id: string;
  risk: number[];
  vitals: Record<string, number | null>[];
  alert_hour: number | null;
}

const TTL_MS = 60_000;

@Injectable()
export class PatientsService {
  private cache: { at: number; threshold: number; patients: Map<string, PatientSeries> } | null = null;

  constructor(private readonly source: ReplaySource) {}

  private async load() {
    if (this.cache && Date.now() - this.cache.at < TTL_MS) return this.cache;
    const frames = await this.source.load();
    this.cache = { at: Date.now(), ...PatientsService.fold(frames) };
    return this.cache;
  }

  static fold(frames: ReplayFrame[]) {
    const patients = new Map<string, PatientSeries>();
    let threshold = 0.5;
    for (const f of frames) {
      if (f.threshold != null) threshold = f.threshold;
      for (const p of f.patients ?? []) {
        const s = patients.get(p.patient_id) ?? { patient_id: p.patient_id, risk: [], vitals: [], alert_hour: null };
        s.risk.push(p.risk);
        s.vitals.push(p.vitals);
        if (p.alert && s.alert_hour === null) s.alert_hour = p.hour;
        patients.set(p.patient_id, s);
      }
    }
    return { threshold, patients };
  }

  async list() {
    const { threshold, patients } = await this.load();
    return { threshold, patients: [...patients.values()] };
  }

  async get(id: string) {
    const { threshold, patients } = await this.load();
    const p = patients.get(id);
    if (!p) throw new NotFoundException(`Unknown patient ${id}`);
    return { threshold, ...p };
  }
}
