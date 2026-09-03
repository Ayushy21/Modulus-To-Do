import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  // Every route lives under /api so the mobile base URL is a single string.
  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new ValidationPipe({
      // Drop properties with no DTO decorator...
      whitelist: true,
      // ...and reject the request outright if it sent any, which stops a client
      // from smuggling fields such as `userId` into a task payload.
      forbidNonWhitelisted: true,
      // Run @Transform/@Type so query strings arrive as real types.
      transform: true,
      transformOptions: { enableImplicitConversion: false },
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new TransformInterceptor());

  const corsOrigin = config.get<string>('corsOrigin') ?? '*';
  app.enableCors({
    origin: corsOrigin === '*' ? true : corsOrigin.split(',').map((value) => value.trim()),
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: false,
  });

  const port = config.get<number>('port') ?? 3000;
  // Bind to 0.0.0.0 so the Android emulator can reach the host via 10.0.2.2.
  await app.listen(port, '0.0.0.0');

  Logger.log(`Todo API listening on http://localhost:${port}/api`, 'Bootstrap');
}

void bootstrap();
