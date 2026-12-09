import { Injectable } from '@nestjs/common';
import { AuthUser } from '../../common/auth-user';
import { AiClient } from '../../common/http/ai-client.service';
import { AuditService } from '../audit/audit.service';
import { ExplainDto } from './dto/explain.dto';

@Injectable()
export class AlertsService {
  constructor(private readonly ai: AiClient, private readonly audit: AuditService) {}

  async explain(dto: ExplainDto, user: AuthUser) {
    const out = await this.ai.post<Record<string, unknown>>('/explain', { patient_id: dto.patient_id, hour: dto.hour });
    this.audit.record({ user: user.username, action: 'alert.view', patientId: dto.patient_id, hour: dto.hour });
    return out;
  }
}
