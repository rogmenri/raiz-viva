import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.setGlobalPrefix('api');
  app.enableCors({ origin: config.get<string>('CORS_ORIGINS', '').split(',').filter(Boolean) });
  app.enableShutdownHooks();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // descarta campos que no estén en el DTO
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Documentación interactiva en /api/docs
  const docs = new DocumentBuilder()
    .setTitle('Raíz Viva API')
    .setDescription('Salud, cuidados y venta de bonsáis y prebonsáis')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, docs));

  const port = config.get<number>('PORT', 3000);
  await app.listen(port);
  Logger.log(`Raíz Viva API en http://localhost:${port}/api (docs: /api/docs)`, 'Bootstrap');
}

void bootstrap();
