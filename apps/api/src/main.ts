import { config as loadEnv } from 'dotenv';
import { resolve } from 'path';
// Load monorepo-root .env before anything else (Prisma reads process.env at construct time).
for (const p of [resolve(process.cwd(), '../../.env'), resolve(process.cwd(), '.env')]) {
  loadEnv({ path: p, override: false });
}

import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import helmet from 'helmet';
import { AppModule } from './app.module';

function assertEnv() {
  const errs: string[] = [];
  const secret = process.env.JWT_SECRET ?? '';
  if (!secret) {
    errs.push('JWT_SECRET is required.');
  } else if (secret.length < 32) {
    errs.push('JWT_SECRET must be at least 32 characters (use 96 hex chars).');
  } else if (
    secret === 'dev-secret-change-me' ||
    secret === 'dev-secret' ||
    secret.toLowerCase().includes('change')
  ) {
    errs.push('JWT_SECRET appears to be a placeholder. Generate a real secret.');
  }
  if (!process.env.DATABASE_URL) errs.push('DATABASE_URL is required.');
  if (errs.length) {
    for (const e of errs) Logger.error(e, 'Bootstrap');
    throw new Error('Refusing to start: invalid environment.');
  }
}

async function bootstrap() {
  assertEnv();

  const app = await NestFactory.create(AppModule, { cors: false });

  // CSP/COEP are for HTML-serving apps; this is a JSON+file API consumed by a
  // separate-origin frontend (direct cross-origin <img>/PDF embeds), so those
  // are disabled — the rest (nosniff, X-Frame-Options, HSTS, etc.) still apply.
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // Block direct static access to sensitive photo categories (ID documents) —
  // ServeStaticModule serves the whole uploads/ tree with no auth check, so a
  // leaked/guessed URL would otherwise expose a CIVIL_ID/REGISTRATION_CARD
  // photo forever. Staff view these through the authenticated
  // GET /api/photos/:id/file route instead (see PhotosController).
  // This must be registered before app.listen(), since ServeStaticModule
  // attaches express.static() during onModuleInit, which listen() triggers.
  const SENSITIVE_PHOTO_FILENAME = /-(CIVIL_ID|REGISTRATION_CARD)(-prev)?\.\w+$/i;
  app.use((req: any, res: any, next: any) => {
    if (req.path.startsWith('/uploads/') && SENSITIVE_PHOTO_FILENAME.test(req.path)) {
      return res.status(403).end();
    }
    next();
  });

  // Trust proxy headers when running behind Nginx (X-Forwarded-For for rate limiting / audit).
  const expressInstance: any = (app as any).getHttpAdapter().getInstance();
  if (expressInstance?.set) expressInstance.set('trust proxy', 1);

  const cors = process.env.CORS_ORIGIN ?? 'http://localhost:3000';
  app.enableCors({
    origin: cors.split(',').map((s) => s.trim()).filter(Boolean),
    credentials: true,
  });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.enableShutdownHooks();

  const port = Number(process.env.API_PORT ?? 4000);
  await app.listen(port);
  Logger.log(`Garage ERP API listening on :${port}`, 'Bootstrap');
}
bootstrap();
