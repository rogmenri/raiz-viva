import { Module } from '@nestjs/common';
import { SpeciesModule } from '../species/species.module';
import { TreesController } from './trees.controller';
import { TreesService } from './trees.service';

@Module({
  imports: [SpeciesModule],
  controllers: [TreesController],
  providers: [TreesService],
  exports: [TreesService],
})
export class TreesModule {}
