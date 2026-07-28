import { RoleName } from '@prisma/client';
export declare const ROLES_KEY = "roles";
export declare const Roles: (...roles: RoleName[]) => import("@nestjs/common").CustomDecorator<string>;
export declare const STAFF_ROLES: RoleName[];
export declare const FINANCE_ROLES: RoleName[];
