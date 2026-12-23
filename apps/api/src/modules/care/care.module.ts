import { Module } from '@nestjs/common';
import { TreesModule } from '../trees/trees.module';
import { WeatherModule } from '../weather/weather.module';
import { CareController } from './care.controller';
import { CareScheduler } from './care.scheduler';
import { CareService } from './care.service';

@Module({
  imports: [TreesModule, WeatherModule],
  controllers: [CareController],
  providers: [CareService, CareScheduler],
  exports: [CareService],
})
export class CareModule {}
