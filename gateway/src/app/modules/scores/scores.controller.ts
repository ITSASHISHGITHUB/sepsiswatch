import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ScoreDto } from './dto/score.dto';
import { ScoresService } from './scores.service';

@Controller('scores')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ScoresController {
  constructor(private readonly scores: ScoresService) {}

  @Post()
  @HttpCode(200)
  score(@Body() dto: ScoreDto) {
    return this.scores.score(dto);
  }
}
