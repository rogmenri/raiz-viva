import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../../common/auth.decorators';
import { CreateTreeDto, UpdateTreeDto } from './trees.dto';
import { TreesService } from './trees.service';

@ApiTags('Mi colección')
@ApiBearerAuth()
@Controller('trees')
export class TreesController {
  constructor(private readonly trees: TreesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.trees.listForOwner(user.id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateTreeDto) {
    return this.trees.create(user.id, dto);
  }

  @Get(':treeId')
  get(@CurrentUser() user: AuthUser, @Param('treeId', ParseUUIDPipe) treeId: string) {
    return this.trees.getDetail(user.id, treeId);
  }

  @Patch(':treeId')
  update(
    @CurrentUser() user: AuthUser,
    @Param('treeId', ParseUUIDPipe) treeId: string,
    @Body() dto: UpdateTreeDto,
  ) {
    return this.trees.update(user.id, treeId, dto);
  }

  @Delete(':treeId')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Param('treeId', ParseUUIDPipe) treeId: string) {
    return this.trees.remove(user.id, treeId);
  }
}
