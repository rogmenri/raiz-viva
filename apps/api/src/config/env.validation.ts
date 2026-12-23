import { plainToInstance } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, MinLength, validateSync } from 'class-validator';

class EnvironmentVariables {
  @IsIn(['development', 'production', 'test'])
  NODE_ENV: string = 'development';

  @IsInt()
  PORT: number = 3000;

  /** URL pública de la API; la usan los webhooks de pago. */
  @IsString()
  PUBLIC_API_URL: string = 'http://localhost:3000';

  /** Orígenes permitidos para CORS, separados por coma. */
  @IsString()
  CORS_ORIGINS: string = 'http://localhost:5173';

  @IsString()
  DATABASE_URL: string;

  @IsString()
  @MinLength(16, { message: 'JWT_SECRET debe tener al menos 16 caracteres' })
  JWT_SECRET: string;

  @IsString()
  JWT_EXPIRES_IN: string = '7d';

  @IsString()
  DIAGNOSIS_SERVICE_URL: string = 'http://localhost:8000';

  @IsString()
  WEATHER_API_URL: string = 'https://api.open-meteo.com/v1/forecast';

  @IsOptional() @IsString() S3_ENDPOINT?: string;
  @IsString() S3_REGION: string = 'us-east-1';
  @IsString() S3_BUCKET: string = 'raiz-viva-fotos';
  @IsOptional() @IsString() S3_ACCESS_KEY?: string;
  @IsOptional() @IsString() S3_SECRET_KEY?: string;
  @IsOptional() @IsString() S3_PUBLIC_URL?: string;

  @IsIn(['fake', 'mercadopago'])
  PAYMENT_PROVIDER: string = 'fake';
  @IsOptional() @IsString() MERCADOPAGO_ACCESS_TOKEN?: string;
  @IsOptional() @IsString() PAYMENT_WEBHOOK_SECRET?: string;

  @IsIn(['fake', 'skydropx', 'envia'])
  SHIPPING_PROVIDER: string = 'fake';
  @IsOptional() @IsString() SHIPPING_API_KEY?: string;
}

export function validateEnv(config: Record<string, unknown>) {
  const validated = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(validated, { skipMissingProperties: false });
  if (errors.length > 0) {
    const detail = errors.map((e) => Object.values(e.constraints ?? {}).join(', ')).join('\n');
    throw new Error(`Variables de entorno inválidas:\n${detail}`);
  }
  return validated;
}
