import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { Logger, StandardSchemaValidationPipe } from '@nestjs/common';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  const config = app.get(ConfigService);
  const trustedOrigins = (config.get<string>('WEB_ORIGINS') ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (trustedOrigins.length === 0) {
    new Logger('Bootstrap').warn(
      'WEB_ORIGINS est vide : aucune origine cross-origin ne sera autorisée',
    );
  }
  app.enableCors({
    origin: trustedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
  });
  app.enableCsrfProtection({ trustedOrigins });
  await app.listen(config.get<number>('PORT') ?? 3000);
}
await bootstrap();
