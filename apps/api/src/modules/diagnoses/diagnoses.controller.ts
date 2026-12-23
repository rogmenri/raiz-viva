import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../../common/auth.decorators';
import { MAX_PHOTO_BYTES, UploadedImage } from '../photos/photos.service';
import { DiagnosesService } from './diagnoses.service';

@ApiTags('Diagnóstico por foto')
@ApiBearerAuth()
@Controller('trees/:treeId/diagnoses')
export class DiagnosesController {
  constructor(private readonly diagnoses: DiagnosesService) {}

  /** Envía una foto (campo "file") y devuelve el diagnóstico preliminar. */
  @Post()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_PHOTO_BYTES } }))
  diagnose(
    @CurrentUser() user: AuthUser,
    @Param('treeId', ParseUUIDPipe) treeId: string,
    @UploadedFile() file: UploadedImage | undefined,
  ) {
    return this.diagnoses.diagnose(user.id, treeId, file);
  }

  @Get()
  list(@CurrentUser() user: AuthUser, @Param('treeId', ParseUUIDPipe) treeId: string) {
    return this.diagnoses.list(user.id, treeId);
  }

  @Get(':diagnosisId')
  get(
    @CurrentUser() user: AuthUser,
    @Param('treeId', ParseUUIDPipe) treeId: string,
    @Param('diagnosisId', ParseUUIDPipe) diagnosisId: string,
  ) {
    return this.diagnoses.get(user.id, treeId, diagnosisId);
  }
}
