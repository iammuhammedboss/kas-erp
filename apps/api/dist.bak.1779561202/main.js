"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = require("dotenv");
const path_1 = require("path");
for (const p of [(0, path_1.resolve)(process.cwd(), '../../.env'), (0, path_1.resolve)(process.cwd(), '.env')]) {
    (0, dotenv_1.config)({ path: p, override: false });
}
const core_1 = require("@nestjs/core");
const common_1 = require("@nestjs/common");
const app_module_1 = require("./app.module");
function assertEnv() {
    const errs = [];
    const secret = process.env.JWT_SECRET ?? '';
    if (!secret) {
        errs.push('JWT_SECRET is required.');
    }
    else if (secret.length < 32) {
        errs.push('JWT_SECRET must be at least 32 characters (use 96 hex chars).');
    }
    else if (secret === 'dev-secret-change-me' ||
        secret === 'dev-secret' ||
        secret.toLowerCase().includes('change')) {
        errs.push('JWT_SECRET appears to be a placeholder. Generate a real secret.');
    }
    if (!process.env.DATABASE_URL)
        errs.push('DATABASE_URL is required.');
    if (errs.length) {
        for (const e of errs)
            common_1.Logger.error(e, 'Bootstrap');
        throw new Error('Refusing to start: invalid environment.');
    }
}
async function bootstrap() {
    assertEnv();
    const app = await core_1.NestFactory.create(app_module_1.AppModule, { cors: false });
    const expressInstance = app.getHttpAdapter().getInstance();
    if (expressInstance?.set)
        expressInstance.set('trust proxy', 1);
    const cors = process.env.CORS_ORIGIN ?? 'http://localhost:3000';
    app.enableCors({
        origin: cors.split(',').map((s) => s.trim()).filter(Boolean),
        credentials: true,
    });
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new common_1.ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
        transformOptions: { enableImplicitConversion: true },
    }));
    app.enableShutdownHooks();
    const port = Number(process.env.API_PORT ?? 4000);
    await app.listen(port);
    common_1.Logger.log(`Garage ERP API listening on :${port}`, 'Bootstrap');
}
bootstrap();
//# sourceMappingURL=main.js.map