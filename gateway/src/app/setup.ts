import { INestApplication, ValidationPipe } from '@nestjs/common';

export function setupApp(app: INestApplication, corsOrigins: string[] = ['*']) {
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.enableCors({ origin: corsOrigins.includes('*') ? true : corsOrigins });
  return app;
}
