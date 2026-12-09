import { Injectable } from '@nestjs/common';
import { AiClient } from '../../common/http/ai-client.service';
import { ScoreDto } from './dto/score.dto';

@Injectable()
export class ScoresService {
  constructor(private readonly ai: AiClient) {}

  score(dto: ScoreDto) {
    return this.ai.post<{ risk: number[]; threshold: number; alert: boolean }>('/score', { rows: dto.rows });
  }
}
