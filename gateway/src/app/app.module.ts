import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule } from './common/config/config.module';
import { HttpClientModule } from './common/http/http.module';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { AlertsModule } from './modules/alerts/alerts.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { PatientsModule } from './modules/patients/patients.module';
import { ResultsModule } from './modules/results/results.module';
import { ScoresModule } from './modules/scores/scores.module';

@Module({
  imports: [ConfigModule, HttpClientModule, AuditModule, AuthModule, PatientsModule, ScoresModule, AlertsModule, ResultsModule],
  providers: [{ provide: APP_INTERCEPTOR, useClass: LoggingInterceptor }],
})
export class AppModule {}
