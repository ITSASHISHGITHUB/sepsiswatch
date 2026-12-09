import { Global, Module } from '@nestjs/common';
import { AiClient } from './ai-client.service';

@Global()
@Module({ providers: [AiClient], exports: [AiClient] })
export class HttpClientModule {}
