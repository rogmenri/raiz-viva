import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../../common/auth.decorators';
import { MAX_PHOTO_BYTES, PhotosService, UploadedImage } from './photos.service';

@ApiTags('Fotos')
@ApiBearerAuth()
@Controller('trees/:treeId/photos')
export class PhotosController {
  constructor(private readonly photos: PhotosService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Param('treeId', ParseUUIDPipe) treeId: string) {
    return this.photos.list(user.id, treeId);
  }

  @Post()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_PHOTO_BYTES } }))
  upload(
    @CurrentUser() user: AuthUser,
    @Param('treeId', ParseUUIDPipe) treeId: string,
    @UploadedFile() file: UploadedImage | undefined,
    @Body('notes') notes?: string,
  ) {
    return this.photos.upload(user.id, treeId, file, notes);
  }

  @Delete(':photoId')
  @HttpCode(204)
  remove(
    @CurrentUser() user: AuthUser,
    @Param('treeId', ParseUUIDPipe) treeId: string,
    @Param('photoId', ParseUUIDPipe) photoId: string,
  ) {
    return this.photos.remove(user.id, treeId, photoId);
  }
}
