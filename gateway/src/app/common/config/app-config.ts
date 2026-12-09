import { Injectable } from '@nestjs/common';

@Injectable()
export class AppConfig {
  readonly aiServiceUrl = (process.env.AI_SERVICE_URL || 'http://localhost:8000').replace(/\/$/, '');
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
