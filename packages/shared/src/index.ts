export const ROLES = [
  'ADMIN',
  'MANAGER',
  'ACCOUNTANT',
  'SERVICE_ADVISOR',
  'MECHANIC',
  'STOREKEEPER',
  'CUSTOMER',
] as const;
export type Role = (typeof ROLES)[number];

export const CUSTOMER_TYPES = [
  'WALK_IN',
  'INSURANCE',
  'SALVAGE',
  'CORPORATE',
  'SUPPLIER',
] as const;
export type CustomerType = (typeof CUSTOMER_TYPES)[number];

export const DOC_TYPES = [
  'QUOTATION',
  'JOB_CARD',
  'PROFORMA_INVOICE',
  'TAX_INVOICE',
  'SALES_INVOICE',
  'PURCHASE_BILL',
  'RECEIPT_VOUCHER',
  'PAYMENT_VOUCHER',
  'SALARY_VOUCHER',
  'JOURNAL_VOUCHER',
] as const;
export type DocType = (typeof DOC_TYPES)[number];

export const QUOTATION_STATUSES = ['DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'REVISED'] as const;
export type QuotationStatus = (typeof QUOTATION_STATUSES)[number];

export const LINE_ITEM_TYPES = ['LABOUR', 'SPARE_PART', 'PAINT_MATERIAL', 'CONSUMABLE', 'SERVICE'] as const;
export type LineItemType = (typeof LINE_ITEM_TYPES)[number];

export const PHOTO_CATEGORIES = [
  'FRONT', 'REAR', 'LEFT', 'RIGHT', 'PLATE', 'ODOMETER', 'INTERIOR',
  'DAMAGE_CLOSEUP', 'SPARE_PART', 'BEFORE_REPAIR', 'AFTER_REPAIR',
  'REGISTRATION_CARD', 'CIVIL_ID',
] as const;
export type PhotoCategory = (typeof PHOTO_CATEGORIES)[number];

export const DAMAGE_CATEGORIES = [
  'DENT', 'SCRATCH', 'BROKEN', 'PAINT_DAMAGE', 'RUST', 'MISSING_PART',
  'REPLACE_REQUIRED', 'REPAIR_REQUIRED',
] as const;

export const DEFAULT_DEPARTMENTS = ['Denting', 'Painting', 'Mechanical', 'Electrical', 'AC', 'Polishing'];
export const DEFAULT_JOB_STATUSES = [
  'Vehicle received', 'Inspection pending', 'Quotation prepared', 'Waiting for approval',
  'Approved', 'Work in progress', 'Parts pending', 'Denting', 'Painting',
  'Mechanical work', 'Electrical work', 'Quality check', 'Ready for delivery',
  'Delivered', 'Cancelled',
];
export const DEFAULT_PRIORITIES = ['Normal', 'Urgent', 'Insurance', 'Warranty', 'Rework'];

export const VAT_DEFAULT = 5;
export const CURRENCY = 'OMR';
