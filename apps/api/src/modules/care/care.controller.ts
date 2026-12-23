import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../../common/auth.decorators';
import { TreesService } from '../trees/trees.service';
import { CalendarQueryDto, CreateCareTaskDto, UpdateCareTaskDto } from './care.dto';
import { CareService } from './care.service';

@ApiTags('Calendario de cuidados')
@ApiBearerAuth()
@Controller()
export class CareController {
  constructor(
    private readonly care: CareService,
    private readonly trees: TreesService,
  ) {}

  @Get('calendar')
  calendar(@CurrentUser() user: AuthUser, @Query() query: CalendarQueryDto) {
    return this.care.calendar(user.id, query);
  }

  @Post('trees/:treeId/care-tasks')
  add(
    @CurrentUser() user: AuthUser,
    @Param('treeId', ParseUUIDPipe) treeId: string,
    @Body() dto: CreateCareTaskDto,
  ) {
    return this.care.addManual(user.id, treeId, dto);
  }

  /** Regenera el calendario automático de un árbol (útil tras cambiar su especie). */
  @Post('trees/:treeId/care-tasks/plan')
  async plan(@CurrentUser() user: AuthUser, @Param('treeId', ParseUUIDPipe) treeId: string) {
    await this.trees.getOwned(user.id, treeId);
    return { created: await this.care.planTree(treeId) };
  }

  @Patch('care-tasks/:taskId')
  update(
    @CurrentUser() user: AuthUser,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Body() dto: UpdateCareTaskDto,
  ) {
    return this.care.updateStatus(user.id, taskId, dto);
  }
}
