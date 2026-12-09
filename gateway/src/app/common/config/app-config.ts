import { Injectable } from '@nestjs/common';

/**
 * Accepts a full URL, or a bare Render service host (render.yaml passes `fromService: host`).
 * A bare name without dots becomes https://<name>.onrender.com.
 */
export function normalizeServiceUrl(raw: string): string {
  let u = raw.trim().replace(/\/$/, '');
  if (!/^https?:\/\//.test(u)) u = `https://${u.includes('.') || u.includes(':') ? u : `${u}.onrender.com`}`;
  return u;
}

@Injectable()
export class AppConfig {
  readonly aiServiceUrl = normalizeServiceUrl(process.env.AI_SERVICE_URL || 'http://localhost:8000');
  readonly port = Number(process.env.PORT || 4000);
  readonly corsOrigins = (process.env.CORS_ORIGINS || '*').split(',');
  readonly jwtExpiresIn = process.env.JWT_EXPIRES_IN || '8h';
  readonly jwtSecret: string;

  constructor() {
    const secret = process.env.JWT_SECRET;
    if (!secret && process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET must be set in production');
    }
    this.jwtSecret = secret || 'dev-only-insecure-secret';
  }
}
