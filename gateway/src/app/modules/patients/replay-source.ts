import { BadGatewayException, Injectable } from '@nestjs/common';
import { WebSocket } from 'ws';
import { AppConfig } from '../../common/config/app-config';

export interface ReplayFrame {
  hour?: number;
  threshold?: number;
  patients?: { patient_id: string; hour: number; risk: number; alert: boolean; septic_label: number; vitals: Record<string, number | null> }[];
  done?: boolean;
}

/** Reads the whole FastAPI /ws/replay stream (at full speed) into frames. Replaceable in tests. */
@Injectable()
export class ReplaySource {
  constructor(private readonly config: AppConfig) {}

  load(): Promise<ReplayFrame[]> {
    const url = `${this.config.aiServiceUrl.replace(/^http/, 'ws')}/ws/replay?seconds_per_hour=0`;
    return new Promise((resolve, reject) => {
      const frames: ReplayFrame[] = [];
      const ws = new WebSocket(url);
      const timer = setTimeout(() => { ws.terminate(); reject(new BadGatewayException('Replay timed out')); }, 60_000);
      ws.on('message', (m) => {
        const f = JSON.parse(m.toString()) as ReplayFrame;
        if (f.done) { clearTimeout(timer); ws.close(); resolve(frames); } else frames.push(f);
      });
      ws.on('error', () => { clearTimeout(timer); reject(new BadGatewayException('AI service replay unreachable')); });
    });
  }
}
