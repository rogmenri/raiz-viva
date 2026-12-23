import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../../common/auth.decorators';
import { CreateInterventionDto, ListInterventionsQueryDto } from './interventions.dto';
import { InterventionsService } from './interventions.service';

@ApiTags('Bitácora de salud')
@ApiBearerAuth()
@Controller('trees/:treeId/interventions')
export class InterventionsController {
  constructor(private readonly interventions: InterventionsService) {}

  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Param('treeId', ParseUUIDPipe) treeId: string,
    @Query() query: ListInterventionsQueryDto,
  ) {
    return this.interventions.list(user.id, treeId, query);
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Param('treeId', ParseUUIDPipe) treeId: string,
    @Body() dto: CreateInterventionDto,
  ) {
    return this.interventions.create(user.id, treeId, dto);
  }
}
