import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const jwt = new JwtService({ secret: 's' });
  const svc = new AuthService(jwt);

  it('logs in a seeded user and returns role + verifiable token', async () => {
    const r = await svc.login({ username: 'clinician', password: 'clinician-demo' });
    expect(r.role).toBe('clinician');
    expect((await jwt.verifyAsync(r.access_token)).sub).toBe('clinician');
  });
  it('rejects a wrong password', async () => {
    await expect(svc.login({ username: 'admin', password: 'x' })).rejects.toBeInstanceOf(UnauthorizedException);
  });
  it('rejects an unknown user', async () => {
    await expect(svc.login({ username: 'nobody', password: 'x' })).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
