"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CustomerStatementModule = void 0;
const common_1 = require("@nestjs/common");
const customer_statement_service_1 = require("./customer-statement.service");
const customer_statement_controller_1 = require("./customer-statement.controller");
let CustomerStatementModule = class CustomerStatementModule {
};
exports.CustomerStatementModule = CustomerStatementModule;
exports.CustomerStatementModule = CustomerStatementModule = __decorate([
    (0, common_1.Module)({
        providers: [customer_statement_service_1.CustomerStatementService],
        controllers: [customer_statement_controller_1.CustomerStatementController],
        exports: [customer_statement_service_1.CustomerStatementService],
    })
], CustomerStatementModule);
//# sourceMappingURL=customer-statement.module.js.map