import { Injectable } from '@nestjs/common';
import { AiClient } from '../../common/http/ai-client.service';
import { AuthUser } from '../../common/auth-user';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class ResultsService {
  constructor(private readonly ai: AiClient, private readonly audit: AuditService) {}

  async raw(user: AuthUser) {
    const out = await this.ai.get<unknown>('/results');
    this.audit.record({ user: user.username, action: 'results.raw' });
    return out;
  }
}
