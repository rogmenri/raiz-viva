import { Module } from '@nestjs/common';
import { InterventionsModule } from '../interventions/interventions.module';
import { PhotosModule } from '../photos/photos.module';
import { TreesModule } from '../trees/trees.module';
import { UsersModule } from '../users/users.module';
import { DiagnosesController } from './diagnoses.controller';
import { DiagnosesService } from './diagnoses.service';
import { DiagnosisClient } from './diagnosis.client';

@Module({
  imports: [TreesModule, UsersModule, PhotosModule, InterventionsModule],
  controllers: [DiagnosesController],
  providers: [DiagnosesService, DiagnosisClient],
})
export class DiagnosesModule {}
