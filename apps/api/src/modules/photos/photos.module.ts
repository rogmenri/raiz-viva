import { Module } from '@nestjs/common';
import { TreesModule } from '../trees/trees.module';
import { PhotosController } from './photos.controller';
import { PhotosService } from './photos.service';
import { StorageService } from './storage.service';

@Module({
  imports: [TreesModule],
  controllers: [PhotosController],
  providers: [PhotosService, StorageService],
  exports: [PhotosService, StorageService],
})
export class PhotosModule {}
