import { Body, Controller, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Role } from '../../../rbac/role.enum';
import { Roles } from '../../../rbac/roles.decorator';
import { AlertsService } from './alerts.service';
import { ExplainDto } from './dto/explain.dto';

@Controller('alerts')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AlertsController {
  constructor(private readonly alerts: AlertsService) {}

  @Post('explain')
  @HttpCode(200)
  @Roles(Role.Clinician, Role.Admin)
  explain(@Body() dto: ExplainDto, @Req() req: { user: import('../../common/auth-user').AuthUser }) {
    return this.alerts.explain(dto, req.user);
  }
}
