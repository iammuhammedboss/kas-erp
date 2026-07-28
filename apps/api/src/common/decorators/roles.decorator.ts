import { SetMetadata } from '@nestjs/common';
import { RoleName } from '@prisma/client';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: RoleName[]) => SetMetadata(ROLES_KEY, roles);

/**
 * Reusable role groups for access control. CUSTOMER is intentionally excluded
 * from both — customer accounts must never read other tenants' staff data.
 *
 *  - STAFF_ROLES   — any internal staff member (broad reads: vehicles,
 *                    settings, reports, photos).
 *  - FINANCE_ROLES — staff allowed to see financial documents and ledgers
 *                    (invoices, quotations, customers, payments).
 */
export const STAFF_ROLES: RoleName[] = [
  RoleName.ADMIN,
  RoleName.MANAGER,
  RoleName.ACCOUNTANT,
  RoleName.SERVICE_ADVISOR,
  RoleName.MECHANIC,
  RoleName.STOREKEEPER,
];

export const FINANCE_ROLES: RoleName[] = [
  RoleName.ADMIN,
  RoleName.MANAGER,
  RoleName.ACCOUNTANT,
  RoleName.SERVICE_ADVISOR,
];
