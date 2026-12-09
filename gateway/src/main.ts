import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { AppConfig } from './app/common/config/app-config';
import { setupApp } from './app/setup';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(AppConfig);
  setupApp(app, config.corsOrigins);
  await app.listen(config.port);
}
bootstrap();
