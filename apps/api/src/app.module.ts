import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { resolve } from 'path';

import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { CustomersModule } from './modules/customers/customers.module';
import { VehiclesModule } from './modules/vehicles/vehicles.module';
import { InsuranceModule } from './modules/insurance/insurance.module';
import { QuotationsModule } from './modules/quotations/quotations.module';
import { JobCardsModule } from './modules/job-cards/job-cards.module';
import { InvoicesModule } from './modules/invoices/invoices.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { CustomerCreditsModule } from './modules/customer-credits/customer-credits.module';
import { CustomerStatementModule } from './modules/customer-statement/customer-statement.module';
import { PhotosModule } from './modules/photos/photos.module';
import { DamageModule } from './modules/damage/damage.module';
import { StickersModule } from './modules/stickers/stickers.module';
import { TrackingModule } from './modules/tracking/tracking.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { PurchaseModule } from './modules/purchase/purchase.module';
import { AccountingModule } from './modules/accounting/accounting.module';
import { SettingsModule } from './modules/settings/settings.module';
import { NumberingModule } from './modules/numbering/numbering.module';
import { ReportsModule } from './modules/reports/reports.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // .env lives at monorepo root; cwd at runtime is apps/api/.
      envFilePath: [resolve(process.cwd(), '../../.env'), resolve(process.cwd(), '.env')],
    }),
    ThrottlerModule.forRoot([
      {
        // Global default: generous enough for normal app usage.
        name: 'default',
        ttl: 60_000,
        limit: 120,
      },
    ]),
    ServeStaticModule.forRoot({
      // Use resolve, not join, so an absolute LOCAL_UPLOAD_DIR (e.g. /var/apps/...)
      // isn't appended to process.cwd(). This matches PhotosService.uploadDir.
      rootPath: resolve(process.cwd(), process.env.LOCAL_UPLOAD_DIR ?? 'uploads'),
      serveRoot: '/uploads',
      serveStaticOptions: {
        // Block content sniffing + force a safe Content-Type so attackers can't
        // upload an HTML/SVG and have the browser execute it on our origin.
        setHeaders(res: any, filePath: string) {
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.setHeader('Cache-Control', 'public, max-age=86400');
          if (/\.(html?|svg|xml|js|mjs|css)$/i.test(filePath)) {
            res.setHeader('Content-Type', 'application/octet-stream');
            res.setHeader('Content-Disposition', 'attachment');
          }
        },
        index: false,
        dotfiles: 'deny',
      },
    }),
    PrismaModule,
    SettingsModule,
    NumberingModule,
    AuthModule,
    CustomersModule,
    VehiclesModule,
    InsuranceModule,
    QuotationsModule,
    JobCardsModule,
    InvoicesModule,
    PaymentsModule,
    CustomerCreditsModule,
    CustomerStatementModule,
    PhotosModule,
    DamageModule,
    StickersModule,
    TrackingModule,
    InventoryModule,
    PurchaseModule,
    AccountingModule,
    ReportsModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
