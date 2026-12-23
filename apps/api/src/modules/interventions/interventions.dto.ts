import { Type } from 'class-transformer';
import { IsDate, IsIn, IsOptional, IsString } from 'class-validator';
import { interventionTypeEnum, type InterventionType } from '../../database/schema';

export class CreateInterventionDto {
  @IsIn(interventionTypeEnum.enumValues) type: InterventionType;
  @IsString() title: string;
  @IsOptional() @Type(() => Date) @IsDate() performedAt?: Date;
  @IsOptional() @IsString() products?: string;
  @IsOptional() @IsString() notes?: string;
}

export class ListInterventionsQueryDto {
  @IsOptional() @IsIn(interventionTypeEnum.enumValues) type?: InterventionType;
}
