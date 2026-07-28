"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FINANCE_ROLES = exports.STAFF_ROLES = exports.Roles = exports.ROLES_KEY = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
exports.ROLES_KEY = 'roles';
const Roles = (...roles) => (0, common_1.SetMetadata)(exports.ROLES_KEY, roles);
exports.Roles = Roles;
exports.STAFF_ROLES = [
    client_1.RoleName.ADMIN,
    client_1.RoleName.MANAGER,
    client_1.RoleName.ACCOUNTANT,
    client_1.RoleName.SERVICE_ADVISOR,
    client_1.RoleName.MECHANIC,
    client_1.RoleName.STOREKEEPER,
];
exports.FINANCE_ROLES = [
    client_1.RoleName.ADMIN,
    client_1.RoleName.MANAGER,
    client_1.RoleName.ACCOUNTANT,
    client_1.RoleName.SERVICE_ADVISOR,
];
//# sourceMappingURL=roles.decorator.js.map