import { Injectable, Logger } from '@nestjs/common';

export interface AuditEntry {
  at: string;
  user: string;
  action: 'alert.view' | 'results.raw';
  patientId?: string;
  hour?: number;
}

/** In-memory audit trail (demo). A real deployment would write to durable, append-only storage. */
@Injectable()
export class AuditService {
  private readonly log = new Logger('Audit');
  private entries: AuditEntry[] = [];

  record(entry: Omit<AuditEntry, 'at'>): void {
    const full = { at: new Date().toISOString(), ...entry };
    this.entries.push(full);
    if (this.entries.length > 5000) this.entries.shift();
    this.log.log(JSON.stringify(full));
  }

  list(): AuditEntry[] {
    return [...this.entries].reverse();
  }
}
