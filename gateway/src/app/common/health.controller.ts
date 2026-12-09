import { Controller, Get } from '@nestjs/common';

/** Public liveness probe for Render and for the web app's cold-start warm-up. */
@Controller('health')
export class HealthController {
  @Get()
  health() {
    return { ok: true };
  }
}
