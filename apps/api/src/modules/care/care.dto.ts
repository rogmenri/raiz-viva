import { IsDateString, IsIn, IsOptional, IsString } from 'class-validator';
import { careTaskTypeEnum, type CareTaskType } from '../../database/schema';

export class CalendarQueryDto {
  /** Fecha inicial (YYYY-MM-DD). Por defecto, hoy. */
  @IsOptional() @IsDateString() from?: string;
  /** Fecha final (YYYY-MM-DD). Por defecto, 7 días después. */
  @IsOptional() @IsDateString() to?: string;
}

export class CreateCareTaskDto {
  @IsIn(careTaskTypeEnum.enumValues) type: CareTaskType;
  @IsDateString() dueDate: string;
  @IsOptional() @IsString() notes?: string;
}

export class UpdateCareTaskDto {
  @IsIn(['PENDING', 'DONE', 'SKIPPED']) status: 'PENDING' | 'DONE' | 'SKIPPED';
  @IsOptional() @IsString() notes?: string;
}
