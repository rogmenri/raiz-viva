import { IsEmail, IsIn, IsOptional, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsString()
  name: string;

  /** Los administradores no se registran desde la app. */
  @IsOptional()
  @IsIn(['HOBBYIST', 'NURSERY', 'CLUB'])
  role?: 'HOBBYIST' | 'NURSERY' | 'CLUB';

  @IsOptional()
  @IsString()
  city?: string;
}

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;
}
