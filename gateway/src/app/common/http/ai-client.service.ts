import { BadGatewayException, HttpException, Injectable } from '@nestjs/common';
import { AppConfig } from '../config/app-config';

/** Thin HTTP client for the FastAPI AI service. */
@Injectable()
export class AiClient {
  constructor(private readonly config: AppConfig) {}

  get<T>(path: string): Promise<T> {
    return this.request<T>('GET', path);
  }

  post<T>(path: string, body: unknown): Promise<T> {
    return this.request<T>('POST', path, body);
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    let res: Response;
    try {
      res = await fetch(`${this.config.aiServiceUrl}${path}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(30_000),
      });
    } catch {
      throw new BadGatewayException('AI service unreachable');
    }
    if (!res.ok) {
      // 4xx from upstream is passed through; everything else is a gateway error.
      throw res.status >= 400 && res.status < 500
        ? new HttpException(`AI service: ${await res.text()}`, res.status)
        : new BadGatewayException(`AI service returned ${res.status}`);
    }
    return (await res.json()) as T;
  }
}
