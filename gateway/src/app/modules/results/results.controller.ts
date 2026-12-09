import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Role } from '../../../rbac/role.enum';
import { Roles } from '../../../rbac/roles.decorator';
import { AuthUser } from '../../common/auth-user';
import { ResultsService } from './results.service';

@Controller('results')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ResultsController {
  constructor(private readonly results: ResultsService) {}

  /** Raw training results are admin-only. */
  @Get()
  @Roles(Role.Admin)
  raw(@Req() req: { user: AuthUser }) {
    return this.results.raw(req.user);
  }
}
