import { AuditService } from '../audit/audit.service';
import { AlertsService } from './alerts.service';
import { AiClient } from '../../common/http/ai-client.service';
import { Role } from '../../../rbac/role.enum';

describe('AlertsService', () => {
  it('proxies /explain and records an audit entry', async () => {
    const ai = { post: jest.fn().mockResolvedValue({ note: 'n', risk: 0.8 }) } as unknown as AiClient;
    const audit = new AuditService();
    const out = await new AlertsService(ai, audit).explain({ patient_id: 'p1', hour: 5 }, { username: 'dr', role: Role.Clinician });
    expect(ai.post).toHaveBeenCalledWith('/explain', { patient_id: 'p1', hour: 5 });
    expect(out).toEqual({ note: 'n', risk: 0.8 });
    expect(audit.list()).toMatchObject([{ user: 'dr', action: 'alert.view', patientId: 'p1', hour: 5 }]);
  });
  it('does not audit when the upstream call fails', async () => {
    const ai = { post: jest.fn().mockRejectedValue(new Error('down')) } as unknown as AiClient;
    const audit = new AuditService();
    await expect(new AlertsService(ai, audit).explain({ patient_id: 'p1', hour: 1 }, { username: 'dr', role: Role.Clinician })).rejects.toThrow();
    expect(audit.list()).toHaveLength(0);
  });
});
