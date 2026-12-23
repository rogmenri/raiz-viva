import { IsBoolean, IsLatitude, IsLongitude, IsOptional, IsString, Length } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() city?: string;
  /** Se usa para el clima local y los recordatorios. */
  @IsOptional() @IsLatitude() latitude?: number;
  @IsOptional() @IsLongitude() longitude?: number;
}

export class CreateAddressDto {
  @IsString() fullName: string;
  @IsString() street: string;
  @IsOptional() @IsString() district?: string;
  @IsString() city: string;
  @IsString() state: string;
  @IsString() @Length(5, 5) postalCode: string;
  @IsOptional() @IsString() @Length(2, 2) country?: string;
  @IsString() phone: string;
  @IsOptional() @IsBoolean() isDefault?: boolean;
}
