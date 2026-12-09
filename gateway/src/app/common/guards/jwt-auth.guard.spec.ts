import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { JwtAuthGuard } from './jwt-auth.guard';

const ctx = (authorization?: string) => {
  const req: { headers: Record<string, string | undefined>; user?: unknown } = { headers: { authorization } };
  return { req, c: { switchToHttp: () => ({ getRequest: () => req }) } as unknown as ExecutionContext };
};

describe('JwtAuthGuard', () => {
  const jwt = new JwtService({ secret: 's' });
  const guard = new JwtAuthGuard(jwt);

  it('rejects a missing header', async () => {
    await expect(guard.canActivate(ctx().c)).rejects.toBeInstanceOf(UnauthorizedException);
  });
  it('rejects a bad token', async () => {
    await expect(guard.canActivate(ctx('Bearer nope').c)).rejects.toBeInstanceOf(UnauthorizedException);
  });
  it('rejects a token signed with another secret', async () => {
    const t = await new JwtService({ secret: 'other' }).signAsync({ sub: 'x', role: 'admin' });
    await expect(guard.canActivate(ctx(`Bearer ${t}`).c)).rejects.toBeInstanceOf(UnauthorizedException);
  });
  it('accepts a valid token and sets req.user', async () => {
    const t = await jwt.signAsync({ sub: 'dr', role: 'clinician' });
    const { req, c } = ctx(`Bearer ${t}`);
    await expect(guard.canActivate(c)).resolves.toBe(true);
    expect(req.user).toEqual({ username: 'dr', role: 'clinician' });
  });
});
