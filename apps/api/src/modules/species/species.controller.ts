import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public, Roles } from '../../common/auth.decorators';
import { CreateSpeciesDto } from './species.dto';
import { SpeciesService } from './species.service';

@ApiTags('Especies')
@Controller('species')
export class SpeciesController {
  constructor(private readonly species: SpeciesService) {}

  @Public()
  @Get()
  list(@Query('q') q?: string) {
    return this.species.list(q);
  }

  @Public()
  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.species.findById(id);
  }

  @ApiBearerAuth()
  @Roles('ADMIN')
  @Post()
  create(@Body() dto: CreateSpeciesDto) {
    return this.species.create(dto);
  }
}
