import { NotFoundException } from '@nestjs/common';
import { PatientsService } from './patients.service';
import { ReplaySource } from './replay-source';

const frames = [
  { hour: 0, threshold: 0.7, patients: [{ patient_id: 'a', hour: 0, risk: 0.2, alert: false, septic_label: 0, vitals: { HR: 80 } }] },
  { hour: 1, threshold: 0.7, patients: [{ patient_id: 'a', hour: 1, risk: 0.9, alert: true, septic_label: 0, vitals: { HR: 120 } }] },
];

describe('PatientsService', () => {
  const load = jest.fn().mockResolvedValue(frames);
  const svc = new PatientsService({ load } as unknown as ReplaySource);

  it('folds frames into per-patient series with first alert hour and caches', async () => {
    const l = await svc.list();
    expect(l.threshold).toBe(0.7);
    expect(l.patients[0]).toMatchObject({ patient_id: 'a', risk: [0.2, 0.9], alert_hour: 1 });
    await svc.get('a');
    expect(load).toHaveBeenCalledTimes(1);
  });
  it('404s unknown patients', async () => {
    await expect(svc.get('zzz')).rejects.toBeInstanceOf(NotFoundException);
  });
});
