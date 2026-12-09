import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '../../../rbac/role.enum';
import { RolesGuard } from './roles.guard';

const ctx = (user: unknown) =>
  ({ getHandler: () => null, getClass: () => null, switchToHttp: () => ({ getRequest: () => ({ user }) }) }) as unknown as ExecutionContext;

describe('RolesGuard', () => {
  const make = (roles: Role[] | undefined) => {
    const reflector = { getAllAndOverride: () => roles } as unknown as Reflector;
    return new RolesGuard(reflector);
  };

  it('allows when no roles required', () => expect(make(undefined).canActivate(ctx(undefined))).toBe(true));
  it('allows a matching role', () => expect(make([Role.Admin]).canActivate(ctx({ role: Role.Admin }))).toBe(true));
  it('forbids a different role', () => expect(() => make([Role.Admin]).canActivate(ctx({ role: Role.Clinician }))).toThrow(ForbiddenException));
  it('forbids when no user', () => expect(() => make([Role.Clinician]).canActivate(ctx(undefined))).toThrow(ForbiddenException));
});
