import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';

export class CreateTreeDto {
  @IsUUID() speciesId: string;
  @IsString() nickname: string;
  @IsOptional() @IsIn(['PREBONSAI', 'BONSAI']) stage?: 'PREBONSAI' | 'BONSAI';
  @IsOptional() @IsString() style?: string;
  @IsOptional() @IsInt() @Min(0) @Max(1000) estimatedAgeYears?: number;
  @IsOptional() @IsString() pot?: string;
  @IsOptional() @IsString() substrate?: string;
  @IsOptional() @Type(() => Date) @IsDate() acquiredAt?: Date;
}

export class UpdateTreeDto extends PartialType(CreateTreeDto) {}
