import { Module } from '@nestjs/common';
import { PatientsController } from './patients.controller';
import { PatientsService } from './patients.service';
import { ReplaySource } from './replay-source';

@Module({ controllers: [PatientsController], providers: [PatientsService, ReplaySource] })
export class PatientsModule {}
