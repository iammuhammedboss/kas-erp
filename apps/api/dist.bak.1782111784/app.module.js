"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const serve_static_1 = require("@nestjs/serve-static");
const path_1 = require("path");
const prisma_module_1 = require("./prisma/prisma.module");
const auth_module_1 = require("./modules/auth/auth.module");
const customers_module_1 = require("./modules/customers/customers.module");
const vehicles_module_1 = require("./modules/vehicles/vehicles.module");
const insurance_module_1 = require("./modules/insurance/insurance.module");
const quotations_module_1 = require("./modules/quotations/quotations.module");
const job_cards_module_1 = require("./modules/job-cards/job-cards.module");
const invoices_module_1 = require("./modules/invoices/invoices.module");
const payments_module_1 = require("./modules/payments/payments.module");
const customer_credits_module_1 = require("./modules/customer-credits/customer-credits.module");
const customer_statement_module_1 = require("./modules/customer-statement/customer-statement.module");
const photos_module_1 = require("./modules/photos/photos.module");
const damage_module_1 = require("./modules/damage/damage.module");
const stickers_module_1 = require("./modules/stickers/stickers.module");
const tracking_module_1 = require("./modules/tracking/tracking.module");
const inventory_module_1 = require("./modules/inventory/inventory.module");
const purchase_module_1 = require("./modules/purchase/purchase.module");
const accounting_module_1 = require("./modules/accounting/accounting.module");
const settings_module_1 = require("./modules/settings/settings.module");
const numbering_module_1 = require("./modules/numbering/numbering.module");
const reports_module_1 = require("./modules/reports/reports.module");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
                envFilePath: [(0, path_1.resolve)(process.cwd(), '../../.env'), (0, path_1.resolve)(process.cwd(), '.env')],
            }),
            serve_static_1.ServeStaticModule.forRoot({
                rootPath: (0, path_1.resolve)(process.cwd(), process.env.LOCAL_UPLOAD_DIR ?? 'uploads'),
                serveRoot: '/uploads',
                serveStaticOptions: {
                    setHeaders(res, filePath) {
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
            prisma_module_1.PrismaModule,
            settings_module_1.SettingsModule,
            numbering_module_1.NumberingModule,
            auth_module_1.AuthModule,
            customers_module_1.CustomersModule,
            vehicles_module_1.VehiclesModule,
            insurance_module_1.InsuranceModule,
            quotations_module_1.QuotationsModule,
            job_cards_module_1.JobCardsModule,
            invoices_module_1.InvoicesModule,
            payments_module_1.PaymentsModule,
            customer_credits_module_1.CustomerCreditsModule,
            customer_statement_module_1.CustomerStatementModule,
            photos_module_1.PhotosModule,
            damage_module_1.DamageModule,
            stickers_module_1.StickersModule,
            tracking_module_1.TrackingModule,
            inventory_module_1.InventoryModule,
            purchase_module_1.PurchaseModule,
            accounting_module_1.AccountingModule,
            reports_module_1.ReportsModule,
        ],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map