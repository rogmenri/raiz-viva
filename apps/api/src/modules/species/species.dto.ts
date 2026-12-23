import { IsObject, IsOptional, IsString } from 'class-validator';
import type { CareRules } from '../../database/schema';

export class CreateSpeciesDto {
  @IsString() commonName: string;
  @IsString() scientificName: string;
  @IsString() light: string;
  @IsString() watering: string;
  @IsString() substrate: string;
  @IsOptional() @IsString() notes?: string;

  /** Ej.: { "WATERING": { "everyDays": 3, "everyDaysHotSeason": 1 } } */
  @IsObject() careRules: CareRules;
}
