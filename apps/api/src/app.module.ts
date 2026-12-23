import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { JwtAuthGuard, RolesGuard } from './common/guards';
import { validateEnv } from './config/env.validation';
import { DatabaseModule } from './database/database.module';
import { HealthController } from './health.controller';
import { AuthModule } from './modules/auth/auth.module';
import { CareModule } from './modules/care/care.module';
import { DiagnosesModule } from './modules/diagnoses/diagnoses.module';
import { InterventionsModule } from './modules/interventions/interventions.module';
import { MarketplaceModule } from './modules/marketplace/marketplace.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { PhotosModule } from './modules/photos/photos.module';
import { SpeciesModule } from './modules/species/species.module';
import { TreesModule } from './modules/trees/trees.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv, envFilePath: ['.env', '../../.env'] }),
    ScheduleModule.forRoot(),
    DatabaseModule,
    NotificationsModule,
    AuthModule,
    UsersModule,
    SpeciesModule,
    // MVP
    TreesModule, // Mi colección
    PhotosModule,
    CareModule, // Calendario de cuidados
    InterventionsModule, // Bitácora de salud
    DiagnosesModule, // Diagnóstico por foto
    // Venta, cobro y envío
    MarketplaceModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
