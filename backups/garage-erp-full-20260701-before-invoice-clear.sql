--
-- PostgreSQL database dump
--

\restrict bUpvf7wijVCnKokkt92T5CmMrAtwWAic9dJhHoFRFyOlpM7CCSZWrlG4OqJPWzk

-- Dumped from database version 14.23 (Ubuntu 14.23-0ubuntu0.22.04.1)
-- Dumped by pg_dump version 14.23 (Ubuntu 14.23-0ubuntu0.22.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


--
-- Name: AccountType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."AccountType" AS ENUM (
    'ASSET',
    'LIABILITY',
    'EQUITY',
    'INCOME',
    'EXPENSE'
);


--
-- Name: CustomerType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."CustomerType" AS ENUM (
    'WALK_IN',
    'INSURANCE',
    'INSURED',
    'SALVAGE',
    'CORPORATE',
    'SUPPLIER'
);


--
-- Name: DocType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."DocType" AS ENUM (
    'QUOTATION',
    'JOB_CARD',
    'PROFORMA_INVOICE',
    'TAX_INVOICE',
    'SALES_INVOICE',
    'PURCHASE_BILL',
    'RECEIPT_VOUCHER',
    'PAYMENT_VOUCHER',
    'SALARY_VOUCHER',
    'JOURNAL_VOUCHER'
);


--
-- Name: InvoiceType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."InvoiceType" AS ENUM (
    'TAX_INVOICE',
    'PROFORMA_INVOICE',
    'SALES_INVOICE',
    'INSURANCE_INVOICE',
    'WALK_IN_INVOICE',
    'SALVAGE_INVOICE'
);


--
-- Name: LineItemType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."LineItemType" AS ENUM (
    'LABOUR',
    'SPARE_PART',
    'PAINT_MATERIAL',
    'CONSUMABLE',
    'SERVICE'
);


--
-- Name: QuotationStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."QuotationStatus" AS ENUM (
    'DRAFT',
    'PENDING',
    'APPROVED',
    'REJECTED',
    'REVISED'
);


--
-- Name: RoleName; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."RoleName" AS ENUM (
    'ADMIN',
    'MANAGER',
    'ACCOUNTANT',
    'SERVICE_ADVISOR',
    'MECHANIC',
    'STOREKEEPER',
    'CUSTOMER'
);


--
-- Name: VoucherType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."VoucherType" AS ENUM (
    'RECEIPT',
    'PAYMENT',
    'JOURNAL',
    'CONTRA',
    'EXPENSE',
    'SALARY',
    'PURCHASE',
    'SALES'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: Account; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Account" (
    id text NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    type public."AccountType" NOT NULL,
    "parentId" text,
    active boolean DEFAULT true NOT NULL
);


--
-- Name: AuditLog; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."AuditLog" (
    id text NOT NULL,
    "userId" text,
    entity text NOT NULL,
    "entityId" text NOT NULL,
    action text NOT NULL,
    diff jsonb,
    "ipAddress" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: CreditApplication; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."CreditApplication" (
    id text NOT NULL,
    "creditId" text NOT NULL,
    "invoiceId" text NOT NULL,
    amount numeric(14,3) NOT NULL,
    "voucherNumber" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: Customer; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Customer" (
    id text NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    alias text,
    type public."CustomerType" DEFAULT 'WALK_IN'::public."CustomerType" NOT NULL,
    mobile text,
    email text,
    address text,
    vatin text,
    "contactPerson" text,
    "paymentTermDays" integer DEFAULT 0 NOT NULL,
    "openingBalance" numeric(14,3) DEFAULT 0 NOT NULL,
    notes text,
    active boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "insuranceCompanyId" text
);


--
-- Name: CustomerCredit; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."CustomerCredit" (
    id text NOT NULL,
    "customerId" text NOT NULL,
    amount numeric(14,3) NOT NULL,
    "sourcePaymentId" text,
    status text DEFAULT 'OPEN'::text NOT NULL,
    notes text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "appliedTotal" numeric(14,3) DEFAULT 0 NOT NULL,
    reference text
);


--
-- Name: CustomerDocument; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."CustomerDocument" (
    id text NOT NULL,
    "customerId" text NOT NULL,
    kind text NOT NULL,
    "fileUrl" text NOT NULL,
    "fileName" text NOT NULL,
    notes text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: DamageCategory; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."DamageCategory" (
    id text NOT NULL,
    name text NOT NULL,
    active boolean DEFAULT true NOT NULL,
    "position" integer DEFAULT 0 NOT NULL
);


--
-- Name: DamageMark; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."DamageMark" (
    id text NOT NULL,
    "damageReportId" text NOT NULL,
    "categoryId" text,
    shape text NOT NULL,
    geometry jsonb NOT NULL,
    severity text,
    notes text,
    "closeupUrl" text,
    "aiConfidence" double precision,
    "acceptedByStaff" boolean DEFAULT true NOT NULL
);


--
-- Name: DamageReport; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."DamageReport" (
    id text NOT NULL,
    "vehicleId" text NOT NULL,
    "jobCardId" text,
    "quotationId" text,
    diagram text,
    "photoUrl" text,
    notes text,
    "aiSource" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: Department; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Department" (
    id text NOT NULL,
    name text NOT NULL,
    active boolean DEFAULT true NOT NULL,
    "position" integer DEFAULT 0 NOT NULL
);


--
-- Name: DocumentNumberSeries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."DocumentNumberSeries" (
    id text NOT NULL,
    "docType" public."DocType" NOT NULL,
    prefix text NOT NULL,
    "customerId" text,
    "customerAlias" text,
    "branchCode" text,
    "financialYear" text,
    "startNumber" integer DEFAULT 1 NOT NULL,
    "nextNumber" integer DEFAULT 1 NOT NULL,
    padding integer DEFAULT 4 NOT NULL,
    separator text DEFAULT '-'::text NOT NULL,
    active boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: InsuranceClaim; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."InsuranceClaim" (
    id text NOT NULL,
    "claimNumber" text,
    "policyNumber" text,
    "surveyorName" text,
    "lpoNumber" text,
    "approvalNumber" text,
    "accidentDate" timestamp(3) without time zone,
    "insuranceCompanyId" text NOT NULL,
    "vehicleOwnerName" text,
    "vehiclePlate" text,
    "approvalStatus" text DEFAULT 'PENDING'::text NOT NULL,
    "quotationSentAt" timestamp(3) without time zone,
    "approvedAt" timestamp(3) without time zone,
    notes text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: Invoice; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Invoice" (
    id text NOT NULL,
    number text NOT NULL,
    type public."InvoiceType" NOT NULL,
    date timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "customerId" text NOT NULL,
    "vehicleId" text,
    "jobCardId" text,
    "insuranceClaimId" text,
    "vehicleReceivedAt" timestamp(3) without time zone,
    "vehicleDeliveredAt" timestamp(3) without time zone,
    notes text,
    terms text,
    discount numeric(14,3) DEFAULT 0 NOT NULL,
    "roundOff" numeric(14,3) DEFAULT 0 NOT NULL,
    "subTotal" numeric(14,3) DEFAULT 0 NOT NULL,
    "vatTotal" numeric(14,3) DEFAULT 0 NOT NULL,
    "grandTotal" numeric(14,3) DEFAULT 0 NOT NULL,
    "paidTotal" numeric(14,3) DEFAULT 0 NOT NULL,
    "qrPayload" text,
    status text DEFAULT 'OPEN'::text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: InvoiceItem; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."InvoiceItem" (
    id text NOT NULL,
    "invoiceId" text NOT NULL,
    type public."LineItemType" NOT NULL,
    "itemId" text,
    name text NOT NULL,
    description text,
    unit text,
    quantity numeric(14,3) DEFAULT 1 NOT NULL,
    rate numeric(14,3) DEFAULT 0 NOT NULL,
    discount numeric(14,3) DEFAULT 0 NOT NULL,
    "vatPercent" numeric(5,2) DEFAULT 0 NOT NULL,
    amount numeric(14,3) DEFAULT 0 NOT NULL,
    "position" integer DEFAULT 0 NOT NULL
);


--
-- Name: Item; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Item" (
    id text NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    alias text,
    "categoryId" text,
    unit text DEFAULT 'PCS'::text NOT NULL,
    type public."LineItemType" DEFAULT 'SPARE_PART'::public."LineItemType" NOT NULL,
    "purchaseRate" numeric(14,3) DEFAULT 0 NOT NULL,
    "sellingRate" numeric(14,3) DEFAULT 0 NOT NULL,
    "vatPercent" numeric(5,2) DEFAULT 0 NOT NULL,
    "openingStock" numeric(14,3) DEFAULT 0 NOT NULL,
    "currentStock" numeric(14,3) DEFAULT 0 NOT NULL,
    "minStock" numeric(14,3) DEFAULT 0 NOT NULL,
    barcode text,
    "supplierId" text,
    active boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: ItemCategory; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."ItemCategory" (
    id text NOT NULL,
    name text NOT NULL,
    active boolean DEFAULT true NOT NULL
);


--
-- Name: JobCard; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."JobCard" (
    id text NOT NULL,
    number text NOT NULL,
    date timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "customerId" text NOT NULL,
    "vehicleId" text NOT NULL,
    "insuranceClaimId" text,
    "sourceQuotationId" text,
    "customerComplaint" text,
    "serviceAdvisorNotes" text,
    "internalRemarks" text,
    "expectedDelivery" timestamp(3) without time zone,
    "priorityId" text,
    "statusId" text,
    "closedAt" timestamp(3) without time zone,
    "qrPayload" text,
    "stickerPrintedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "receptionChecklist" jsonb,
    "jobType" text,
    "receivedDate" timestamp(3) without time zone
);


--
-- Name: JobCardAssignment; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."JobCardAssignment" (
    id text NOT NULL,
    "jobCardId" text NOT NULL,
    "userId" text NOT NULL,
    "departmentId" text,
    "assignedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "releasedAt" timestamp(3) without time zone
);


--
-- Name: JobCardItem; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."JobCardItem" (
    id text NOT NULL,
    "jobCardId" text NOT NULL,
    type public."LineItemType" NOT NULL,
    "itemId" text,
    name text NOT NULL,
    description text,
    unit text,
    quantity numeric(14,3) DEFAULT 1 NOT NULL,
    rate numeric(14,3) DEFAULT 0 NOT NULL,
    discount numeric(14,3) DEFAULT 0 NOT NULL,
    "vatPercent" numeric(5,2) DEFAULT 0 NOT NULL,
    amount numeric(14,3) DEFAULT 0 NOT NULL,
    "position" integer DEFAULT 0 NOT NULL
);


--
-- Name: JobCardTask; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."JobCardTask" (
    id text NOT NULL,
    "jobCardId" text NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    name text NOT NULL,
    done boolean DEFAULT false NOT NULL,
    "completedAt" timestamp(3) without time zone,
    "completedById" text,
    notes text
);


--
-- Name: JobPriority; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."JobPriority" (
    id text NOT NULL,
    name text NOT NULL,
    color text,
    "position" integer DEFAULT 0 NOT NULL,
    active boolean DEFAULT true NOT NULL
);


--
-- Name: JobStatus; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."JobStatus" (
    id text NOT NULL,
    name text NOT NULL,
    color text,
    "isFinal" boolean DEFAULT false NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    active boolean DEFAULT true NOT NULL
);


--
-- Name: LedgerEntry; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."LedgerEntry" (
    id text NOT NULL,
    "voucherId" text,
    "accountId" text NOT NULL,
    "customerId" text,
    "invoiceId" text,
    debit numeric(14,3) DEFAULT 0 NOT NULL,
    credit numeric(14,3) DEFAULT 0 NOT NULL,
    date timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    narration text
);


--
-- Name: Payment; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Payment" (
    id text NOT NULL,
    "invoiceId" text,
    "customerId" text NOT NULL,
    amount numeric(14,3) NOT NULL,
    method text NOT NULL,
    reference text,
    date timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    notes text,
    "voucherNumber" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "isSynthetic" boolean DEFAULT false NOT NULL
);


--
-- Name: PaymentAllocation; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."PaymentAllocation" (
    id text NOT NULL,
    "paymentId" text NOT NULL,
    "invoiceId" text NOT NULL,
    amount numeric(14,3) NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: PurchaseBill; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."PurchaseBill" (
    id text NOT NULL,
    number text NOT NULL,
    "supplierId" text NOT NULL,
    date timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "supplierInvoiceNo" text,
    notes text,
    discount numeric(14,3) DEFAULT 0 NOT NULL,
    "subTotal" numeric(14,3) DEFAULT 0 NOT NULL,
    "vatTotal" numeric(14,3) DEFAULT 0 NOT NULL,
    "grandTotal" numeric(14,3) DEFAULT 0 NOT NULL,
    "paidTotal" numeric(14,3) DEFAULT 0 NOT NULL,
    status text DEFAULT 'OPEN'::text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: PurchaseBillItem; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."PurchaseBillItem" (
    id text NOT NULL,
    "purchaseId" text NOT NULL,
    "itemId" text NOT NULL,
    quantity numeric(14,3) DEFAULT 1 NOT NULL,
    rate numeric(14,3) DEFAULT 0 NOT NULL,
    discount numeric(14,3) DEFAULT 0 NOT NULL,
    "vatPercent" numeric(5,2) DEFAULT 0 NOT NULL,
    amount numeric(14,3) DEFAULT 0 NOT NULL
);


--
-- Name: Quotation; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Quotation" (
    id text NOT NULL,
    number text NOT NULL,
    date timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "customerId" text NOT NULL,
    "vehicleId" text,
    "insuranceClaimId" text,
    "vehicleReceivedAt" timestamp(3) without time zone,
    notes text,
    "termsConditions" text,
    discount numeric(14,3) DEFAULT 0 NOT NULL,
    "roundOff" numeric(14,3) DEFAULT 0 NOT NULL,
    "subTotal" numeric(14,3) DEFAULT 0 NOT NULL,
    "vatTotal" numeric(14,3) DEFAULT 0 NOT NULL,
    "grandTotal" numeric(14,3) DEFAULT 0 NOT NULL,
    status public."QuotationStatus" DEFAULT 'DRAFT'::public."QuotationStatus" NOT NULL,
    "approvedAt" timestamp(3) without time zone,
    "rejectedAt" timestamp(3) without time zone,
    "convertedJobCardId" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: QuotationItem; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."QuotationItem" (
    id text NOT NULL,
    "quotationId" text NOT NULL,
    type public."LineItemType" NOT NULL,
    "itemId" text,
    name text NOT NULL,
    description text,
    unit text,
    quantity numeric(14,3) DEFAULT 1 NOT NULL,
    rate numeric(14,3) DEFAULT 0 NOT NULL,
    discount numeric(14,3) DEFAULT 0 NOT NULL,
    "vatPercent" numeric(5,2) DEFAULT 0 NOT NULL,
    amount numeric(14,3) DEFAULT 0 NOT NULL,
    "position" integer DEFAULT 0 NOT NULL
);


--
-- Name: Setting; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Setting" (
    key text NOT NULL,
    value jsonb NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: StickerTemplate; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."StickerTemplate" (
    id text NOT NULL,
    name text NOT NULL,
    width_mm integer DEFAULT 80 NOT NULL,
    height_mm integer DEFAULT 50 NOT NULL,
    layout jsonb NOT NULL,
    active boolean DEFAULT true NOT NULL
);


--
-- Name: StockMovement; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."StockMovement" (
    id text NOT NULL,
    "itemId" text NOT NULL,
    delta numeric(14,3) NOT NULL,
    reason text NOT NULL,
    "refType" text,
    "refId" text,
    notes text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: User; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."User" (
    id text NOT NULL,
    email text NOT NULL,
    "passwordHash" text NOT NULL,
    "fullName" text NOT NULL,
    phone text,
    role public."RoleName" NOT NULL,
    active boolean DEFAULT true NOT NULL,
    "customerId" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: Vehicle; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Vehicle" (
    id text NOT NULL,
    code text NOT NULL,
    "customerId" text NOT NULL,
    "plateNumber" text NOT NULL,
    make text NOT NULL,
    model text NOT NULL,
    year integer,
    color text,
    "chassisNumber" text,
    "engineNumber" text,
    odometer integer,
    "fuelLevel" text,
    "registrationExpiry" timestamp(3) without time zone,
    "receivedAt" timestamp(3) without time zone,
    "deliveredAt" timestamp(3) without time zone,
    status text DEFAULT 'ACTIVE'::text NOT NULL,
    notes text,
    "ownerName" text,
    "ownerMobile" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: VehiclePhoto; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."VehiclePhoto" (
    id text NOT NULL,
    "vehicleId" text NOT NULL,
    "jobCardId" text,
    category text NOT NULL,
    "fileUrl" text NOT NULL,
    "previewUrl" text,
    "fileName" text NOT NULL,
    notes text,
    "uploadedById" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: Voucher; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Voucher" (
    id text NOT NULL,
    number text NOT NULL,
    type public."VoucherType" NOT NULL,
    date timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    narration text,
    "refType" text,
    "refId" text,
    "postedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


--
-- Data for Name: Account; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Account" (id, code, name, type, "parentId", active) FROM stdin;
cmpin4rq1001djvxbjottpicc	1000	Cash	ASSET	\N	t
cmpin4rq8001ejvxb7ie1k1hm	1010	Bank	ASSET	\N	t
cmpin4rqi001fjvxbqmpqur0g	1100	Accounts Receivable	ASSET	\N	t
cmpin4rqm001gjvxbhoeim2g2	1200	Inventory	ASSET	\N	t
cmpin4rqo001hjvxbi7bo3mp8	2100	Accounts Payable	LIABILITY	\N	t
cmpin4rqr001ijvxbi345ku1k	2200	VAT Output	LIABILITY	\N	t
cmpin4rqu001jjvxb1mu9wvzd	2210	VAT Input	ASSET	\N	t
cmpin4rr0001kjvxb0ejc3dd8	3000	Owner Equity	EQUITY	\N	t
cmpin4rr2001ljvxbvdkntdrt	4000	Sales — Service	INCOME	\N	t
cmpin4rr5001mjvxbv2v0mrdh	4010	Sales — Parts	INCOME	\N	t
cmpin4rr7001njvxbl10rzqkl	5000	Cost of Goods Sold	EXPENSE	\N	t
cmpin4rre001ojvxb4zztwe5q	5100	Salaries	EXPENSE	\N	t
cmpin4rrg001pjvxb13slvch7	5200	Rent	EXPENSE	\N	t
cmpin4rrj001qjvxbcevzdrez	5300	Utilities	EXPENSE	\N	t
\.


--
-- Data for Name: AuditLog; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."AuditLog" (id, "userId", entity, "entityId", action, diff, "ipAddress", "createdAt") FROM stdin;
\.


--
-- Data for Name: CreditApplication; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."CreditApplication" (id, "creditId", "invoiceId", amount, "voucherNumber", "createdAt") FROM stdin;
\.


--
-- Data for Name: Customer; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Customer" (id, code, name, alias, type, mobile, email, address, vatin, "contactPerson", "paymentTermDays", "openingBalance", notes, active, "createdAt", "updatedAt", "insuranceCompanyId") FROM stdin;
cmpxtigw8004gugy91q0wuv16	INS-0001	DHOFAR INSURANCE COMPANY ( S.A.O.G)	DHI	INSURANCE	24652000	\N	HEAD OFFICE : RUWI , CR NO: 1/31897/7\nPC : 112 , PO BOX : 1002, MBD AREA	OM1100005435	\N	0	0.000	\N	t	2026-06-03 08:42:02.889	2026-06-03 08:42:02.889	\N
cmpxtigx6004kugy9dnngd5mr	INS-0002	OMAN UNITED INSURANCE CO	OUIC	INSURANCE	24700100	\N	PC : 117 , PO BOX : 1522, WADI KABIR	OM1100098765	\N	0	0.000	\N	t	2026-06-03 08:42:02.922	2026-06-03 08:42:02.922	\N
cmpxtih3p0055ugy97asq9m7u	CUST-0009	Maryam Al Amri	\N	WALK_IN	92416928	\N	Bawshar, Muscat	\N	\N	0	0.000	\N	t	2026-06-03 08:42:03.157	2026-06-03 08:42:03.157	\N
cmpxtihi20069ugy9bza7lgka	CUST-0017	Maryam Al Rawahi	\N	WALK_IN	95925711	\N	Amerat, Muscat	\N	\N	0	0.000	\N	t	2026-06-03 08:42:03.675	2026-06-03 08:42:03.675	\N
cmpzlyv8z001kj78eiioksd4u	CUST-0024	LAILA SAID SAIF SAID SAIF AL SIYABI	\N	INSURED	97883775	ITMTM@GMAIL.COM	\N	NIL	97883775	0	0.000	\N	t	2026-06-04 14:46:23.411	2026-06-04 14:46:23.411	cmpxtigw8004gugy91q0wuv16
cmq2g6ois006lj78eka8dpaiu	CUST-0025	ZEYANA HAMOOD AL AZRI	\N	INSURED	92998919	\N	\N	\N	\N	0	0.000	\N	t	2026-06-06 14:27:48.772	2026-06-06 14:27:48.772	cmpxtigw8004gugy91q0wuv16
cmq5d2hn000arj78eigas2f1d	CUST-0026	CUSTOMER	\N	WALK_IN	\N	\N	\N	\N	\N	0	0.000	\N	t	2026-06-08 15:23:52.908	2026-06-08 15:23:52.908	\N
cmqdwy2lh00blj78ex9k2hmsy	CUST-0027	AL THEEL PLASTIC & RUBBER PROCESSING LLC	\N	CORPORATE	93990100	\N	\N	OM1100454169	\N	0	0.000	\N	t	2026-06-14 15:02:28.517	2026-06-14 15:02:28.517	\N
cmqf8xbn90001s324pclnkeoa	CUST-0028	LAILA SAID SAIF SAID SAIF AL SIYABI	\N	INSURED	97883775	\N	\N	\N	\N	0	0.000	\N	t	2026-06-15 13:25:35.156	2026-06-15 15:38:49.404	cmpxtigw8004gugy91q0wuv16
cmqgd8nn8000n8wpzirhwoqqe	CUST-0029	Shatha Khalaf Ali Al Hilali	\N	INSURED	99575464	\N	\N	\N	\N	0	0.000	\N	t	2026-06-16 08:14:08.562	2026-06-16 08:14:08.562	cmpxtigw8004gugy91q0wuv16
cmqgdnzrq002j8wpzz1w63uzk	CUST-0030	Sultan Habsi	\N	INSURED	93119300	\N	\N	\N	\N	0	0.000	\N	t	2026-06-16 08:26:04.118	2026-06-16 08:26:04.118	cmpxtigw8004gugy91q0wuv16
cmqge373o004t8wpzz2j0sr31	CUST-0031	Khalil Ibrahim Said Al Zadjali	\N	INSURED	93221180	\N	\N	\N	\N	0	0.000	\N	t	2026-06-16 08:37:53.46	2026-06-16 08:37:53.46	cmpxtigw8004gugy91q0wuv16
cmqhny4wu009a8wpzno72i8uy	CUST-0032	Hussam Saliim Fankhar Alshanfari	\N	INSURED	92050500	\N	\N	\N	\N	0	0.000	\N	t	2026-06-17 06:01:39.676	2026-06-17 06:10:27.346	cmpxtigw8004gugy91q0wuv16
cmqi1anoh00cg8wpztcw8i6u7	CUST-0033	Sarah Mohamed Khamis Al Araimi	\N	INSURED	99449909	\N	\N	\N	\N	0	0.000	\N	t	2026-06-17 12:15:18.879	2026-06-17 12:15:18.879	cmpxtigw8004gugy91q0wuv16
cmqi2rgcs00e88wpz09m1ekdr	CUST-0034	Zeyana Hamood Al Azri	\N	INSURED	92998919	\N	\N	\N	\N	0	0.000	\N	t	2026-06-17 12:56:22.156	2026-06-17 12:56:22.156	cmpxtigw8004gugy91q0wuv16
cmqj135bd00fy8wpzehp9ejrj	CUST-0035	Samir Mohamed Ahmed Al Bulushi	\N	INSURED	93322729	\N	\N	\N	\N	0	0.000	\N	t	2026-06-18 04:57:14.663	2026-06-18 04:57:14.663	cmpxtigw8004gugy91q0wuv16
cmqj3nhap00ij8wpz6a4cidlw	CUST-0036	MOHAMMED ABDULLAH SALIM	\N	WALK_IN	99669747	\N	\N	\N	\N	0	0.000	\N	t	2026-06-18 06:09:02.545	2026-06-18 06:09:02.545	\N
cmqnrh7z2003gh4cv5wdjlgiq	CUST-0037	Nasser Mohammed Nasser	\N	INSURED	97719378	\N	\N	\N	\N	0	0.000	\N	t	2026-06-21 12:27:06.011	2026-06-21 12:27:06.011	cmpxtigw8004gugy91q0wuv16
cmqoyuhz60001tl6gqhndh2z0	CUST-0038	Ahmed Issa Khamis Al Harthi	\N	INSURED	92420901	\N	\N	\N	\N	0	0.000	\N	t	2026-06-22 08:41:08.99	2026-06-22 08:41:08.99	cmpxtigw8004gugy91q0wuv16
cmqozgsga001ttl6g175jed4b	CUST-0039	Sulaiman Salim Mohammed Al Aisari	\N	INSURED	99887784	\N	\N	\N	\N	0	0.000	\N	t	2026-06-22 08:58:29.001	2026-06-22 08:58:29.001	cmpxtigw8004gugy91q0wuv16
cmqp6mg0i0001vz4hxbz6igsp	CUST-0040	Ahmed Mubarak Juma Al Zadjali	\N	INSURED	99855588	\N	\N	\N	\N	0	0.000	\N	t	2026-06-22 12:18:50.125	2026-06-22 12:18:50.125	cmpxtigw8004gugy91q0wuv16
cmqrl612a003hvz4hfou9aufg	CUST-0041	Khalid Nasser Salim Al Khudhairi	\N	INSURED	96974806	\N	\N	\N	\N	0	0.000	\N	t	2026-06-24 04:41:30.845	2026-06-24 05:25:22.93	cmpxtigw8004gugy91q0wuv16
cmqrlmko3005kvz4huztd4v59	CUST-0042	Zakariya Yahya Abdulla Al Rawahi	\N	INSURED	99467295	\N	\N	\N	\N	0	0.000	\N	t	2026-06-24 04:54:22.756	2026-06-24 05:35:28.293	cmpxtigw8004gugy91q0wuv16
cmqw3q9y4004u2wwoqzlwtrrj	CUST-0043	SAHAR AL HASANI	\N	WALK_IN	\N	\N	\N	\N	\N	0	0.000	\N	t	2026-06-27 08:32:13.276	2026-06-27 08:32:13.276	\N
cmqxe7bn9005f2wwoe2rfl1dp	CUST-0044	Tender Board	\N	CORPORATE	\N	\N	\N	\N	\N	0	0.000	\N	t	2026-06-28 06:13:10.965	2026-06-28 06:13:10.965	\N
cmqxjkvzi005n2wwo9bti1oyt	CUST-0045	Kamar Hashim Hassan	\N	INSURED	95278779	\N	\N	\N	\N	0	0.000	\N	t	2026-06-28 08:43:41.931	2026-06-28 08:43:41.931	cmpxtigw8004gugy91q0wuv16
cmr0qymbk0001sqsqw50hriir	CUST-0046	THE SHINING SPACE TRAD`	\N	INSURED	99596366	\N	\N	\N	\N	0	0.000	\N	t	2026-06-30 14:33:38.432	2026-06-30 14:33:38.432	cmpxtigw8004gugy91q0wuv16
cmr1lr7gc001sqowu0pfui5n2	CUST-0047	Mohamed Nassir Mohamed Al Abri	\N	INSURED	96525322	\N	\N	\N	\N	0	0.000	\N	t	2026-07-01 04:55:40.667	2026-07-01 04:55:40.667	cmpxtigw8004gugy91q0wuv16
\.


--
-- Data for Name: CustomerCredit; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."CustomerCredit" (id, "customerId", amount, "sourcePaymentId", status, notes, "createdAt", "updatedAt", "appliedTotal", reference) FROM stdin;
\.


--
-- Data for Name: CustomerDocument; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."CustomerDocument" (id, "customerId", kind, "fileUrl", "fileName", notes, "createdAt") FROM stdin;
\.


--
-- Data for Name: DamageCategory; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."DamageCategory" (id, name, active, "position") FROM stdin;
cmpin4rmy000qjvxbye9frnf9	Dent	t	0
cmpin4rn1000rjvxbl6ba0okj	Scratch	t	1
cmpin4rn3000sjvxb6998hi2q	Broken	t	2
cmpin4rn8000tjvxbnxw1cuz7	Paint damage	t	3
cmpin4rnc000ujvxb7jju9efq	Rust	t	4
cmpin4rng000vjvxb7kiaxt9j	Missing part	t	5
cmpin4rnj000wjvxbu3e2jblb	Replace required	t	6
cmpin4rnn000xjvxbv0ftgrhw	Repair required	t	7
\.


--
-- Data for Name: DamageMark; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."DamageMark" (id, "damageReportId", "categoryId", shape, geometry, severity, notes, "closeupUrl", "aiConfidence", "acceptedByStaff") FROM stdin;
\.


--
-- Data for Name: DamageReport; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."DamageReport" (id, "vehicleId", "jobCardId", "quotationId", diagram, "photoUrl", notes, "aiSource", "createdAt") FROM stdin;
\.


--
-- Data for Name: Department; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Department" (id, name, active, "position") FROM stdin;
cmpin4rjp0000jvxbseagdhnr	Denting	t	0
cmpin4rkt0001jvxbulpeml6z	Painting	t	1
cmpin4rkz0002jvxb9gkcq04m	Mechanical	t	2
cmpin4rl20003jvxbsoyzmfhe	Electrical	t	3
cmpin4rl80004jvxbd8tj50yw	AC	t	4
cmpin4rlb0005jvxbqbpoulrt	Polishing	t	5
\.


--
-- Data for Name: DocumentNumberSeries; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."DocumentNumberSeries" (id, "docType", prefix, "customerId", "customerAlias", "branchCode", "financialYear", "startNumber", "nextNumber", padding, separator, active, "createdAt", "updatedAt") FROM stdin;
cmpin4roi0013jvxbsw7orq8x	QUOTATION	SQ	\N	\N	\N	2026	1	76	4	-	t	2026-05-23 17:46:53.346	2026-07-01 05:25:52
cmpin4ror0014jvxbp9mbxqob	JOB_CARD	JC	\N	\N	\N	2026	1	64	4	-	t	2026-05-23 17:46:53.355	2026-07-01 05:26:48.59
cmpin4roz0016jvxbbkj6z2gf	TAX_INVOICE	TI	\N	\N	\N	2026	1	23	4	-	t	2026-05-23 17:46:53.364	2026-06-14 15:04:26.999
cmpin4rp30017jvxb8yb2kbuz	SALES_INVOICE	SI	\N	\N	\N	2026	1	15	4	-	t	2026-05-23 17:46:53.367	2026-06-03 08:42:14.643
cmpin4rpg0019jvxb2lydrt9j	RECEIPT_VOUCHER	RV	\N	\N	\N	2026	1	35	4	-	t	2026-05-23 17:46:53.38	2026-06-14 15:04:36.326
cmpin4rpy001cjvxb4gkv6mte	JOURNAL_VOUCHER	JV	\N	\N	\N	2026	1	56	4	-	t	2026-05-23 17:46:53.398	2026-07-01 06:22:40.614
cmpxtigwh004iugy9envotbwd	SALES_INVOICE	KHT	\N	DHI	\N	\N	10001	10007	5	-	t	2026-06-03 08:42:02.897	2026-07-01 06:20:35.554
cmpxtigx8004mugy9nyruox7k	SALES_INVOICE	KHT	\N	OUIC	\N	\N	10001	10002	5	-	t	2026-06-03 08:42:02.924	2026-06-06 08:03:20.492
cmpxtigy4004qugy9r3k23ytv	SALES_INVOICE	KHT	\N	LIVA	\N	\N	10001	10001	5	-	t	2026-06-03 08:42:02.956	2026-06-03 08:42:02.956
cmpxtigyw004uugy9adfpxosv	SALES_INVOICE	KHT	\N	VISN	\N	\N	10001	10001	5	-	t	2026-06-03 08:42:02.984	2026-06-03 08:42:02.984
cmpin4rpm001ajvxbgzv4a1ti	PAYMENT_VOUCHER	PV	\N	\N	\N	2026	1	1	4	-	t	2026-05-23 17:46:53.386	2026-05-23 17:46:53.386
cmpin4rpr001bjvxbti1kt04b	SALARY_VOUCHER	SAL	\N	\N	\N	2026	1	1	4	-	t	2026-05-23 17:46:53.391	2026-05-23 17:46:53.391
cmpin4rpc0018jvxbiqcruwg8	PURCHASE_BILL	PB	\N	\N	\N	2026	1	9	4	-	t	2026-05-23 17:46:53.377	2026-06-03 08:42:15.205
cmpin4row0015jvxbwsnh878o	PROFORMA_INVOICE	PI	\N	\N	\N	2026	1	1	4	-	t	2026-05-23 17:46:53.361	2026-06-03 08:34:07.503
\.


--
-- Data for Name: InsuranceClaim; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."InsuranceClaim" (id, "claimNumber", "policyNumber", "surveyorName", "lpoNumber", "approvalNumber", "accidentDate", "insuranceCompanyId", "vehicleOwnerName", "vehiclePlate", "approvalStatus", "quotationSentAt", "approvedAt", notes, "createdAt", "updatedAt") FROM stdin;
cmqgp4mnd00768wpzqqg9w5lg	206/0501/2026/C/000040	\N	QAIS`	\N	\N	2026-05-21 00:00:00	cmpxtigw8004gugy91q0wuv16	Shatha Khalaf Ali Al Hilali	\N	PENDING	\N	\N	\N	2026-06-16 13:46:56.042	2026-06-20 13:51:27.914
cmqmggks9001yh4cv09287aq4	802/0501/2026/C/000045	\N	QAIS	\N	\N	2026-05-30 00:00:00	cmpxtigw8004gugy91q0wuv16	ZEYANA HAMOOD AL AZRI	\N	PENDING	\N	\N	\N	2026-06-20 14:30:54.009	2026-06-20 14:38:15.591
cmqf9jg7k003fs3248sozbv2u	103/0501/2026/C/000775	\N	QAIS	\N	\N	2026-05-23 00:00:00	cmpxtigw8004gugy91q0wuv16	LAILA SAID SAIF SAID SAIF AL SIYABI	\N	PENDING	\N	\N	\N	2026-06-15 13:42:47.503	2026-06-16 13:28:07.215
cmqqriazb002evz4hxzj6w4j5	801/0502/2026/C/000067	\N	QAIS	\N	\N	2026-05-10 00:00:00	cmpxtigw8004gugy91q0wuv16	Ahmed Mubarak Juma Al Zadjali	\N	PENDING	\N	\N	\N	2026-06-23 14:51:15.096	2026-06-23 14:54:43.088
cmpz266zu0001j78ewu38h76i	RTHRTHR	RTHRTHRF	HFRHFGN	FGNFGN	FGNFGN	2026-05-04 00:00:00	cmpxtigw8004gugy91q0wuv16	GHH	\N	PENDING	\N	\N	\N	2026-06-04 05:32:12.907	2026-06-04 05:32:12.907
cmqgqb9pt008f8wpzg0awgw69	103/0501/2026/C/000785	\N	QAIS	\N	\N	2026-06-02 00:00:00	cmpxtigw8004gugy91q0wuv16	Khalil Ibrahim Said Al Zadjali	\N	PENDING	\N	\N	\N	2026-06-16 14:20:05.489	2026-06-16 15:31:19.893
cmq1y93gj001mj78exqi0kvg8	209/0501/2026/C/000048	\N	QAIS	\N	\N	2026-05-20 00:00:00	cmpxtigw8004gugy91q0wuv16	\N	\N	PENDING	\N	\N	\N	2026-06-06 06:05:48.356	2026-06-06 06:17:55.784
cmpxtiogl017zugy98t8yykis	860/2176/2026/C/841251	\N	\N	\N	\N	\N	cmpxtigx6004kugy9dnngd5mr	Maryam Al Amri	21574 M	PENDING	\N	\N	\N	2026-06-03 08:42:12.694	2026-06-06 08:03:59.473
cmq2grc34007pj78eclcaevfh	\N	\N	\N	\N	\N	\N	cmpxtigw8004gugy91q0wuv16	ZEYANA HAMOOD AL AZRI	\N	PENDING	\N	\N	\N	2026-06-06 14:43:52.432	2026-06-06 14:43:52.432
cmqholsct00ba8wpzhv1acghc	606/0501/2026/C/000006	\N	QAIS	\N	\N	2026-02-27 00:00:00	cmpxtigw8004gugy91q0wuv16	Sultan Habsi	\N	PENDING	\N	\N	\N	2026-06-17 06:20:03.149	2026-06-17 06:23:45.68
cmqnuxzf3005ah4cvh9gmy190	101/0503/2026/C/000200	\N	QAIS	\N	\N	2026-02-23 00:00:00	cmpxtigw8004gugy91q0wuv16	Nasser Mohammed Nasser	\N	PENDING	\N	\N	\N	2026-06-21 14:04:06.927	2026-06-21 14:49:03.508
cmqm3nr8u000bh4cv4lm6vexw	801/0502/2025/C/000176	\N	QAIS	\N	\N	2025-12-14 00:00:00	cmpxtigw8004gugy91q0wuv16	Hussam Saliim Fankhar Alshanfari	\N	PENDING	\N	\N	\N	2026-06-20 08:32:33.967	2026-06-20 13:27:51.298
cmqw2cocx003s2wwodizw7waq	502/0501/2026/C/000040	\N	QAIS	\N	\N	2026-06-10 00:00:00	cmpxtigw8004gugy91q0wuv16	Ahmed Issa Khamis Al Harthi	\N	PENDING	\N	\N	\N	2026-06-27 07:53:39.152	2026-06-27 07:54:57.487
cmqrn6bp40078vz4h5hsgt8h8	704/0501/2026/C/000016	\N	QAIS	\N	\N	2026-06-20 00:00:00	cmpxtigw8004gugy91q0wuv16	Zakariya Yahya Abdulla Al Rawahi	\N	PENDING	\N	\N	\N	2026-06-24 05:37:43.863	2026-06-24 05:39:48.475
cmqt9p557001a2wwotxaixy4h	102/0502/2026/C/000260	\N	QAIS	\N	\N	2026-05-29 00:00:00	cmpxtigw8004gugy91q0wuv16	Khalid Nasser Salim Al Khudhairi	\N	PENDING	\N	\N	\N	2026-06-25 08:55:59.562	2026-06-30 13:28:41.777
cmqp9kzhn001nvz4h11cay6p7	606/0501/2026/C/000009	\N	QAIS	\N	\N	2026-06-01 00:00:00	cmpxtigw8004gugy91q0wuv16	Sulaiman Salim Mohammed Al Aisari	\N	PENDING	\N	\N	\N	2026-06-22 13:41:40.907	2026-06-22 13:53:47.618
cmqs8eucr000164jzncs4iid3	107/0502/2026/c/000013	\N	qais	\N	\N	2026-06-15 00:00:00	cmpxtigw8004gugy91q0wuv16	Samir Mohamed Ahmed Al Bulushi	\N	PENDING	\N	\N	\N	2026-06-24 15:32:13.225	2026-06-25 06:26:34.158
cmr0roqzo002rsqsqbek4cyku	103/0501/2026/C/000831	\N	QAIS	\N	\N	2026-06-11 00:00:00	cmpxtigw8004gugy91q0wuv16	THE SHINING SPACE TRAD`	\N	PENDING	\N	\N	\N	2026-06-30 14:53:57.539	2026-06-30 15:33:00.871
cmqj2gs0300hk8wpzouao66rl	209/0501/2026/C/000048	\N	QAIS	\N	\N	2026-05-20 00:00:00	cmpxtigw8004gugy91q0wuv16	Sarah Mohamed Khamis Al Araimi	\N	PENDING	\N	\N	\N	2026-06-18 05:35:50.21	2026-07-01 06:22:40.553
cmr1mu11k003uqowumuibpup5	610/0502/2026/C/000055	\N	QAIS	\N	\N	2026-05-20 00:00:00	cmpxtigw8004gugy91q0wuv16	Mohamed Nassir Mohamed Al Abri	\N	PENDING	\N	\N	\N	2026-07-01 05:25:51.944	2026-07-01 05:32:41.805
\.


--
-- Data for Name: Invoice; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Invoice" (id, number, type, date, "customerId", "vehicleId", "jobCardId", "insuranceClaimId", "vehicleReceivedAt", "vehicleDeliveredAt", notes, terms, discount, "roundOff", "subTotal", "vatTotal", "grandTotal", "paidTotal", "qrPayload", status, "createdAt", "updatedAt") FROM stdin;
cmq1ylli4002pj78egmulb9dr	KHT-DHI-10002	INSURANCE_INVOICE	2026-06-06 06:15:31.612	cmpxtigw8004gugy91q0wuv16	cmpzlpcsc001ij78e3yp2rszl	cmq1ygc5t0027j78e4j2k1ubw	cmq1y93gj001mj78exqi0kvg8	\N	\N			0.000	0.000	580.000	29.000	609.000	0.000	\N	OPEN	2026-06-06 06:15:31.612	2026-06-06 06:17:55.844
cmq22g8xe005lj78ezzm7vc30	KHT-OUIC-10001	INSURANCE_INVOICE	2026-06-06 08:03:20.497	cmpxtigx6004kugy9dnngd5mr	cmpxtih4f0057ugy9jz6brsji	cmq22edfm005dj78ec3040vzm	cmpxtiogl017zugy98t8yykis	\N	\N			0.000	0.000	350.000	17.500	367.500	0.000	\N	OPEN	2026-06-06 08:03:20.497	2026-06-06 08:03:59.52
cmq2iz0ed0088j78ecwwflbfx	KHT-DHI-10003	INSURANCE_INVOICE	2026-06-06 15:45:49.764	cmpxtigw8004gugy91q0wuv16	cmq2ghi1p006nj78exnr7lmt3	cmq2gsbu30080j78eabogfl24	cmq2grc34007pj78eclcaevfh	\N	\N	\N	\N	0.000	0.000	480.000	0.000	480.000	0.000	\N	OPEN	2026-06-06 15:45:49.764	2026-06-06 15:45:49.764
cmqdx0m0z00bqj78e1p4w45fr	TI-2026-0022	TAX_INVOICE	2026-06-14 15:04:27.011	cmqdwy2lh00blj78ex9k2hmsy	cmqdwz55l00bnj78etcakmv0z	\N	\N	\N	\N			0.000	0.000	30.000	0.000	30.000	30.000	\N	PAID	2026-06-14 15:04:27.011	2026-06-14 15:04:36.344
cmqf9tkjc004js324u19rma0x	KHT-DHI-10004	INSURANCE_INVOICE	2026-06-15 13:50:39.67	cmpxtigw8004gugy91q0wuv16	cmqf90a570003s3249papjomv	cmqf9kswj003vs324wmv7tqsr	cmqf9jg7k003fs3248sozbv2u	2026-06-03 00:00:00	2026-06-14 00:00:00			0.000	0.000	720.000	36.000	756.000	0.000	\N	OPEN	2026-06-15 13:50:39.67	2026-06-15 13:54:01.315
cmqgsv6ye008v8wpz2bzjoz12	KHT-DHI-10005	INSURANCE_INVOICE	2026-06-16 15:31:34.262	cmpxtigw8004gugy91q0wuv16	cmqge81fo004v8wpz4g53bxvu	cmqgqc15v008n8wpzrcp4e804	cmqgqb9pt008f8wpzg0awgw69	\N	\N	\N	\N	0.000	0.000	630.000	0.000	630.000	0.000	\N	OPEN	2026-06-16 15:31:34.262	2026-06-16 15:31:34.262
cmr1osepb005xqowu36uocmaj	KHT-DHI-10006	INSURANCE_INVOICE	2026-07-01 06:20:35.566	cmpxtigw8004gugy91q0wuv16	cmqi1mu1n00ci8wpzy0wkp3ik	cmqj2je1400hz8wpzhl8v6a2b	cmqj2gs0300hk8wpzouao66rl	2026-06-10 00:00:00	2026-06-02 00:00:00			0.000	0.000	1650.000	75.000	1725.000	0.000	\N	OPEN	2026-07-01 06:20:35.566	2026-07-01 06:22:40.629
\.


--
-- Data for Name: InvoiceItem; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."InvoiceItem" (id, "invoiceId", type, "itemId", name, description, unit, quantity, rate, discount, "vatPercent", amount, "position") FROM stdin;
cmq1yoorn0042j78e4se78dhl	cmq1ylli4002pj78egmulb9dr	LABOUR	\N				1.000	95.000	0.000	5.00	95.000	0
cmq1yoorn0043j78eedkwigik	cmq1ylli4002pj78egmulb9dr	SPARE_PART	\N				1.000	485.000	0.000	5.00	485.000	1
cmq22h30k0069j78eno34tjk0	cmq22g8xe005lj78ezzm7vc30	LABOUR	\N				2.000	50.000	0.000	5.00	100.000	0
cmq22h30l006aj78exr4ld237	cmq22g8xe005lj78ezzm7vc30	SPARE_PART	\N		\N	\N	1.000	250.000	0.000	5.00	250.000	1
cmq2iz0ed0089j78ebiegieuy	cmq2iz0ed0088j78ecwwflbfx	LABOUR	\N	FRONT BUMPER 	\N	\N	1.000	25.000	0.000	0.00	25.000	0
cmq2iz0ed008aj78ekh9vgr5c	cmq2iz0ed0088j78ecwwflbfx	LABOUR	\N	FRONT REINFORCEMENT 	\N	\N	1.000	5.000	0.000	0.00	5.000	1
cmq2iz0ed008bj78ehq6y2jgq	cmq2iz0ed0088j78ecwwflbfx	SPARE_PART	\N	FRONT BUMPER + BRACKETS 	\N	\N	1.000	250.000	0.000	0.00	250.000	2
cmq2iz0ed008cj78ezrvx1ucx	cmq2iz0ed0088j78ecwwflbfx	SPARE_PART	\N	FRONT GRILL + CHROME MOULDING 	\N	\N	1.000	100.000	0.000	0.00	100.000	3
cmq2iz0ed008dj78e1741djf4	cmq2iz0ed0088j78ecwwflbfx	SPARE_PART	\N	FRONT DIFFUSER CHROME 2X	\N	\N	1.000	100.000	0.000	0.00	100.000	4
cmqdx0m0z00brj78ehg7id22h	cmqdx0m0z00bqj78e1p4w45fr	LABOUR	\N	BACK BUMPER REPAIR AND PAINTING	\N	\N	1.000	30.000	0.000	0.00	30.000	0
cmqf9xw390062s324ts5t4q2o	cmqf9tkjc004js324u19rma0x	LABOUR	\N				1.000	35.000	0.000	5.00	35.000	0
cmqf9xw390063s3243gw875k5	cmqf9tkjc004js324u19rma0x	SPARE_PART	\N	 			1.000	685.000	0.000	5.00	685.000	1
cmqgsv6ye008w8wpz2psr66x1	cmqgsv6ye008v8wpz2bzjoz12	LABOUR	\N	FRONT WIND SCREEN FITTING			1.000	30.000	0.000	0.00	30.000	0
cmqgsv6ye008x8wpzzehj90lq	cmqgsv6ye008v8wpz2bzjoz12	SPARE_PART	\N	FRONT WIND SCREEN 			1.000	600.000	0.000	0.00	600.000	1
cmr1ov368006sqowu9wx1mppp	cmr1osepb005xqowu36uocmaj	LABOUR	\N				1.000	150.000	0.000	0.00	150.000	0
cmr1ov368006tqowuck4vp7d4	cmr1osepb005xqowu36uocmaj	SPARE_PART	\N		\N	\N	1.000	1500.000	0.000	5.00	1500.000	1
\.


--
-- Data for Name: Item; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Item" (id, code, name, alias, "categoryId", unit, type, "purchaseRate", "sellingRate", "vatPercent", "openingStock", "currentStock", "minStock", barcode, "supplierId", active, "createdAt", "updatedAt") FROM stdin;
\.


--
-- Data for Name: ItemCategory; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."ItemCategory" (id, name, active) FROM stdin;
cmpin4rnu000yjvxbcfba3ti0	Spare parts	t
cmpin4rnz000zjvxbhdtjxha3	Labour	t
cmpin4ro20010jvxb9fmzvlgp	Paint materials	t
cmpin4ro70011jvxb94uq8z8v	Consumables	t
cmpin4roa0012jvxb9ubcsjah	Services	t
cmpxthjf7002pugy9ttlascky	Engine Parts	t
cmpxthjg9002qugy97oftgvcf	Brakes	t
cmpxthjh6002rugy9cob75rio	Filters	t
cmpxthjhz002sugy9pfri8cn0	Body Parts	t
cmpxthjir002tugy94cwyh46t	Electrical	t
\.


--
-- Data for Name: JobCard; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."JobCard" (id, number, date, "customerId", "vehicleId", "insuranceClaimId", "sourceQuotationId", "customerComplaint", "serviceAdvisorNotes", "internalRemarks", "expectedDelivery", "priorityId", "statusId", "closedAt", "qrPayload", "stickerPrintedAt", "createdAt", "updatedAt", "receptionChecklist", "jobType", "receivedDate") FROM stdin;
cmpz2670n0004j78e7kslcbak	JC-2026-0041	2026-06-04 05:32:12.935	cmpxtigw8004gugy91q0wuv16	cmpxtihj2006dugy9ox4yv9qy	cmpz266zu0001j78ewu38h76i	\N	\N	\N	\N	2026-05-04 00:00:00	cmpin4rlj0008jvxbgm0fz65s	cmpin4rlw000bjvxbk3c4jwrk	\N	f0da269dbedae831259276de57c5074e	\N	2026-06-04 05:32:12.935	2026-06-04 05:32:29.247	{"jack": true, "radio": true, "lighter": true, "matting": true, "toolBox": true, "spareWheel": true}	\N	\N
cmq2gsbu30080j78eabogfl24	JC-2026-0044	2026-06-06 14:44:38.763	cmpxtigw8004gugy91q0wuv16	cmq2ghi1p006nj78exnr7lmt3	cmq2grc34007pj78eclcaevfh	cmq2grc3o007sj78eifw1f0cy	\N	\N	\N	\N	\N	cmpin4rm6000ejvxbagxvyw61	\N	ceb2ecb2ebc200f53e1fe79c1e56664f	2026-06-06 15:44:38.135	2026-06-06 14:44:38.763	2026-06-07 14:07:07.398	\N	\N	\N
cmqf9kswj003vs324wmv7tqsr	JC-2026-0046	2026-06-15 13:43:50.61	cmpxtigw8004gugy91q0wuv16	cmqf90a570003s3249papjomv	cmqf9jg7k003fs3248sozbv2u	cmqf9jg8o003is324vui4kvko			\N	2026-06-14 00:00:00	cmpin4rlj0008jvxbgm0fz65s	cmpin4rms000ojvxbwxu0o1k7	\N	21225c5ab63ae902ac34a137a2fb4d7b	\N	2026-06-15 13:43:50.61	2026-06-16 13:28:07.223	{"jack": true, "radio": true, "wipers": true, "antenna": true, "lighter": true, "matting": true, "toolBox": true, "wheelCaps": true, "spareWheel": true}	DHI	\N
cmqgqc15v008n8wpzrcp4e804	JC-2026-0048	2026-06-16 14:20:41.059	cmpxtigw8004gugy91q0wuv16	cmqge81fo004v8wpz4g53bxvu	cmqgqb9pt008f8wpzg0awgw69	cmqgqb9qb008i8wpzdpri2jvy			\N	2026-06-22 00:00:00	cmpin4rlj0008jvxbgm0fz65s	cmpin4rms000ojvxbwxu0o1k7	\N	9d9f58ad615fb3b2e7edcf24edab8d7a	2026-06-16 15:37:55.43	2026-06-16 14:20:41.059	2026-06-16 15:37:55.432	{"jack": true, "radio": true, "wipers": true, "antenna": true, "lighter": true, "matting": true, "toolBox": true, "wheelCaps": true, "spareWheel": true}	DHI	\N
cmqmgousw002fh4cvsiri09um	JC-2026-0052	2026-06-20 14:37:20.24	cmpxtigw8004gugy91q0wuv16	cmqi2y6ip00ea8wpz6wjluqbq	cmqmggks9001yh4cv09287aq4	cmqmggksx0021h4cv5zcdykwx			\N	2026-06-17 00:00:00	cmpin4rlj0008jvxbgm0fz65s	cmpin4rms000ojvxbwxu0o1k7	\N	fd19c952ebd0eddb24cce162c0930aea	2026-06-20 14:48:16.228	2026-06-20 14:37:20.24	2026-06-20 14:48:16.229	{"jack": true, "radio": true, "wipers": true, "antenna": true, "lighter": true, "matting": true, "toolBox": true, "wheelCaps": true, "spareWheel": true}	\N	\N
cmqqrkha5002uvz4h1q97muf9	JC-2026-0055	2026-06-23 14:52:56.573	cmpxtigw8004gugy91q0wuv16	cmqp6vaei0003vz4htp1wbdji	cmqqriazb002evz4hxzj6w4j5	cmqqrib0v002hvz4hxo160s89			\N	2026-06-22 00:00:00	cmpin4rlj0008jvxbgm0fz65s	cmpin4rms000ojvxbwxu0o1k7	\N	7eb3a577f61b2ab138a5c1d601311d77	\N	2026-06-23 14:52:56.573	2026-06-23 14:54:43.098	{"jack": true, "radio": true, "wipers": true, "antenna": true, "lighter": true, "matting": true, "toolBox": true, "wheelCaps": true, "spareWheel": true}	\N	\N
cmq22edfm005dj78ec3040vzm	JC-2026-0043	2026-06-06 08:01:53.026	cmpxtigx6004kugy9dnngd5mr	cmpxtih4f0057ugy9jz6brsji	cmpxtiogl017zugy98t8yykis	cmpxtiogx0182ugy97kkwggps	\N	\N	\N	\N	\N	cmpin4rm9000fjvxb1c3f0e95	\N	a861d8f266ac2da1c806ba8586376d2d	2026-06-06 08:02:57.384	2026-06-06 08:01:53.026	2026-06-06 08:02:57.385	\N	\N	\N
cmq1ygc5t0027j78e4j2k1ubw	JC-2026-0042	2026-06-06 06:11:26.225	cmpxtigw8004gugy91q0wuv16	cmpzlpcsc001ij78e3yp2rszl	cmq1y93gj001mj78exqi0kvg8	cmq1y93he001pj78ef9475hfa			\N	2026-06-10 00:00:00	cmpin4rlj0008jvxbgm0fz65s	cmpin4rm6000ejvxbagxvyw61	\N	a7f7bc346d00d88b2eeb051b75f7fbb2	2026-06-06 08:37:53.834	2026-06-06 06:11:26.225	2026-06-06 08:37:53.835	{"jack": true, "radio": true, "antenna": true, "lighter": true, "matting": true, "toolBox": true, "spareWheel": true}	DHI	\N
cmqhoph6a00bx8wpze5028bew	JC-2026-0049	2026-06-17 06:22:55.283	cmpxtigw8004gugy91q0wuv16	cmqgdulpz002l8wpzr15q1icy	cmqholsct00ba8wpzhv1acghc	cmqholsh700bd8wpz224063jy			\N	2026-06-15 00:00:00	cmpin4rlj0008jvxbgm0fz65s	cmpin4rms000ojvxbwxu0o1k7	\N	a969af45f0b9302783d5f9ad84c24121	\N	2026-06-17 06:22:55.283	2026-06-17 06:23:45.687	{"jack": true, "radio": true, "wipers": true, "antenna": true, "lighter": true, "matting": true, "toolBox": true, "wheelCaps": true, "spareWheel": true}	DHI	\N
cmqm3o704000wh4cvh881h53q	JC-2026-0051	2026-06-20 08:32:54.387	cmpxtigw8004gugy91q0wuv16	cmqho4to7009c8wpzpblrgfqx	cmqm3nr8u000bh4cv4lm6vexw	cmqm3nra6000eh4cvvmh182k9			\N	2026-06-18 00:00:00	cmpin4rlj0008jvxbgm0fz65s	cmpin4rms000ojvxbwxu0o1k7	\N	7db5c3690c6e02eaadde4c5b3ccac128	2026-06-20 08:40:55.193	2026-06-20 08:32:54.387	2026-06-20 08:40:55.194	{"jack": true, "radio": true, "wipers": true, "antenna": true, "lighter": true, "matting": true, "toolBox": true, "wheelCaps": true, "spareWheel": true}	\N	\N
cmq5d88ji00awj78ek22fpbpe	JC-2026-0045	2026-06-08 15:28:21.03	cmq5d2hn000arj78eigas2f1d	cmq5d393p00atj78epi2lduow	\N	\N			\N	\N	\N	cmpin4rms000ojvxbwxu0o1k7	\N	7302425531424738759bb0db85ad658a	\N	2026-06-08 15:28:21.03	2026-06-20 13:50:30.272	{}	\N	\N
cmqgp7bi2007o8wpzbs3aqyvj	JC-2026-0047	2026-06-16 13:49:01.562	cmpxtigw8004gugy91q0wuv16	cmqgdggf9000p8wpzmv4mfh5x	cmqgp4mnd00768wpzqqg9w5lg	cmqgp4mo200798wpzxv76siab			\N	2026-06-16 00:00:00	cmpin4rlj0008jvxbgm0fz65s	cmpin4rms000ojvxbwxu0o1k7	\N	33474701bf603d6d905f65b68717bf1a	2026-06-20 13:56:48.363	2026-06-16 13:49:01.562	2026-06-20 13:56:48.364	{"jack": true, "radio": true, "wipers": true, "antenna": true, "lighter": true, "matting": true, "toolBox": true, "wheelCaps": true, "spareWheel": true}	DHI	\N
cmqnuyip8005xh4cvraj97qy5	JC-2026-0053	2026-06-21 14:04:31.916	cmpxtigw8004gugy91q0wuv16	cmqnrnovw003ih4cvsz7t6u1v	cmqnuxzf3005ah4cvh9gmy190	cmqnuxzfz005dh4cvo628q2zm			\N	2026-06-21 00:00:00	cmpin4rlj0008jvxbgm0fz65s	cmpin4rms000ojvxbwxu0o1k7	\N	e62fcb65a5e02462e8ddf87d077b35ed	\N	2026-06-21 14:04:31.916	2026-06-21 14:49:11.466	{"jack": true, "radio": true, "wipers": true, "antenna": true, "lighter": true, "matting": true, "toolBox": true, "wheelCaps": true, "spareWheel": true}	\N	\N
cmqp9lptz001yvz4hkowvjg05	JC-2026-0054	2026-06-22 13:42:15.046	cmpxtigw8004gugy91q0wuv16	cmqozomti001vtl6gvbh4zzxa	cmqp9kzhn001nvz4h11cay6p7	cmqp9kzir001qvz4hlzmxa38d			\N	2026-06-22 00:00:00	cmpin4rlj0008jvxbgm0fz65s	cmpin4rms000ojvxbwxu0o1k7	\N	51df47630149414194da1acb8d4ba0f0	\N	2026-06-22 13:42:15.046	2026-06-22 13:53:47.629	{"jack": true, "radio": true, "wipers": true, "antenna": true, "lighter": true, "matting": true, "toolBox": true, "wheelCaps": true, "spareWheel": true}	DHI	\N
cmqrn7i9i007jvz4hqzd7t378	JC-2026-0056	2026-06-24 05:38:39.03	cmpxtigw8004gugy91q0wuv16	cmqrlsu4t005mvz4hg67zm6z2	cmqrn6bp40078vz4h5hsgt8h8	cmqrn6bq9007bvz4hvw3fksrm			\N	2026-06-25 00:00:00	cmpin4rlj0008jvxbgm0fz65s	cmpin4rms000ojvxbwxu0o1k7	\N	ffc0778f76b0e7162d59487ec0ea7707	\N	2026-06-24 05:38:39.03	2026-06-29 14:05:37.279	{"jack": true, "radio": true, "wipers": true, "antenna": true, "lighter": true, "matting": true, "toolBox": true, "wheelCaps": true, "spareWheel": true}	DHI	\N
cmqs8ffqs000t64jzloqw8muj	JC-2026-0057	2026-06-24 15:32:40.948	cmpxtigw8004gugy91q0wuv16	cmqj19t6q00g08wpzqf0w4xlx	cmqs8eucr000164jzncs4iid3	cmqs8euea000464jzl4kjhf3j			\N	2026-06-24 00:00:00	cmpin4rlj0008jvxbgm0fz65s	cmpin4rms000ojvxbwxu0o1k7	\N	d6eac85a3974ded9b9109832cfb00443	\N	2026-06-24 15:32:40.948	2026-06-25 06:29:08.548	{"jack": true, "radio": true, "wipers": true, "antenna": true, "lighter": true, "matting": true, "toolBox": true, "wheelCaps": true, "spareWheel": true}	\N	\N
cmqt9uciw00272wwo8w2u6yom	JC-2026-0058	2026-06-06 00:00:00	cmpxtigw8004gugy91q0wuv16	cmqrlc60z003jvz4hz9siycxv	cmqt9p557001a2wwotxaixy4h	cmqt9p566001d2wwo8y1q446z			\N	2026-06-23 00:00:00	cmpin4rlj0008jvxbgm0fz65s	cmpin4rms000ojvxbwxu0o1k7	\N	e6a3fceee6a805edebc6d144ad3e7739	2026-06-30 14:18:40.712	2026-06-25 09:00:02.404	2026-06-30 14:18:40.713	{"jack": true, "radio": true, "wipers": true, "antenna": true, "lighter": true, "matting": true, "toolBox": true, "wheelCaps": true, "spareWheel": true}	DHI	\N
cmr0rpgsv003hsqsq5hbn1bkt	JC-2026-0062	2026-06-30 00:00:00	cmpxtigw8004gugy91q0wuv16	cmr0r42zw000dsqsq88gba0lm	cmr0roqzo002rsqsqbek4cyku	cmr0ror13002usqsqoctayn61			\N	2026-06-26 00:00:00	cmpin4rlj0008jvxbgm0fz65s	cmpin4rme000gjvxbtn9rujhe	\N	b54e406d8db98171b6d427a57fe5a271	\N	2026-06-30 14:54:30.99	2026-06-30 15:33:00.881	{"jack": true, "radio": true, "wipers": true, "antenna": true, "lighter": true, "matting": true, "toolBox": true, "wheelCaps": true, "spareWheel": true}	DHI	2026-06-17 00:00:00
cmqj2je1400hz8wpzhl8v6a2b	JC-2026-0050	2026-06-09 00:00:00	cmpxtigw8004gugy91q0wuv16	cmqi1mu1n00ci8wpzy0wkp3ik	cmqj2gs0300hk8wpzouao66rl	cmqj2gs1r00hn8wpzyybspee5			\N	2026-06-23 00:00:00	cmpin4rlj0008jvxbgm0fz65s	cmpin4rms000ojvxbwxu0o1k7	\N	9e433cfd3b6c3cc71e967dfd5045103b	\N	2026-06-18 05:37:52.072	2026-07-01 06:21:30.305	{"jack": true, "radio": true, "wipers": true, "antenna": true, "lighter": true, "matting": true, "toolBox": true, "wheelCaps": true, "spareWheel": true}	DHI	\N
cmqw2dhlm00482wwo7q1uqeum	JC-2026-0059	2026-06-27 07:54:17.049	cmpxtigw8004gugy91q0wuv16	cmqoz300x0003tl6gwypx4hy6	cmqw2cocx003s2wwodizw7waq	cmqw2coea003v2wwo7jvxp099			\N	2026-06-22 00:00:00	cmpin4rlj0008jvxbgm0fz65s	cmpin4rms000ojvxbwxu0o1k7	\N	528da6e057b77b794f72b7c2b98ba1a3	\N	2026-06-27 07:54:17.049	2026-06-27 07:54:57.495	{"jack": true, "radio": true, "wipers": true, "antenna": true, "lighter": true, "matting": true, "toolBox": true, "wheelCaps": true, "spareWheel": true}	DHI	\N
cmr1mv8rh004gqowu1c0uj9y6	JC-2026-0063	2026-07-01 05:26:48.602	cmpxtigw8004gugy91q0wuv16	cmr1lw25o001uqowu3xg619e3	cmr1mu11k003uqowumuibpup5	cmr1mu13k003xqowugr569uo9			\N	2026-07-01 00:00:00	cmpin4rlj0008jvxbgm0fz65s	cmpin4rmr000njvxbv2hbzpjn	\N	aa9c4cb36094a876abdb859a2f729349	2026-07-01 05:34:26.533	2026-07-01 05:26:48.602	2026-07-01 05:34:26.535	{"jack": true, "radio": true, "wipers": true, "antenna": true, "lighter": true, "matting": true, "toolBox": true, "wheelCaps": true, "spareWheel": true}	DHI	2026-06-16 00:00:00
\.


--
-- Data for Name: JobCardAssignment; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."JobCardAssignment" (id, "jobCardId", "userId", "departmentId", "assignedAt", "releasedAt") FROM stdin;
\.


--
-- Data for Name: JobCardItem; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."JobCardItem" (id, "jobCardId", type, "itemId", name, description, unit, quantity, rate, discount, "vatPercent", amount, "position") FROM stdin;
cmqnwjs4f006gh4cvjnkh6qdl	cmqnuyip8005xh4cvraj97qy5	LABOUR	\N	FRONT BUMPER 			1.000	25.000	0.000	0.00	25.000	0
cmqnwjs4f006hh4cv746xex91	cmqnuyip8005xh4cvraj97qy5	LABOUR	\N	FRONT FENDER RH 			1.000	25.000	0.000	0.00	25.000	1
cmqnwjs4f006ih4cvhgp05cxy	cmqnuyip8005xh4cvraj97qy5	LABOUR	\N	FRONT REINFORCEMENT			1.000	5.000	0.000	0.00	5.000	2
cmqnwjs4f006jh4cvgslh73sf	cmqnuyip8005xh4cvraj97qy5	LABOUR	\N	FOG LIGHT 			1.000	5.000	0.000	0.00	5.000	3
cmqnwjs4f006kh4cvsg1q8n2c	cmqnuyip8005xh4cvraj97qy5	SPARE_PART	\N	FRONT BUMPER + BRACKET			1.000	140.000	0.000	0.00	140.000	4
cmqnwjs4g006lh4cvdl21nd7d	cmqnuyip8005xh4cvraj97qy5	SPARE_PART	\N	FRONT GRILL + MONOGRAM			1.000	90.000	0.000	0.00	90.000	5
cmqnwjs4g006mh4cvvylbnsmq	cmqnuyip8005xh4cvraj97qy5	SPARE_PART	\N	FRONT REINFORCEMNT 			1.000	60.000	0.000	0.00	60.000	6
cmqnwjs4g006nh4cveyorf177	cmqnuyip8005xh4cvraj97qy5	SPARE_PART	\N	FOG LIGHT + COVER 			1.000	50.000	0.000	0.00	50.000	7
cmpz2670n0005j78evlnkbf5n	cmpz2670n0004j78e7kslcbak	LABOUR	\N	RGERGERG	\N	\N	1.000	25.000	0.000	0.00	25.000	0
cmpz2670n0006j78e313mklnn	cmpz2670n0004j78e7kslcbak	SPARE_PART	\N	ERGERGWG	\N	\N	1.000	50.000	0.000	0.00	50.000	1
cmr0t2z4i0017qowu9dlw67vd	cmr0rpgsv003hsqsq5hbn1bkt	LABOUR	\N	FRONT BUMPER 			1.000	30.000	0.000	0.00	30.000	0
cmqw2ect4004k2wwosiuu77bg	cmqw2dhlm00482wwo7q1uqeum	LABOUR	\N	FRONT BUMPER 			1.000	30.000	0.000	0.00	30.000	0
cmq1yk1l8002gj78eq1pk7ctm	cmq1ygc5t0027j78e4j2k1ubw	LABOUR	\N	REAR BUMPER 			1.000	25.000	0.000	0.00	25.000	0
cmq1yk1l8002hj78ea551gpkd	cmq1ygc5t0027j78e4j2k1ubw	LABOUR	\N	REAR FEDNER LH 			1.000	45.000	0.000	0.00	45.000	1
cmq1yk1l8002ij78ez8qz2vgr	cmq1ygc5t0027j78e4j2k1ubw	LABOUR	\N	BACK PANEL			1.000	20.000	0.000	0.00	20.000	2
cmq1yk1l8002jj78ey1eti9s0	cmq1ygc5t0027j78e4j2k1ubw	LABOUR	\N	REAR REINFORCEMENT 			1.000	5.000	0.000	0.00	5.000	3
cmq1yk1l8002kj78e5h9o5vvq	cmq1ygc5t0027j78e4j2k1ubw	SPARE_PART	\N	REAR BUMPER + BRACKETS			1.000	250.000	0.000	0.00	250.000	4
cmq1yk1l8002lj78ep0wn1ghu	cmq1ygc5t0027j78e4j2k1ubw	SPARE_PART	\N	REAR REINFORCEEMNT 			1.000	85.000	0.000	0.00	85.000	5
cmq1yk1l8002mj78e4cqmmeuu	cmq1ygc5t0027j78e4j2k1ubw	SPARE_PART	\N	TAIL LIGHT 			1.000	150.000	0.000	0.00	150.000	6
cmq22edfn005ej78e0cicf8qb	cmq22edfm005dj78ec3040vzm	LABOUR	\N	Full body polish	\N	\N	1.000	108.000	0.000	5.00	108.000	0
cmq22edfn005fj78el0e9vyf0	cmq22edfm005dj78ec3040vzm	LABOUR	\N	Battery replacement	\N	\N	1.000	114.000	0.000	5.00	114.000	1
cmq22edfn005gj78e459vl668	cmq22edfm005dj78ec3040vzm	LABOUR	\N	Windshield replacement	\N	\N	1.000	105.000	0.000	5.00	105.000	2
cmq22edfn005hj78e76r1tgv6	cmq22edfm005dj78ec3040vzm	SPARE_PART	\N	Air Filter	\N	\N	1.000	67.000	0.000	5.00	67.000	3
cmq22edfn005ij78ebd50jacq	cmq22edfm005dj78ec3040vzm	SPARE_PART	\N	Tail Light	\N	\N	2.000	28.000	0.000	5.00	56.000	4
cmq2gsbu30081j78egcq8j2jx	cmq2gsbu30080j78eabogfl24	LABOUR	\N	FRONT BUMPER 	\N	\N	1.000	25.000	0.000	0.00	25.000	0
cmq2gsbu30082j78e6w4ohfys	cmq2gsbu30080j78eabogfl24	LABOUR	\N	FRONT REINFORCEMENT 	\N	\N	1.000	5.000	0.000	0.00	5.000	1
cmq2gsbu30083j78evwf904qk	cmq2gsbu30080j78eabogfl24	SPARE_PART	\N	FRONT BUMPER + BRACKETS 	\N	\N	1.000	250.000	0.000	0.00	250.000	2
cmq2gsbu30084j78exve8bc8t	cmq2gsbu30080j78eabogfl24	SPARE_PART	\N	FRONT GRILL + CHROME MOULDING 	\N	\N	1.000	100.000	0.000	0.00	100.000	3
cmq2gsbu30085j78e2a7hnxw5	cmq2gsbu30080j78eabogfl24	SPARE_PART	\N	FRONT DIFFUSER CHROME 2X	\N	\N	1.000	100.000	0.000	0.00	100.000	4
cmqw2ect4004l2wwop99432ff	cmqw2dhlm00482wwo7q1uqeum	LABOUR	\N	FRONT FENDER RH 			1.000	30.000	0.000	0.00	30.000	1
cmqw2ect4004m2wwos2cx8uln	cmqw2dhlm00482wwo7q1uqeum	LABOUR	\N	DOOR MIRROR RH			1.000	5.000	0.000	0.00	5.000	2
cmqw2ect4004n2wwovccqk5k9	cmqw2dhlm00482wwo7q1uqeum	LABOUR	\N	DOOR FRT RH 			1.000	35.000	0.000	0.00	35.000	3
cmqw2ect4004o2wwoo3zppjxx	cmqw2dhlm00482wwo7q1uqeum	SPARE_PART	\N	FRONT FENDER RH 			1.000	90.000	0.000	0.00	90.000	4
cmqw2ect4004p2wwo1c4v35lb	cmqw2dhlm00482wwo7q1uqeum	SPARE_PART	\N	DOOR MIRROR RH 			1.000	150.000	0.000	0.00	150.000	5
cmqw2ect4004q2wwol16iqkzm	cmqw2dhlm00482wwo7q1uqeum	SPARE_PART	\N	FRT DOOR GLASS RH 			1.000	100.000	0.000	0.00	100.000	6
cmqpa0k8d002bvz4h4zqn6mya	cmqp9lptz001yvz4hkowvjg05	LABOUR	\N	FRONT WIND SCREEN FITTING 			1.000	30.000	0.000	0.00	30.000	0
cmqpa0k8d002cvz4h3h30ixp3	cmqp9lptz001yvz4hkowvjg05	SPARE_PART	\N	FRONT WIND SCREEN 			1.000	700.000	0.000	0.00	700.000	1
cmqw2ect4004r2wwohjf4zczv	cmqw2dhlm00482wwo7q1uqeum	SPARE_PART	\N	FRT DOOR CHROME MOULDING 			1.000	100.000	0.000	0.00	100.000	7
cmqw2ect4004s2wworw1amh2w	cmqw2dhlm00482wwo7q1uqeum	SPARE_PART	\N	FRT FENDER MOULDING RH 			1.000	80.000	0.000	0.00	80.000	8
cmq5dea3200bjj78eql81mfq9	cmq5d88ji00awj78ek22fpbpe	LABOUR	\N	MECHANIC WORK			1.000	35.000	0.000	0.00	35.000	0
cmq5dea3200bkj78ektux6ba1	cmq5d88ji00awj78ek22fpbpe	SPARE_PART	\N	PARTS 	\N	\N	1.000	58.000	0.000	5.00	58.000	1
cmqt4czft00012wwoxcvxjvzn	cmqs8ffqs000t64jzloqw8muj	LABOUR	\N	FRONT BUMPER 			1.000	25.000	0.000	0.00	25.000	0
cmqt4czft00022wwo4meku7v2	cmqs8ffqs000t64jzloqw8muj	LABOUR	\N	FRONT FENDER RH 			1.000	25.000	0.000	0.00	25.000	1
cmqt4czft00032wwopqzfy7qf	cmqs8ffqs000t64jzloqw8muj	LABOUR	\N	REAR FENDER RH 			1.000	45.000	0.000	0.00	45.000	2
cmqt4czft00042wwo15xgzoj5	cmqs8ffqs000t64jzloqw8muj	LABOUR	\N	PILLAR CENTER RH 			1.000	20.000	0.000	0.00	20.000	3
cmqt4czft00052wwow96iqu8k	cmqs8ffqs000t64jzloqw8muj	LABOUR	\N	BONNET 			1.000	30.000	0.000	0.00	30.000	4
cmqt4czft00062wwod214a0tu	cmqs8ffqs000t64jzloqw8muj	LABOUR	\N	DOOR RH FRT 			1.000	30.000	0.000	0.00	30.000	5
cmqt4czfu00072wwoyxlz6768	cmqs8ffqs000t64jzloqw8muj	LABOUR	\N	DOOR RH RR			1.000	30.000	0.000	0.00	30.000	6
cmqt4czfu00082wwombay5h0a	cmqs8ffqs000t64jzloqw8muj	LABOUR	\N	DOOR MIRROR RH 			1.000	5.000	0.000	0.00	5.000	7
cmqt4czfu00092wwooprfhioz	cmqs8ffqs000t64jzloqw8muj	LABOUR	\N	HEADLIGHT 			1.000	5.000	0.000	0.00	5.000	8
cmqt4czfu000a2wwoab7adr2r	cmqs8ffqs000t64jzloqw8muj	LABOUR	\N	MECHANIC WORK			1.000	25.000	0.000	0.00	25.000	9
cmqt4czfu000b2wwodqz8is35	cmqs8ffqs000t64jzloqw8muj	SPARE_PART	\N	FRONT BUMPER + BRACKETS			1.000	140.000	0.000	0.00	140.000	10
cmqmgq1io0034h4cvvrh52yak	cmqmgousw002fh4cvsiri09um	LABOUR	\N	FRONT BUMPER 			1.000	30.000	0.000	0.00	30.000	0
cmqmgq1io0035h4cvrk07lb6z	cmqmgousw002fh4cvsiri09um	LABOUR	\N	FRONT FENDER RH			1.000	30.000	0.000	0.00	30.000	1
cmqmgq1io0036h4cv4q2qp3ta	cmqmgousw002fh4cvsiri09um	LABOUR	\N	FRONT REINFORCEMENT 			1.000	5.000	0.000	0.00	5.000	2
cmqgogfnb006v8wpzzvfbekk3	cmqf9kswj003vs324wmv7tqsr	LABOUR	\N	FRONT BUMPER 			1.000	30.000	0.000	0.00	30.000	0
cmqgogfnb006w8wpzolfme07s	cmqf9kswj003vs324wmv7tqsr	LABOUR	\N	FRONT REINFORCEMENT 			1.000	5.000	0.000	0.00	5.000	1
cmqgogfnb006x8wpzj9fbavsg	cmqf9kswj003vs324wmv7tqsr	SPARE_PART	\N	FRONT BUMPER + BRACKETS			1.000	250.000	0.000	0.00	250.000	2
cmqgogfnb006y8wpzhg6mco2f	cmqf9kswj003vs324wmv7tqsr	SPARE_PART	\N	FRONT FENDER RH LINER COVER 			1.000	80.000	0.000	0.00	80.000	3
cmqgogfnb006z8wpz4c8gy5ao	cmqf9kswj003vs324wmv7tqsr	SPARE_PART	\N	GRIL + MONOGRAM FRT 			1.000	150.000	0.000	0.00	150.000	4
cmqgogfnb00708wpz8pe0z03g	cmqf9kswj003vs324wmv7tqsr	SPARE_PART	\N	FOG LIGHT +  MOULDING 			1.000	40.000	0.000	0.00	40.000	5
cmqgogfnb00718wpzf90qo1hx	cmqf9kswj003vs324wmv7tqsr	SPARE_PART	\N	NUMBER PLATE + HOLDER 			1.000	10.000	0.000	0.00	10.000	6
cmqgogfnb00728wpzf4l7uatm	cmqf9kswj003vs324wmv7tqsr	SPARE_PART	\N	FRONT REINFORCEMENT 			1.000	40.000	0.000	0.00	40.000	7
cmqgogfnb00738wpzjsr2vzzr	cmqf9kswj003vs324wmv7tqsr	SPARE_PART	\N	FRT LOWER GRILL 			1.000	100.000	0.000	0.00	100.000	8
cmqgogfnb00748wpzznrgyzj0	cmqf9kswj003vs324wmv7tqsr	SPARE_PART	\N	FRONT BUMPER DIFFUSER 			1.000	200.000	0.000	0.00	200.000	9
cmqmgq1io0037h4cvi9d2gpek	cmqmgousw002fh4cvsiri09um	LABOUR	\N	HEADLIGHT 			1.000	5.000	0.000	0.00	5.000	3
cmqmgq1io0038h4cv0b1u2y1l	cmqmgousw002fh4cvsiri09um	SPARE_PART	\N	FRONT BUMPER + BRACKETS			1.000	180.000	0.000	0.00	180.000	4
cmqmgq1io0039h4cv776c31jx	cmqmgousw002fh4cvsiri09um	SPARE_PART	\N	FRONT GRILL + MONOGRAM			1.000	200.000	0.000	0.00	200.000	5
cmqmgq1io003ah4cvb0eh2nl9	cmqmgousw002fh4cvsiri09um	SPARE_PART	\N	WHEEL RIM + TIRE 			1.000	250.000	0.000	0.00	250.000	6
cmqmgq1io003bh4cvk20rzv9t	cmqmgousw002fh4cvsiri09um	SPARE_PART	\N	FRONT DIFFUSER + MOULDING 			1.000	120.000	0.000	0.00	120.000	7
cmqmgq1io003ch4cvy4doe21g	cmqmgousw002fh4cvsiri09um	SPARE_PART	\N	FRONT REINFORCEMENT 			1.000	70.000	0.000	0.00	70.000	8
cmqmgq1ip003dh4cvldfvf8nb	cmqmgousw002fh4cvsiri09um	SPARE_PART	\N	HEADLIGHT 			1.000	300.000	0.000	0.00	300.000	9
cmqmgq1ip003eh4cvpg1v58uf	cmqmgousw002fh4cvsiri09um	SPARE_PART	\N	FRONT FENDER MOUDLING RH			1.000	50.000	0.000	0.00	50.000	10
cmqw2ect4004t2wwoyrmbjzqy	cmqw2dhlm00482wwo7q1uqeum	LABOUR	\N	FRT PILLAR 			1.000	20.000	0.000	0.00	20.000	9
cmqrn8zuq007qvz4htb5tnqvk	cmqrn7i9i007jvz4hqzd7t378	LABOUR	\N	FRONT WIND SCREEN FITTING 			1.000	30.000	0.000	0.00	30.000	0
cmqrn8zuq007rvz4hv1ff7cqe	cmqrn7i9i007jvz4hqzd7t378	SPARE_PART	\N	FRONT WIND SCREEN 			1.000	750.000	0.000	0.00	750.000	1
cmqgsuvvi008r8wpzoxlr2vqz	cmqgqc15v008n8wpzrcp4e804	LABOUR	\N	FRONT WIND SCREEN FITTING			1.000	30.000	0.000	0.00	30.000	0
cmqgsuvvi008s8wpz1y6izmoz	cmqgqc15v008n8wpzrcp4e804	SPARE_PART	\N	FRONT WIND SCREEN 			1.000	600.000	0.000	0.00	600.000	1
cmqhoqk2g00c78wpzli7w6hph	cmqhoph6a00bx8wpze5028bew	LABOUR	\N	FRONT BUMPER 			1.000	30.000	0.000	0.00	30.000	0
cmqhoqk2g00c88wpzr09kmw27	cmqhoph6a00bx8wpze5028bew	LABOUR	\N	FRONT FENDER RH			1.000	30.000	0.000	0.00	30.000	1
cmqhoqk2g00c98wpzy7noeslv	cmqhoph6a00bx8wpze5028bew	LABOUR	\N	HEADLIGHT RH			1.000	5.000	0.000	0.00	5.000	2
cmqhoqk2g00ca8wpzkibwhc2z	cmqhoph6a00bx8wpze5028bew	SPARE_PART	\N	FRONT BUMPER + BRACKETS			1.000	600.000	0.000	0.00	600.000	3
cmqhoqk2g00cb8wpz00ei1d8z	cmqhoph6a00bx8wpze5028bew	SPARE_PART	\N	WHEEL RIM FRT RH			1.000	350.000	0.000	0.00	350.000	4
cmqhoqk2g00cc8wpzvwhmwlw0	cmqhoph6a00bx8wpze5028bew	SPARE_PART	\N	FRONT BUMPER GARNISH & BRACKETS RH			1.000	120.000	0.000	0.00	120.000	5
cmqhoqk2g00cd8wpzzej4gfmt	cmqhoph6a00bx8wpze5028bew	SPARE_PART	\N	FRT RH FENDER LINER COVER + MOULDING 			1.000	90.000	0.000	0.00	90.000	6
cmqhoqk2g00ce8wpzmhfnpize	cmqhoph6a00bx8wpze5028bew	SPARE_PART	\N	HEADLIGHT RH			1.000	350.000	0.000	0.00	350.000	7
cmr0t2z4i0018qowucb48kd05	cmr0rpgsv003hsqsq5hbn1bkt	LABOUR	\N	RADIATOR PANEL			1.000	20.000	0.000	0.00	20.000	1
cmr0t2z4i0019qowuuyilb7ed	cmr0rpgsv003hsqsq5hbn1bkt	LABOUR	\N	BONNET 			1.000	30.000	0.000	0.00	30.000	2
cmr0t2z4i001aqowu481ha4e2	cmr0rpgsv003hsqsq5hbn1bkt	LABOUR	\N	FRONT REINFORCEMNT 			1.000	5.000	0.000	0.00	5.000	3
cmqm3pwh90015h4cvulcjedl2	cmqm3o704000wh4cvh881h53q	LABOUR	\N	REAR BUMPER 			1.000	35.000	0.000	0.00	35.000	0
cmqm3pwh90016h4cv8e36vbxg	cmqm3o704000wh4cvh881h53q	LABOUR	\N	REAR FENDER RH			1.000	55.000	0.000	0.00	55.000	1
cmqm3pwh90017h4cvxeix0ari	cmqm3o704000wh4cvh881h53q	LABOUR	\N	TRUNK LID 			1.000	30.000	0.000	0.00	30.000	2
cmqm3pwh90018h4cvf0d612pl	cmqm3o704000wh4cvh881h53q	LABOUR	\N	EXHAUST SYSTEM			1.000	10.000	0.000	0.00	10.000	3
cmqm3pwh90019h4cvqjc8xy85	cmqm3o704000wh4cvh881h53q	SPARE_PART	\N	REAR BUMPER + BRACKETS			1.000	550.000	0.000	0.00	550.000	4
cmqm3pwh9001ah4cvxy9brx3y	cmqm3o704000wh4cvh881h53q	SPARE_PART	\N	REAR FENDER RH MOULDING 			1.000	90.000	0.000	0.00	90.000	5
cmqm3pwh9001bh4cv075ywzcc	cmqm3o704000wh4cvh881h53q	SPARE_PART	\N	EXHAUST MUSSLER 			1.000	350.000	0.000	0.00	350.000	6
cmqmf1v3r001lh4cv9k27reir	cmqgp7bi2007o8wpzbs3aqyvj	LABOUR	\N	FRONT BUMPER 			1.000	25.000	0.000	0.00	25.000	0
cmqmf1v3r001mh4cvbjtybcv5	cmqgp7bi2007o8wpzbs3aqyvj	LABOUR	\N	FRONT FENDER RH			1.000	25.000	0.000	0.00	25.000	1
cmqmf1v3r001nh4cvpaccesqm	cmqgp7bi2007o8wpzbs3aqyvj	LABOUR	\N	FRONT REINFORCEMENT 			1.000	5.000	0.000	0.00	5.000	2
cmqmf1v3s001oh4cv6zjwryfd	cmqgp7bi2007o8wpzbs3aqyvj	LABOUR	\N	FOG LIGHT 2			2.000	5.000	0.000	0.00	10.000	3
cmqmf1v3s001ph4cvis3g2lcl	cmqgp7bi2007o8wpzbs3aqyvj	SPARE_PART	\N	FRONT BUMPER + BRACKET			1.000	160.000	0.000	0.00	160.000	4
cmqmf1v3s001qh4cvznppetmu	cmqgp7bi2007o8wpzbs3aqyvj	SPARE_PART	\N	FRONT FENDER RH			1.000	80.000	0.000	0.00	80.000	5
cmqmf1v3s001rh4cvis95fjfd	cmqgp7bi2007o8wpzbs3aqyvj	SPARE_PART	\N	FRONT GRILL + CHROME			1.000	120.000	0.000	0.00	120.000	6
cmqmf1v3s001sh4cvtu9nra1r	cmqgp7bi2007o8wpzbs3aqyvj	SPARE_PART	\N	FRONT LOWER GRILL			1.000	60.000	0.000	0.00	60.000	7
cmqmf1v3s001th4cvdyyhw6iv	cmqgp7bi2007o8wpzbs3aqyvj	SPARE_PART	\N	INDICATOR L + R			2.000	40.000	0.000	0.00	80.000	8
cmqmf1v3s001uh4cvvgzho0cp	cmqgp7bi2007o8wpzbs3aqyvj	SPARE_PART	\N	FOG LIGHT L + R			2.000	60.000	0.000	0.00	120.000	9
cmqmf1v3s001vh4cv28i0t4li	cmqgp7bi2007o8wpzbs3aqyvj	SPARE_PART	\N	FOG COVER L + R			2.000	30.000	0.000	0.00	60.000	10
cmqmf1v3s001wh4cvup39bu09	cmqgp7bi2007o8wpzbs3aqyvj	SPARE_PART	\N	FRONT FENDER LINER COVER RH`			1.000	60.000	0.000	0.00	60.000	11
cmr0t2z4i001bqowuuu9m0vik	cmr0rpgsv003hsqsq5hbn1bkt	LABOUR	\N	HEADLIGHT 			2.000	5.000	0.000	0.00	10.000	4
cmr0t2z4i001cqowumuhj4zir	cmr0rpgsv003hsqsq5hbn1bkt	LABOUR	\N	A/C GAS			1.000	10.000	0.000	0.00	10.000	5
cmr0t2z4i001dqowuq86egz75	cmr0rpgsv003hsqsq5hbn1bkt	SPARE_PART	\N	FRONT BUMPER + BRACKETS			1.000	150.000	0.000	0.00	150.000	6
cmr0t2z4i001eqowuwdl4hof1	cmr0rpgsv003hsqsq5hbn1bkt	SPARE_PART	\N	RADIATOR PANEL			1.000	150.000	0.000	0.00	150.000	7
cmr0t2z4i001fqowug3wl07np	cmr0rpgsv003hsqsq5hbn1bkt	SPARE_PART	\N	FRONT GRILL + MONOGRAM			1.000	120.000	0.000	0.00	120.000	8
cmr0t2z4i001gqowuzp5ogwpj	cmr0rpgsv003hsqsq5hbn1bkt	SPARE_PART	\N	BONNET + LOCK 			1.000	160.000	0.000	0.00	160.000	9
cmr0t2z4i001hqowuvue9og5f	cmr0rpgsv003hsqsq5hbn1bkt	SPARE_PART	\N	BONNET HINJUS 2			1.000	50.000	0.000	0.00	50.000	10
cmr0t2z4i001iqowuev53fpce	cmr0rpgsv003hsqsq5hbn1bkt	SPARE_PART	\N	RADIATOR FAN COVER 			1.000	80.000	0.000	0.00	80.000	11
cmr0t2z4i001jqowuq31h8gpu	cmr0rpgsv003hsqsq5hbn1bkt	SPARE_PART	\N	FRONT REINFORCEMENT 			1.000	80.000	0.000	0.00	80.000	12
cmr0t2z4i001kqowu46y2o266	cmr0rpgsv003hsqsq5hbn1bkt	SPARE_PART	\N	HEADLIGHT 			2.000	180.000	0.000	0.00	360.000	13
cmr0t2z4i001lqowuohmf0z0c	cmr0rpgsv003hsqsq5hbn1bkt	SPARE_PART	\N	CHASSIS HOLSER 			1.000	90.000	0.000	0.00	90.000	14
cmqqrmrh60036vz4hwf2fdpet	cmqqrkha5002uvz4h1q97muf9	LABOUR	\N	REAR BUMPER 			1.000	25.000	0.000	0.00	25.000	0
cmqqrmrh60037vz4hkacssrje	cmqqrkha5002uvz4h1q97muf9	LABOUR	\N	REAR REINFORCEMENT 			1.000	5.000	0.000	0.00	5.000	1
cmqqrmrh60038vz4hanm3w2m8	cmqqrkha5002uvz4h1q97muf9	LABOUR	\N	PROGRAMMING 			1.000	90.000	0.000	0.00	90.000	2
cmqqrmrh60039vz4hl3n70q7b	cmqqrkha5002uvz4h1q97muf9	SPARE_PART	\N	REAR BUMPER + BRACKETS			1.000	180.000	0.000	0.00	180.000	3
cmqqrmrh6003avz4hrw6r5y23	cmqqrkha5002uvz4h1q97muf9	SPARE_PART	\N	REAR BUMPER SENSOR			1.000	45.000	0.000	0.00	45.000	4
cmqqrmrh6003bvz4hzacrm9l7	cmqqrkha5002uvz4h1q97muf9	SPARE_PART	\N	REAR BUMPER DIFFUSER 			1.000	100.000	0.000	0.00	100.000	5
cmqqrmrh6003cvz4h3uo9sj18	cmqqrkha5002uvz4h1q97muf9	SPARE_PART	\N	REAR TRUNK LIGHT RH 			1.000	130.000	0.000	0.00	130.000	6
cmqqrmrh6003dvz4hellmk55c	cmqqrkha5002uvz4h1q97muf9	SPARE_PART	\N	REAR REINFORCEMENT 			1.000	60.000	0.000	0.00	60.000	7
cmqqrmrh6003evz4haaam6pha	cmqqrkha5002uvz4h1q97muf9	SPARE_PART	\N	SENSOR HARNESS 			1.000	80.000	0.000	0.00	80.000	8
cmqqrmrh6003fvz4hxr5xmage	cmqqrkha5002uvz4h1q97muf9	SPARE_PART	\N	REAR BLIND SPOT L + R 			2.000	90.000	0.000	0.00	180.000	9
cmr0t2z4i001mqowup7849hpq	cmr0rpgsv003hsqsq5hbn1bkt	SPARE_PART	\N	RADIATOR 			1.000	130.000	0.000	0.00	130.000	15
cmr0t2z4i001nqowuobq06oyl	cmr0rpgsv003hsqsq5hbn1bkt	SPARE_PART	\N	COOLANT TANK			1.000	90.000	0.000	0.00	90.000	16
cmr0t2z4i001oqowuvyotpcs3	cmr0rpgsv003hsqsq5hbn1bkt	SPARE_PART	\N	AIR FILTER ASSY 			1.000	120.000	0.000	0.00	120.000	17
cmr0t2z4i001pqowuj0trxooq	cmr0rpgsv003hsqsq5hbn1bkt	SPARE_PART	\N	A/C CONDENSOR +RELATED			1.000	130.000	0.000	0.00	130.000	18
cmr0t2z4i001qqowuhvsjhb5w	cmr0rpgsv003hsqsq5hbn1bkt	SPARE_PART	\N	A/C PIPES 			1.000	80.000	0.000	0.00	80.000	19
cmr1otkxv006jqowu2q7fwaxg	cmqj2je1400hz8wpzhl8v6a2b	LABOUR	\N				1.000	150.000	0.000	0.00	150.000	0
cmr1otkxv006kqowuxpcenltd	cmqj2je1400hz8wpzhl8v6a2b	SPARE_PART	\N				1.000	1500.000	0.000	0.00	1500.000	1
cmqt4czfu000c2wwof9lzni4g	cmqs8ffqs000t64jzloqw8muj	SPARE_PART	\N	FRONT FENDER RH + LINER 			1.000	70.000	0.000	0.00	70.000	11
cmqt4czfu000d2wwoshabv77h	cmqs8ffqs000t64jzloqw8muj	SPARE_PART	\N	DOOR MIRROR RH 			1.000	100.000	0.000	0.00	100.000	12
cmqt4czfu000e2wwo7q6qt13y	cmqs8ffqs000t64jzloqw8muj	SPARE_PART	\N	DOOR FRT RH			1.000	150.000	0.000	0.00	150.000	13
cmqt4czfu000f2wwo4jyrlvkr	cmqs8ffqs000t64jzloqw8muj	SPARE_PART	\N	HEADLIGHT 			1.000	140.000	0.000	0.00	140.000	14
cmqt4czfu000g2wwoeh4ygzg5	cmqs8ffqs000t64jzloqw8muj	SPARE_PART	\N	SIDE LIGHT RH 			1.000	30.000	0.000	0.00	30.000	15
cmqt4czfu000h2wwolwllqncl	cmqs8ffqs000t64jzloqw8muj	SPARE_PART	\N	KNUCKLE + HUB + BRGS FRT RH			1.000	70.000	0.000	0.00	70.000	16
cmqt4czfu000i2wwouiovvtgg	cmqs8ffqs000t64jzloqw8muj	SPARE_PART	\N	SHOCK ABSORBER FRT RH			1.000	80.000	0.000	0.00	80.000	17
cmqt4czfu000j2wwocazx14dk	cmqs8ffqs000t64jzloqw8muj	SPARE_PART	\N	SHOCK ABSORBER FRT LH 			1.000	80.000	0.000	0.00	80.000	18
cmqt4czfu000k2wwoucwsjetb	cmqs8ffqs000t64jzloqw8muj	SPARE_PART	\N	TIE ROD ARM + BALL JOINT FRT RH 			1.000	70.000	0.000	0.00	70.000	19
cmqt4czfu000l2wwoq184roie	cmqs8ffqs000t64jzloqw8muj	SPARE_PART	\N	LOWER ARM FRT RH 			1.000	70.000	0.000	0.00	70.000	20
cmqt4czfu000m2wwomxx6b64f	cmqs8ffqs000t64jzloqw8muj	SPARE_PART	\N	FRONT AXLE FRT RH 			1.000	100.000	0.000	0.00	100.000	21
cmr0on3p30003aru8m54ch9qw	cmqt9uciw00272wwo8w2u6yom	LABOUR	\N	FRONT BUMPER 			1.000	25.000	0.000	0.00	25.000	0
cmr0on3p40004aru85lxozx8k	cmqt9uciw00272wwo8w2u6yom	LABOUR	\N	FRONT FENDER RH 			1.000	25.000	0.000	0.00	25.000	1
cmr0on3p40005aru8v1ay4xue	cmqt9uciw00272wwo8w2u6yom	LABOUR	\N	RADIATOR PANEL			1.000	20.000	0.000	0.00	20.000	2
cmr0on3p40006aru8m624h3oa	cmqt9uciw00272wwo8w2u6yom	LABOUR	\N	BONNET 			1.000	30.000	0.000	0.00	30.000	3
cmr0on3p40007aru8rgtmbtgq	cmqt9uciw00272wwo8w2u6yom	LABOUR	\N	FRONT WIND SCREEN FITTING			1.000	30.000	0.000	0.00	30.000	4
cmr0on3p40008aru8yttkbths	cmqt9uciw00272wwo8w2u6yom	LABOUR	\N	FRONT REINFORCEMENT 			1.000	5.000	0.000	0.00	5.000	5
cmr0on3p40009aru8ha0t3rvl	cmqt9uciw00272wwo8w2u6yom	LABOUR	\N	HEADLIGHT 			2.000	5.000	0.000	0.00	10.000	6
cmr0on3p4000aaru8yvvznrrt	cmqt9uciw00272wwo8w2u6yom	LABOUR	\N	A/C GAS			1.000	10.000	0.000	0.00	10.000	7
cmr0on3p4000baru8tvcyjqti	cmqt9uciw00272wwo8w2u6yom	LABOUR	\N	MECHANIC WORK			1.000	30.000	0.000	0.00	30.000	8
cmr0on3p4000caru8vy5hv86i	cmqt9uciw00272wwo8w2u6yom	SPARE_PART	\N	FRONT BUMPER + BRACKET			1.000	100.000	0.000	0.00	100.000	9
cmr0on3p4000daru8vxa5zr5t	cmqt9uciw00272wwo8w2u6yom	SPARE_PART	\N	FRONT FENDER RH + LINER 			1.000	40.000	0.000	0.00	40.000	10
cmr0on3p4000earu8tti5yjrn	cmqt9uciw00272wwo8w2u6yom	SPARE_PART	\N	RADIATOR SUPPORT			1.000	80.000	0.000	0.00	80.000	11
cmr0on3p4000faru8kaxqwz4s	cmqt9uciw00272wwo8w2u6yom	SPARE_PART	\N	FRONT GRILL + MONOGRAM 			1.000	60.000	0.000	0.00	60.000	12
cmr0on3p4000garu888fq9q1g	cmqt9uciw00272wwo8w2u6yom	SPARE_PART	\N	BONNET + HIJUS 2			1.000	70.000	0.000	0.00	70.000	13
cmr0on3p4000haru8ekbn284f	cmqt9uciw00272wwo8w2u6yom	SPARE_PART	\N	FRONT WIND SCREEN 			1.000	250.000	0.000	0.00	250.000	14
cmr0on3p4000iaru8ajxc8hbq	cmqt9uciw00272wwo8w2u6yom	SPARE_PART	\N	WIPER TANK 			1.000	40.000	0.000	0.00	40.000	15
cmr0on3p4000jaru86r43ipa1	cmqt9uciw00272wwo8w2u6yom	SPARE_PART	\N	FRONT REINFORCEMENT 			1.000	40.000	0.000	0.00	40.000	16
cmr0on3p4000karu8mezk6jq1	cmqt9uciw00272wwo8w2u6yom	SPARE_PART	\N	HEADLIGHT 2			2.000	80.000	0.000	0.00	160.000	17
cmr0on3p4000laru8c4vj7oem	cmqt9uciw00272wwo8w2u6yom	SPARE_PART	\N	FRONT LINER LH			1.000	30.000	0.000	0.00	30.000	18
cmr0on3p4000maru8xnl4e31q	cmqt9uciw00272wwo8w2u6yom	SPARE_PART	\N	WIPER BLADE			1.000	10.000	0.000	0.00	10.000	19
cmr0on3p4000naru8ylvv3zby	cmqt9uciw00272wwo8w2u6yom	SPARE_PART	\N	ENGINE MOUNTING 			1.000	90.000	0.000	0.00	90.000	20
cmr0on3p4000oaru81rw51ww9	cmqt9uciw00272wwo8w2u6yom	SPARE_PART	\N	RADIATOR 			1.000	40.000	0.000	0.00	40.000	21
cmr0on3p4000paru809nghgez	cmqt9uciw00272wwo8w2u6yom	SPARE_PART	\N	RADIATOR FAN MOTOR			1.000	60.000	0.000	0.00	60.000	22
cmr0on3p5000qaru8nopcfmob	cmqt9uciw00272wwo8w2u6yom	SPARE_PART	\N	NUMBER PLATE 			1.000	5.000	0.000	0.00	5.000	23
cmr0on3p5000raru8afkm4wc4	cmqt9uciw00272wwo8w2u6yom	SPARE_PART	\N	A/C CONDENSOR 			1.000	80.000	0.000	0.00	80.000	24
cmr0on3p5000saru85phjgxkm	cmqt9uciw00272wwo8w2u6yom	SPARE_PART	\N	A/C COMPRESSOR 			1.000	120.000	0.000	0.00	120.000	25
cmr0on3p5000taru8xgw9xflg	cmqt9uciw00272wwo8w2u6yom	SPARE_PART	\N	A/C EVAPORATOR 			1.000	80.000	0.000	0.00	80.000	26
cmr1n2taw005fqowusfxfmmek	cmr1mv8rh004gqowu1c0uj9y6	LABOUR	\N	FRONT BUMPER 			1.000	25.000	0.000	0.00	25.000	0
cmr1n2taw005gqowuf4vi9m8u	cmr1mv8rh004gqowu1c0uj9y6	LABOUR	\N	FRONT FENDER RH			1.000	25.000	0.000	0.00	25.000	1
cmr1n2taw005hqowut74e4g1q	cmr1mv8rh004gqowu1c0uj9y6	LABOUR	\N	RADIATOR PANEL			1.000	20.000	0.000	0.00	20.000	2
cmr1n2taw005iqowuoti4y1mc	cmr1mv8rh004gqowu1c0uj9y6	LABOUR	\N	BONNET			1.000	30.000	0.000	0.00	30.000	3
cmr1n2taw005jqowuzjk0ray7	cmr1mv8rh004gqowu1c0uj9y6	LABOUR	\N	FRONT REINFORCEMENT			1.000	5.000	0.000	0.00	5.000	4
cmr1n2taw005kqowucig9quyz	cmr1mv8rh004gqowu1c0uj9y6	LABOUR	\N	A/C GAS 			1.000	10.000	0.000	0.00	10.000	5
cmr1n2taw005lqowuw4n3meua	cmr1mv8rh004gqowu1c0uj9y6	SPARE_PART	\N	FRONT BUMPER + BRACKETS			1.000	140.000	0.000	0.00	140.000	6
cmr1n2taw005mqowuhc0fr506	cmr1mv8rh004gqowu1c0uj9y6	SPARE_PART	\N	FRONT GRILL + MONOGRAM 			1.000	120.000	0.000	0.00	120.000	7
cmr1n2taw005nqowuthn6j35q	cmr1mv8rh004gqowu1c0uj9y6	SPARE_PART	\N	BONNET + LOCK 			1.000	150.000	0.000	0.00	150.000	8
cmr1n2taw005oqowunr6pdjfr	cmr1mv8rh004gqowu1c0uj9y6	SPARE_PART	\N	FRONT LOWER GRILL 			1.000	80.000	0.000	0.00	80.000	9
cmr1n2tax005pqowu19376eho	cmr1mv8rh004gqowu1c0uj9y6	SPARE_PART	\N	FRONT REINFORCEMENT 			1.000	130.000	0.000	0.00	130.000	10
cmr1n2tax005qqowukfjwsipn	cmr1mv8rh004gqowu1c0uj9y6	SPARE_PART	\N	ENGINE COVER RH+ LH			2.000	40.000	0.000	0.00	80.000	11
cmr1n2tax005rqowuma6u8otn	cmr1mv8rh004gqowu1c0uj9y6	SPARE_PART	\N	FRONT FENDER LINER COVER 			2.000	30.000	0.000	0.00	60.000	12
cmr1n2tax005sqowu9do8wwbg	cmr1mv8rh004gqowu1c0uj9y6	SPARE_PART	\N	RADIATOR			1.000	130.000	0.000	0.00	130.000	13
cmr1n2tax005tqowuijrtf53w	cmr1mv8rh004gqowu1c0uj9y6	SPARE_PART	\N	BONNET HINJUS 			2.000	20.000	0.000	0.00	40.000	14
cmr1n2tax005uqowuh1cdd94v	cmr1mv8rh004gqowu1c0uj9y6	SPARE_PART	\N	A/C CONDENSOR 			1.000	130.000	0.000	0.00	130.000	15
\.


--
-- Data for Name: JobCardTask; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."JobCardTask" (id, "jobCardId", "position", name, done, "completedAt", "completedById", notes) FROM stdin;
\.


--
-- Data for Name: JobPriority; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."JobPriority" (id, name, color, "position", active) FROM stdin;
cmpin4rld0006jvxbvjq9dk7j	Normal	\N	0	t
cmpin4rlh0007jvxblahzil6x	Urgent	\N	1	t
cmpin4rlj0008jvxbgm0fz65s	Insurance	\N	2	t
cmpin4rlp0009jvxby6n2idd2	Warranty	\N	3	t
cmpin4rls000ajvxbnlf3tifh	Rework	\N	4	t
\.


--
-- Data for Name: JobStatus; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."JobStatus" (id, name, color, "isFinal", "position", active) FROM stdin;
cmpin4rlw000bjvxbk3c4jwrk	Vehicle received	#9ca3af	f	0	t
cmpin4rm1000cjvxbmspn0qpy	Inspection pending	#fbbf24	f	1	t
cmpin4rm3000djvxbmnmaenb9	Quotation prepared	#fb923c	f	2	t
cmpin4rm6000ejvxbagxvyw61	Waiting for approval	#f59e0b	f	3	t
cmpin4rm9000fjvxb1c3f0e95	Approved	#84cc16	f	4	t
cmpin4rme000gjvxbtn9rujhe	Work in progress	#3b82f6	f	5	t
cmpin4rmh000hjvxbok0pw3gl	Parts pending	#ef4444	f	6	t
cmpin4rmj000ijvxbcwmcc4a7	Denting	#6366f1	f	7	t
cmpin4rml000jjvxb9tt3kvbp	Painting	#a855f7	f	8	t
cmpin4rmm000kjvxbru8x6ukm	Mechanical work	#0ea5e9	f	9	t
cmpin4rmo000ljvxbofey26h2	Electrical work	#14b8a6	f	10	t
cmpin4rmp000mjvxb547r85qm	Quality check	#22d3ee	f	11	t
cmpin4rmr000njvxbv2hbzpjn	Ready for delivery	#22c55e	f	12	t
cmpin4rms000ojvxbwxu0o1k7	Delivered	#10b981	t	13	t
cmpin4rmw000pjvxb05mvstvk	Cancelled	#71717a	t	14	t
\.


--
-- Data for Name: LedgerEntry; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."LedgerEntry" (id, "voucherId", "accountId", "customerId", "invoiceId", debit, credit, date, narration) FROM stdin;
cmq1ylljc0035j78ep4if1g6b	cmq1ylljb0032j78ekoth3t1p	cmpin4rr2001ljvxbvdkntdrt	\N	cmq1ylli4002pj78egmulb9dr	0.000	580.000	2026-06-06 06:15:31.656	\N
cmq1ylljc0034j78erz57oyss	cmq1ylljb0032j78ekoth3t1p	cmpin4rqi001fjvxbqmpqur0g	cmpxtigw8004gugy91q0wuv16	cmq1ylli4002pj78egmulb9dr	580.000	0.000	2026-06-06 06:15:31.656	\N
cmq1ylljc0036j78etmr3nqa6	cmq1ylljb0032j78ekoth3t1p	cmpin4rqr001ijvxbi345ku1k	\N	cmq1ylli4002pj78egmulb9dr	0.000	0.000	2026-06-06 06:15:31.656	\N
cmq1ynhvn003cj78erhdnrfe4	cmq1ynhvn003aj78e085zqivq	cmpin4rr2001ljvxbvdkntdrt	\N	cmq1ylli4002pj78egmulb9dr	580.000	0.000	2026-06-06 06:17:00.227	Reversal of JV-2026-0037
cmq1ynhvn003dj78ea2liobom	cmq1ynhvn003aj78e085zqivq	cmpin4rqi001fjvxbqmpqur0g	cmpxtigw8004gugy91q0wuv16	cmq1ylli4002pj78egmulb9dr	0.000	580.000	2026-06-06 06:17:00.227	Reversal of JV-2026-0037
cmq1ynhvn003ej78e6pi6ers6	cmq1ynhvn003aj78e085zqivq	cmpin4rqr001ijvxbi345ku1k	\N	cmq1ylli4002pj78egmulb9dr	0.000	0.000	2026-06-06 06:17:00.227	Reversal of JV-2026-0037
cmq1ynhws003sj78efe5kf57r	cmq1ynhws003qj78el7gnidgp	cmpin4rqi001fjvxbqmpqur0g	cmpxtigw8004gugy91q0wuv16	cmq1ylli4002pj78egmulb9dr	609.000	0.000	2026-06-06 06:17:00.268	\N
cmq1ynhws003tj78e36noo5q2	cmq1ynhws003qj78el7gnidgp	cmpin4rr2001ljvxbvdkntdrt	\N	cmq1ylli4002pj78egmulb9dr	0.000	580.000	2026-06-06 06:17:00.268	\N
cmq1ynhws003uj78eetvttlr3	cmq1ynhws003qj78el7gnidgp	cmpin4rqr001ijvxbi345ku1k	\N	cmq1ylli4002pj78egmulb9dr	0.000	29.000	2026-06-06 06:17:00.268	\N
cmq1yoore003zj78e81pix1kt	cmq1yoore003xj78e3vdbyogc	cmpin4rqi001fjvxbqmpqur0g	cmpxtigw8004gugy91q0wuv16	cmq1ylli4002pj78egmulb9dr	0.000	609.000	2026-06-06 06:17:55.802	Reversal of JV-2026-0039
cmq1yoore0040j78eqv2ppw0j	cmq1yoore003xj78e3vdbyogc	cmpin4rr2001ljvxbvdkntdrt	\N	cmq1ylli4002pj78egmulb9dr	580.000	0.000	2026-06-06 06:17:55.802	Reversal of JV-2026-0039
cmq1yoore0041j78ed4tstkmt	cmq1yoore003xj78e3vdbyogc	cmpin4rqr001ijvxbi345ku1k	\N	cmq1ylli4002pj78egmulb9dr	29.000	0.000	2026-06-06 06:17:55.802	Reversal of JV-2026-0039
cmq1yoosb004aj78e18mcwfoq	cmq1yoosb0048j78enssswbfm	cmpin4rqi001fjvxbqmpqur0g	cmpxtigw8004gugy91q0wuv16	cmq1ylli4002pj78egmulb9dr	609.000	0.000	2026-06-06 06:17:55.836	\N
cmq1yoosb004bj78e6fphjnyj	cmq1yoosb0048j78enssswbfm	cmpin4rr2001ljvxbvdkntdrt	\N	cmq1ylli4002pj78egmulb9dr	0.000	580.000	2026-06-06 06:17:55.836	\N
cmq1yoosb004cj78ellc65srd	cmq1yoosb0048j78enssswbfm	cmpin4rqr001ijvxbi345ku1k	\N	cmq1ylli4002pj78egmulb9dr	0.000	29.000	2026-06-06 06:17:55.836	\N
cmq22g8yb005yj78eecw0l3h6	cmq22g8yb005wj78elsyqdrom	cmpin4rqi001fjvxbqmpqur0g	cmpxtigx6004kugy9dnngd5mr	cmq22g8xe005lj78ezzm7vc30	472.500	0.000	2026-06-06 08:03:20.531	\N
cmq22g8yb005zj78er0p2onxp	cmq22g8yb005wj78elsyqdrom	cmpin4rr2001ljvxbvdkntdrt	\N	cmq22g8xe005lj78ezzm7vc30	0.000	450.000	2026-06-06 08:03:20.531	\N
cmq22g8yb0060j78ex25q5rvb	cmq22g8yb005wj78elsyqdrom	cmpin4rqr001ijvxbi345ku1k	\N	cmq22g8xe005lj78ezzm7vc30	0.000	22.500	2026-06-06 08:03:20.531	\N
cmq22h30d0066j78evzuzq70z	cmq22h30d0064j78e87k8rjt9	cmpin4rqi001fjvxbqmpqur0g	cmpxtigx6004kugy9dnngd5mr	cmq22g8xe005lj78ezzm7vc30	0.000	472.500	2026-06-06 08:03:59.486	Reversal of JV-2026-0042
cmq22h30d0067j78ey660y7vf	cmq22h30d0064j78e87k8rjt9	cmpin4rr2001ljvxbvdkntdrt	\N	cmq22g8xe005lj78ezzm7vc30	450.000	0.000	2026-06-06 08:03:59.486	Reversal of JV-2026-0042
cmq22h30d0068j78effm10p6p	cmq22h30d0064j78e87k8rjt9	cmpin4rqr001ijvxbi345ku1k	\N	cmq22g8xe005lj78ezzm7vc30	22.500	0.000	2026-06-06 08:03:59.486	Reversal of JV-2026-0042
cmq22h315006hj78e323fvkbh	cmq22h315006fj78ekt0whg41	cmpin4rqi001fjvxbqmpqur0g	cmpxtigx6004kugy9dnngd5mr	cmq22g8xe005lj78ezzm7vc30	367.500	0.000	2026-06-06 08:03:59.513	\N
cmq22h315006ij78e5s9xfyv2	cmq22h315006fj78ekt0whg41	cmpin4rr2001ljvxbvdkntdrt	\N	cmq22g8xe005lj78ezzm7vc30	0.000	350.000	2026-06-06 08:03:59.513	\N
cmq22h315006jj78ed4joj2fo	cmq22h315006fj78ekt0whg41	cmpin4rqr001ijvxbi345ku1k	\N	cmq22g8xe005lj78ezzm7vc30	0.000	17.500	2026-06-06 08:03:59.513	\N
cmq2iz0fo008lj78e1la2pabt	cmq2iz0fo008jj78equwr4xrz	cmpin4rqi001fjvxbqmpqur0g	cmpxtigw8004gugy91q0wuv16	cmq2iz0ed0088j78ecwwflbfx	480.000	0.000	2026-06-06 15:45:49.812	\N
cmq2iz0fo008mj78ehm87vo70	cmq2iz0fo008jj78equwr4xrz	cmpin4rr2001ljvxbvdkntdrt	\N	cmq2iz0ed0088j78ecwwflbfx	0.000	480.000	2026-06-06 15:45:49.812	\N
cmq2iz0fo008nj78ekygtj05c	cmq2iz0fo008jj78equwr4xrz	cmpin4rqr001ijvxbi345ku1k	\N	cmq2iz0ed0088j78ecwwflbfx	0.000	0.000	2026-06-06 15:45:49.812	\N
cmqdx0m2h00bzj78ehp469mx4	cmqdx0m2h00bxj78eal3ztn1n	cmpin4rqi001fjvxbqmpqur0g	cmqdwy2lh00blj78ex9k2hmsy	cmqdx0m0z00bqj78e1p4w45fr	30.000	0.000	2026-06-14 15:04:27.065	\N
cmqdx0m2h00c0j78emvu54m3o	cmqdx0m2h00bxj78eal3ztn1n	cmpin4rr2001ljvxbvdkntdrt	\N	cmqdx0m0z00bqj78e1p4w45fr	0.000	30.000	2026-06-14 15:04:27.065	\N
cmqdx0m2h00c1j78eojmrel4s	cmqdx0m2h00bxj78eal3ztn1n	cmpin4rqr001ijvxbi345ku1k	\N	cmqdx0m0z00bqj78e1p4w45fr	0.000	0.000	2026-06-14 15:04:27.065	\N
cmqdx0t8j00cdj78e6j7stiex	cmqdx0t8j00cbj78e3timdezr	cmpin4rq1001djvxbjottpicc	\N	\N	30.000	0.000	2026-06-14 15:04:36.356	Receipt RV-2026-0034 (CASH)
cmqdx0t8j00cej78e3euihsrx	cmqdx0t8j00cbj78e3timdezr	cmpin4rqi001fjvxbqmpqur0g	cmqdwy2lh00blj78ex9k2hmsy	cmqdx0m0z00bqj78e1p4w45fr	0.000	30.000	2026-06-14 15:04:36.356	Receipt allocation
cmqf9tkkk0051s324aaqb2foe	cmqf9tkkk004zs3247su9f2pm	cmpin4rqi001fjvxbqmpqur0g	cmpxtigw8004gugy91q0wuv16	cmqf9tkjc004js324u19rma0x	720.000	0.000	2026-06-15 13:50:39.716	\N
cmqf9tkkk0052s324zfuq5a32	cmqf9tkkk004zs3247su9f2pm	cmpin4rr2001ljvxbvdkntdrt	\N	cmqf9tkjc004js324u19rma0x	0.000	720.000	2026-06-15 13:50:39.716	\N
cmqf9tkkk0053s324q5iwf51k	cmqf9tkkk004zs3247su9f2pm	cmpin4rqr001ijvxbi345ku1k	\N	cmqf9tkjc004js324u19rma0x	0.000	0.000	2026-06-15 13:50:39.716	\N
cmqf9w63b0059s324q5daclec	cmqf9w63b0057s324skenvupk	cmpin4rqi001fjvxbqmpqur0g	cmpxtigw8004gugy91q0wuv16	cmqf9tkjc004js324u19rma0x	0.000	720.000	2026-06-15 13:52:40.919	Reversal of JV-2026-0047
cmqf9w63b005as324e4g77p4b	cmqf9w63b0057s324skenvupk	cmpin4rr2001ljvxbvdkntdrt	\N	cmqf9tkjc004js324u19rma0x	720.000	0.000	2026-06-15 13:52:40.919	Reversal of JV-2026-0047
cmqf9w63b005bs324wiwq91ga	cmqf9w63b0057s324skenvupk	cmpin4rqr001ijvxbi345ku1k	\N	cmqf9tkjc004js324u19rma0x	0.000	0.000	2026-06-15 13:52:40.919	Reversal of JV-2026-0047
cmqf9w64m005ss324sgr97cbn	cmqf9w64m005qs32490fb5g98	cmpin4rqi001fjvxbqmpqur0g	cmpxtigw8004gugy91q0wuv16	cmqf9tkjc004js324u19rma0x	756.000	0.000	2026-06-15 13:52:40.967	\N
cmqf9w64m005ts324dtn79m61	cmqf9w64m005qs32490fb5g98	cmpin4rr2001ljvxbvdkntdrt	\N	cmqf9tkjc004js324u19rma0x	0.000	720.000	2026-06-15 13:52:40.967	\N
cmqf9w64m005us324kturn9o1	cmqf9w64m005qs32490fb5g98	cmpin4rqr001ijvxbi345ku1k	\N	cmqf9tkjc004js324u19rma0x	0.000	36.000	2026-06-15 13:52:40.967	\N
cmqf9xw2w005zs324s7se8dim	cmqf9xw2w005xs324jhb363xm	cmpin4rqi001fjvxbqmpqur0g	cmpxtigw8004gugy91q0wuv16	cmqf9tkjc004js324u19rma0x	0.000	756.000	2026-06-15 13:54:01.256	Reversal of JV-2026-0049
cmqf9xw2w0060s324sya1rzl4	cmqf9xw2w005xs324jhb363xm	cmpin4rr2001ljvxbvdkntdrt	\N	cmqf9tkjc004js324u19rma0x	720.000	0.000	2026-06-15 13:54:01.256	Reversal of JV-2026-0049
cmqf9xw2w0061s324fza3m72n	cmqf9xw2w005xs324jhb363xm	cmpin4rqr001ijvxbi345ku1k	\N	cmqf9tkjc004js324u19rma0x	36.000	0.000	2026-06-15 13:54:01.256	Reversal of JV-2026-0049
cmqf9xw42006as3249mrrh5yw	cmqf9xw420068s324ocd5osgb	cmpin4rqi001fjvxbqmpqur0g	cmpxtigw8004gugy91q0wuv16	cmqf9tkjc004js324u19rma0x	756.000	0.000	2026-06-15 13:54:01.298	\N
cmqf9xw42006bs324f5b8gfmc	cmqf9xw420068s324ocd5osgb	cmpin4rr2001ljvxbvdkntdrt	\N	cmqf9tkjc004js324u19rma0x	0.000	720.000	2026-06-15 13:54:01.298	\N
cmqf9xw42006cs3242iev0uyy	cmqf9xw420068s324ocd5osgb	cmpin4rqr001ijvxbi345ku1k	\N	cmqf9tkjc004js324u19rma0x	0.000	36.000	2026-06-15 13:54:01.298	\N
cmqgsv6zn00958wpzc3ozugvm	cmqgsv6zm00938wpz3dg44yqm	cmpin4rqi001fjvxbqmpqur0g	cmpxtigw8004gugy91q0wuv16	cmqgsv6ye008v8wpz2bzjoz12	630.000	0.000	2026-06-16 15:31:34.307	\N
cmqgsv6zn00968wpzdzn29pfz	cmqgsv6zm00938wpz3dg44yqm	cmpin4rr2001ljvxbvdkntdrt	\N	cmqgsv6ye008v8wpz2bzjoz12	0.000	630.000	2026-06-16 15:31:34.307	\N
cmqgsv6zn00978wpz8o8scsc5	cmqgsv6zm00938wpz3dg44yqm	cmpin4rqr001ijvxbi345ku1k	\N	cmqgsv6ye008v8wpz2bzjoz12	0.000	0.000	2026-06-16 15:31:34.307	\N
cmr1osers006eqowudb9a1jpi	cmr1oserr006cqowuj3qx0qki	cmpin4rqi001fjvxbqmpqur0g	cmpxtigw8004gugy91q0wuv16	cmr1osepb005xqowu36uocmaj	1590.000	0.000	2026-07-01 06:20:35.655	\N
cmr1osers006fqowudfosmji2	cmr1oserr006cqowuj3qx0qki	cmpin4rr2001ljvxbvdkntdrt	\N	cmr1osepb005xqowu36uocmaj	0.000	1590.000	2026-07-01 06:20:35.655	\N
cmr1osers006gqowuw73o3tui	cmr1oserr006cqowuj3qx0qki	cmpin4rqr001ijvxbi345ku1k	\N	cmr1osepb005xqowu36uocmaj	0.000	0.000	2026-07-01 06:20:35.655	\N
cmr1ov35w006pqowuereg0odg	cmr1ov35w006nqowuklsk7caw	cmpin4rqi001fjvxbqmpqur0g	cmpxtigw8004gugy91q0wuv16	cmr1osepb005xqowu36uocmaj	0.000	1590.000	2026-07-01 06:22:40.58	Reversal of JV-2026-0053
cmr1ov35w006qqowu07j5ieb2	cmr1ov35w006nqowuklsk7caw	cmpin4rr2001ljvxbvdkntdrt	\N	cmr1osepb005xqowu36uocmaj	1590.000	0.000	2026-07-01 06:22:40.58	Reversal of JV-2026-0053
cmr1ov35w006rqowuloaxysgp	cmr1ov35w006nqowuklsk7caw	cmpin4rqr001ijvxbi345ku1k	\N	cmr1osepb005xqowu36uocmaj	0.000	0.000	2026-07-01 06:22:40.58	Reversal of JV-2026-0053
cmr1ov36x0070qowuhol5to2h	cmr1ov36x006yqowujzniac58	cmpin4rqi001fjvxbqmpqur0g	cmpxtigw8004gugy91q0wuv16	cmr1osepb005xqowu36uocmaj	1725.000	0.000	2026-07-01 06:22:40.617	\N
cmr1ov36x0071qowu22y6w1i2	cmr1ov36x006yqowujzniac58	cmpin4rr2001ljvxbvdkntdrt	\N	cmr1osepb005xqowu36uocmaj	0.000	1650.000	2026-07-01 06:22:40.617	\N
cmr1ov36x0072qowu9b97u7bs	cmr1ov36x006yqowujzniac58	cmpin4rqr001ijvxbi345ku1k	\N	cmr1osepb005xqowu36uocmaj	0.000	75.000	2026-07-01 06:22:40.617	\N
\.


--
-- Data for Name: Payment; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Payment" (id, "invoiceId", "customerId", amount, method, reference, date, notes, "voucherNumber", "createdAt", "isSynthetic") FROM stdin;
cmqdx0t7v00c6j78e3dtzgr88	cmqdx0m0z00bqj78e1p4w45fr	cmqdwy2lh00blj78ex9k2hmsy	30.000	CASH		2026-06-14 15:04:36.329	\N	RV-2026-0034	2026-06-14 15:04:36.331	f
\.


--
-- Data for Name: PaymentAllocation; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."PaymentAllocation" (id, "paymentId", "invoiceId", amount, "createdAt") FROM stdin;
cmqdx0t7v00c8j78ewmkptq5l	cmqdx0t7v00c6j78e3dtzgr88	cmqdx0m0z00bqj78e1p4w45fr	30.000	2026-06-14 15:04:36.331
\.


--
-- Data for Name: PurchaseBill; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."PurchaseBill" (id, number, "supplierId", date, "supplierInvoiceNo", notes, discount, "subTotal", "vatTotal", "grandTotal", "paidTotal", status, "createdAt", "updatedAt") FROM stdin;
\.


--
-- Data for Name: PurchaseBillItem; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."PurchaseBillItem" (id, "purchaseId", "itemId", quantity, rate, discount, "vatPercent", amount) FROM stdin;
\.


--
-- Data for Name: Quotation; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Quotation" (id, number, date, "customerId", "vehicleId", "insuranceClaimId", "vehicleReceivedAt", notes, "termsConditions", discount, "roundOff", "subTotal", "vatTotal", "grandTotal", status, "approvedAt", "rejectedAt", "convertedJobCardId", "createdAt", "updatedAt") FROM stdin;
cmqj40ft000jg8wpzjpycw4l8	SQ-2026-0060	2026-06-18 06:19:07.112	cmqj3nhap00ij8wpz6a4cidlw	cmqj3q0ks00il8wpz0a2whqus	\N	2026-06-18 00:00:00			0.000	0.000	330.000	0.000	330.000	PENDING	\N	\N	\N	2026-06-18 06:19:07.112	2026-06-21 14:12:21.944
cmq2grc3o007sj78eifw1f0cy	SQ-2026-0054	2026-06-06 14:43:52.452	cmpxtigw8004gugy91q0wuv16	cmq2ghi1p006nj78exnr7lmt3	cmq2grc34007pj78eclcaevfh	\N			0.000	0.000	480.000	0.000	480.000	APPROVED	2026-06-06 14:44:17.566	\N	cmq2gsbu30080j78eabogfl24	2026-06-06 14:43:52.452	2026-06-06 14:44:38.774
cmqgp4mo200798wpzxv76siab	SQ-2026-0056	2026-06-16 13:46:56.066	cmpxtigw8004gugy91q0wuv16	cmqgdggf9000p8wpzmv4mfh5x	cmqgp4mnd00768wpzqqg9w5lg	2026-06-08 00:00:00			0.000	0.000	805.000	0.000	805.000	APPROVED	2026-06-16 13:47:05.873	\N	cmqgp7bi2007o8wpzbs3aqyvj	2026-06-16 13:46:56.066	2026-06-16 13:49:01.588
cmqw3v2ey00532wwo5a8c71gr	SQ-2026-0070	2026-06-27 08:35:56.795	cmqw3q9y4004u2wwoqzlwtrrj	cmqw3rlu9004w2wwo4mt9oo58	\N	2026-06-27 00:00:00			0.000	0.000	40.000	0.000	40.000	PENDING	\N	\N	\N	2026-06-27 08:35:56.795	2026-06-29 14:05:17.943
cmqholsh700bd8wpz224063jy	SQ-2026-0058	2026-06-17 06:20:03.307	cmpxtigw8004gugy91q0wuv16	cmqgdulpz002l8wpzr15q1icy	cmqholsct00ba8wpzhv1acghc	2026-06-09 00:00:00	FRONT ACCIDENT		0.000	0.000	1575.000	0.000	1575.000	APPROVED	2026-06-17 06:21:37.685	\N	cmqhoph6a00bx8wpze5028bew	2026-06-17 06:20:03.307	2026-06-17 06:22:55.304
cmqmggksx0021h4cv5zcdykwx	SQ-2026-0062	2026-06-20 14:30:54.033	cmpxtigw8004gugy91q0wuv16	cmqi2y6ip00ea8wpz6wjluqbq	cmqmggks9001yh4cv09287aq4	2026-06-10 00:00:00			0.000	0.000	1240.000	0.000	1240.000	APPROVED	2026-06-20 14:37:17.971	\N	cmqmgousw002fh4cvsiri09um	2026-06-20 14:30:54.033	2026-06-20 14:37:20.256
cmqp9kzir001qvz4hlzmxa38d	SQ-2026-0064	2026-06-22 13:41:40.947	cmpxtigw8004gugy91q0wuv16	cmqozomti001vtl6gvbh4zzxa	cmqp9kzhn001nvz4h11cay6p7	2026-06-21 00:00:00	FRONT WIND SCREEN 		0.000	0.000	730.000	0.000	730.000	APPROVED	2026-06-22 13:42:13.037	\N	cmqp9lptz001yvz4hkowvjg05	2026-06-22 13:41:40.947	2026-06-22 13:42:15.071
cmqrn6bq9007bvz4hvw3fksrm	SQ-2026-0066	2026-06-24 05:37:43.904	cmpxtigw8004gugy91q0wuv16	cmqrlsu4t005mvz4hg67zm6z2	cmqrn6bp40078vz4h5hsgt8h8	2026-06-22 00:00:00	FRONT WIND SCREEN 		0.000	0.000	780.000	0.000	780.000	APPROVED	2026-06-24 05:38:10.555	\N	cmqrn7i9i007jvz4hqzd7t378	2026-06-24 05:37:43.904	2026-06-24 05:38:39.055
cmqt9p566001d2wwo8y1q446z	SQ-2026-0068	2026-06-25 08:55:59.597	cmpxtigw8004gugy91q0wuv16	cmqrlc60z003jvz4hz9siycxv	cmqt9p557001a2wwotxaixy4h	2026-06-06 00:00:00			0.000	0.000	1540.000	0.000	1540.000	APPROVED	2026-06-25 08:59:59.95	\N	cmqt9uciw00272wwo8w2u6yom	2026-06-25 08:55:59.597	2026-06-25 09:00:02.463
cmr0ror13002usqsqoctayn61	SQ-2026-0074	2026-06-30 14:53:57.59	cmpxtigw8004gugy91q0wuv16	cmr0r42zw000dsqsq88gba0lm	cmr0roqzo002rsqsqbek4cyku	2026-06-17 00:00:00			0.000	0.000	1895.000	0.000	1895.000	APPROVED	2026-06-30 14:54:28.758	\N	cmr0rpgsv003hsqsq5hbn1bkt	2026-06-30 14:53:57.59	2026-06-30 14:54:31.036
cmqw2coea003v2wwo7jvxp099	SQ-2026-0069	2026-06-27 07:53:39.201	cmpxtigw8004gugy91q0wuv16	cmqoz300x0003tl6gwypx4hy6	cmqw2cocx003s2wwodizw7waq	2026-06-15 00:00:00			0.000	0.000	640.000	0.000	640.000	APPROVED	2026-06-27 07:54:12.989	\N	cmqw2dhlm00482wwo7q1uqeum	2026-06-27 07:53:39.201	2026-06-27 07:54:17.073
cmqf9jg8o003is324vui4kvko	SQ-2026-0055	2026-06-15 13:42:47.544	cmpxtigw8004gugy91q0wuv16	cmqf90a570003s3249papjomv	cmqf9jg7k003fs3248sozbv2u	2026-06-03 00:00:00	FRONT ACCIDENT WORK		0.000	0.000	905.000	0.000	905.000	APPROVED	2026-06-16 13:24:28.358	\N	cmqf9kswj003vs324wmv7tqsr	2026-06-15 13:42:47.544	2026-06-16 13:24:28.359
cmqgqb9qb008i8wpzdpri2jvy	SQ-2026-0057	2026-06-16 14:20:05.507	cmpxtigw8004gugy91q0wuv16	cmqge81fo004v8wpz4g53bxvu	cmqgqb9pt008f8wpzg0awgw69	2026-06-11 00:00:00			0.000	0.000	630.000	0.000	630.000	APPROVED	2026-06-16 14:20:34.255	\N	cmqgqc15v008n8wpzrcp4e804	2026-06-16 14:20:05.507	2026-06-16 14:20:41.069
cmqj2gs1r00hn8wpzyybspee5	SQ-2026-0059	2026-06-18 05:35:50.271	cmpxtigw8004gugy91q0wuv16	cmqi1mu1n00ci8wpzy0wkp3ik	cmqj2gs0300hk8wpzouao66rl	2026-06-10 00:00:00	REAR ACCIDENT		0.000	0.000	1590.000	0.000	1590.000	APPROVED	2026-06-18 05:37:50.036	\N	cmqj2je1400hz8wpzhl8v6a2b	2026-06-18 05:35:50.271	2026-06-18 05:37:52.093
cmqnuxzfz005dh4cvo628q2zm	SQ-2026-0063	2026-06-21 14:04:06.959	cmpxtigw8004gugy91q0wuv16	cmqnrnovw003ih4cvsz7t6u1v	cmqnuxzf3005ah4cvh9gmy190	2026-06-17 00:00:00	FRONT ACCIDENT WORK		0.000	0.000	400.000	0.000	400.000	APPROVED	2026-06-21 14:04:29.902	\N	cmqnuyip8005xh4cvraj97qy5	2026-06-21 14:04:06.959	2026-06-21 14:04:31.939
cmqm3nra6000eh4cvvmh182k9	SQ-2026-0061	2026-06-20 08:32:34.015	cmpxtigw8004gugy91q0wuv16	cmqho4to7009c8wpzpblrgfqx	cmqm3nr8u000bh4cv4lm6vexw	2026-06-13 00:00:00	REAR ACCIDENT		0.000	0.000	1120.000	0.000	1120.000	APPROVED	2026-06-21 14:14:55.451	\N	cmqm3o704000wh4cvh881h53q	2026-06-20 08:32:34.015	2026-06-21 14:14:55.452
cmqqrib0v002hvz4hxo160s89	SQ-2026-0065	2026-06-23 14:51:15.15	cmpxtigw8004gugy91q0wuv16	cmqp6vaei0003vz4htp1wbdji	cmqqriazb002evz4hxzj6w4j5	2026-06-10 00:00:00	REAR ACCIDENT WORK		0.000	0.000	895.000	0.000	895.000	APPROVED	2026-06-23 14:52:54.586	\N	cmqqrkha5002uvz4h1q97muf9	2026-06-23 14:51:15.15	2026-06-23 14:52:56.6
cmqs8euea000464jzl4kjhf3j	SQ-2026-0067	2026-06-24 15:32:13.28	cmpxtigw8004gugy91q0wuv16	cmqj19t6q00g08wpzqf0w4xlx	cmqs8eucr000164jzncs4iid3	2026-06-17 00:00:00			0.000	0.000	1340.000	0.000	1340.000	APPROVED	2026-06-24 15:32:38.626	\N	cmqs8ffqs000t64jzloqw8muj	2026-06-24 15:32:13.28	2026-06-24 15:32:40.975
cmr1mu13k003xqowugr569uo9	SQ-2026-0075	2026-07-01 05:25:52.016	cmpxtigw8004gugy91q0wuv16	cmr1lw25o001uqowu3xg619e3	cmr1mu11k003uqowumuibpup5	2026-06-16 00:00:00			0.000	0.000	1175.000	0.000	1175.000	APPROVED	2026-07-01 05:26:46.672	\N	cmr1mv8rh004gqowu1c0uj9y6	2026-07-01 05:25:52.016	2026-07-01 05:26:48.654
cmq1y93he001pj78ef9475hfa	SQ-2026-0053	2026-06-06 06:05:48.385	cmpxtigw8004gugy91q0wuv16	cmpzlpcsc001ij78e3yp2rszl	cmq1y93gj001mj78exqi0kvg8	\N			0.000	0.000	580.000	0.000	580.000	APPROVED	2026-07-01 06:24:15.721	2026-06-18 05:27:29.258	cmq1ygc5t0027j78e4j2k1ubw	2026-06-06 06:05:48.385	2026-07-01 06:24:15.722
\.


--
-- Data for Name: QuotationItem; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."QuotationItem" (id, "quotationId", type, "itemId", name, description, unit, quantity, rate, discount, "vatPercent", amount, "position") FROM stdin;
cmr0ror16002vsqsqobcvy578	cmr0ror13002usqsqoctayn61	LABOUR	\N	FRONT BUMPER 	\N	\N	1.000	30.000	0.000	0.00	30.000	0
cmr0ror17002wsqsqilv1tovm	cmr0ror13002usqsqoctayn61	LABOUR	\N	RADIATOR PANEL	\N	\N	1.000	20.000	0.000	0.00	20.000	1
cmr0ror17002xsqsq8qsspdbg	cmr0ror13002usqsqoctayn61	LABOUR	\N	BONNET 	\N	\N	1.000	30.000	0.000	0.00	30.000	2
cmr0ror17002ysqsqwu0929ph	cmr0ror13002usqsqoctayn61	LABOUR	\N	FRONT REINFORCEMNT 	\N	\N	1.000	5.000	0.000	0.00	5.000	3
cmr0ror17002zsqsqh9l0172p	cmr0ror13002usqsqoctayn61	LABOUR	\N	HEADLIGHT 	\N	\N	2.000	5.000	0.000	0.00	10.000	4
cmr0ror170030sqsqwho06c6w	cmr0ror13002usqsqoctayn61	LABOUR	\N	A/C GAS	\N	\N	1.000	10.000	0.000	0.00	10.000	5
cmr0ror170031sqsq4ufh9ure	cmr0ror13002usqsqoctayn61	SPARE_PART	\N	FRONT BUMPER + BRACKETS	\N	\N	1.000	150.000	0.000	0.00	150.000	6
cmr0ror170032sqsqrtyi1zxw	cmr0ror13002usqsqoctayn61	SPARE_PART	\N	RADIATOR PANEL	\N	\N	1.000	150.000	0.000	0.00	150.000	7
cmr0ror170033sqsq58kx4sfx	cmr0ror13002usqsqoctayn61	SPARE_PART	\N	FRONT GRILL + MONOGRAM	\N	\N	1.000	120.000	0.000	0.00	120.000	8
cmr0ror170034sqsqb2yn1711	cmr0ror13002usqsqoctayn61	SPARE_PART	\N	BONNET + LOCK 	\N	\N	1.000	160.000	0.000	0.00	160.000	9
cmr0ror170035sqsq2b9cpy1x	cmr0ror13002usqsqoctayn61	SPARE_PART	\N	BONNET HINJUS 2	\N	\N	1.000	50.000	0.000	0.00	50.000	10
cmr0ror170036sqsqpl4tb5fh	cmr0ror13002usqsqoctayn61	SPARE_PART	\N	RADIATOR FAN COVER 	\N	\N	1.000	80.000	0.000	0.00	80.000	11
cmr0ror170037sqsqjnvzsvxg	cmr0ror13002usqsqoctayn61	SPARE_PART	\N	FRONT REINFORCEMENT 	\N	\N	1.000	80.000	0.000	0.00	80.000	12
cmr0ror170038sqsqbfxl2m8h	cmr0ror13002usqsqoctayn61	SPARE_PART	\N	HEADLIGHT 	\N	\N	2.000	180.000	0.000	0.00	360.000	13
cmr0ror170039sqsqzubjuo0x	cmr0ror13002usqsqoctayn61	SPARE_PART	\N	CHASSIS HOLSER 	\N	\N	1.000	90.000	0.000	0.00	90.000	14
cmr0ror17003asqsqng2ahkow	cmr0ror13002usqsqoctayn61	SPARE_PART	\N	RADIATOR 	\N	\N	1.000	130.000	0.000	0.00	130.000	15
cmr0ror17003bsqsqxlejzb6v	cmr0ror13002usqsqoctayn61	SPARE_PART	\N	COOLANT TANK	\N	\N	1.000	90.000	0.000	0.00	90.000	16
cmr0ror17003csqsqe7niyf1z	cmr0ror13002usqsqoctayn61	SPARE_PART	\N	AIR FILTER ASSY 	\N	\N	1.000	120.000	0.000	0.00	120.000	17
cmq1y9rq8001yj78ecnwu1cbz	cmq1y93he001pj78ef9475hfa	LABOUR	\N	REAR BUMPER 			1.000	25.000	0.000	0.00	25.000	0
cmq1y9rq8001zj78efx6jover	cmq1y93he001pj78ef9475hfa	LABOUR	\N	REAR FEDNER LH 			1.000	45.000	0.000	0.00	45.000	1
cmq1y9rq80020j78eugf6978u	cmq1y93he001pj78ef9475hfa	LABOUR	\N	BACK PANEL			1.000	20.000	0.000	0.00	20.000	2
cmq1y9rq80021j78er1nxq38m	cmq1y93he001pj78ef9475hfa	LABOUR	\N	REAR REINFORCEMENT 			1.000	5.000	0.000	0.00	5.000	3
cmq1y9rq80022j78ea538py21	cmq1y93he001pj78ef9475hfa	SPARE_PART	\N	REAR BUMPER + BRACKETS			1.000	250.000	0.000	0.00	250.000	4
cmq1y9rq80023j78emj692hab	cmq1y93he001pj78ef9475hfa	SPARE_PART	\N	REAR REINFORCEEMNT 			1.000	85.000	0.000	0.00	85.000	5
cmq1y9rq80024j78eio7sejlk	cmq1y93he001pj78ef9475hfa	SPARE_PART	\N	TAIL LIGHT 			1.000	150.000	0.000	0.00	150.000	6
cmq2grc3p007tj78ea0aly073	cmq2grc3o007sj78eifw1f0cy	LABOUR	\N	FRONT BUMPER 	\N	\N	1.000	25.000	0.000	0.00	25.000	0
cmq2grc3p007uj78eg9jdmvgd	cmq2grc3o007sj78eifw1f0cy	LABOUR	\N	FRONT REINFORCEMENT 	\N	\N	1.000	5.000	0.000	0.00	5.000	1
cmq2grc3p007vj78e73bb2qfr	cmq2grc3o007sj78eifw1f0cy	SPARE_PART	\N	FRONT BUMPER + BRACKETS 	\N	\N	1.000	250.000	0.000	0.00	250.000	2
cmq2grc3p007wj78es6hehbb5	cmq2grc3o007sj78eifw1f0cy	SPARE_PART	\N	FRONT GRILL + CHROME MOULDING 	\N	\N	1.000	100.000	0.000	0.00	100.000	3
cmq2grc3p007xj78enon0eiy2	cmq2grc3o007sj78eifw1f0cy	SPARE_PART	\N	FRONT DIFFUSER CHROME 2X	\N	\N	1.000	100.000	0.000	0.00	100.000	4
cmqgob19300698wpzdxtv6fhd	cmqf9jg8o003is324vui4kvko	LABOUR	\N	FRONT BUMPER 			1.000	30.000	0.000	0.00	30.000	0
cmqgob193006a8wpzlvhuglmv	cmqf9jg8o003is324vui4kvko	LABOUR	\N	FRONT REINFORCEMENT 			1.000	5.000	0.000	0.00	5.000	1
cmqgob193006b8wpzkq0zizup	cmqf9jg8o003is324vui4kvko	SPARE_PART	\N	FRONT BUMPER + BRACKETS			1.000	250.000	0.000	0.00	250.000	2
cmqgob193006c8wpzvtnds7mv	cmqf9jg8o003is324vui4kvko	SPARE_PART	\N	FRONT FENDER RH LINER COVER 			1.000	80.000	0.000	0.00	80.000	3
cmqgob193006d8wpzcis9qwda	cmqf9jg8o003is324vui4kvko	SPARE_PART	\N	GRIL + MONOGRAM FRT 			1.000	150.000	0.000	0.00	150.000	4
cmqgob193006e8wpzd5w77pb5	cmqf9jg8o003is324vui4kvko	SPARE_PART	\N	FOG LIGHT +  MOULDING 			1.000	40.000	0.000	0.00	40.000	5
cmqgob193006f8wpzss66i6yh	cmqf9jg8o003is324vui4kvko	SPARE_PART	\N	NUMBER PLATE + HOLDER 			1.000	10.000	0.000	0.00	10.000	6
cmqgob193006g8wpzajz15h7o	cmqf9jg8o003is324vui4kvko	SPARE_PART	\N	FRONT REINFORCEMENT 			1.000	40.000	0.000	0.00	40.000	7
cmqgob193006h8wpzvpy65n9e	cmqf9jg8o003is324vui4kvko	SPARE_PART	\N	FRT LOWER GRILL 			1.000	100.000	0.000	0.00	100.000	8
cmqgob193006i8wpz8rq5f31i	cmqf9jg8o003is324vui4kvko	SPARE_PART	\N	FRONT BUMPER DIFFUSER 			1.000	200.000	0.000	0.00	200.000	9
cmqgp4mo2007a8wpzxx21t1mh	cmqgp4mo200798wpzxv76siab	LABOUR	\N	FRONT BUMPER 	\N	\N	1.000	25.000	0.000	0.00	25.000	0
cmqgp4mo2007b8wpz9i70bzl9	cmqgp4mo200798wpzxv76siab	LABOUR	\N	FRONT FENDER RH	\N	\N	1.000	25.000	0.000	0.00	25.000	1
cmqgp4mo2007c8wpzg8hfue2p	cmqgp4mo200798wpzxv76siab	LABOUR	\N	FRONT REINFORCEMENT 	\N	\N	1.000	5.000	0.000	0.00	5.000	2
cmqgp4mo2007d8wpzcw14844d	cmqgp4mo200798wpzxv76siab	LABOUR	\N	FOG LIGHT 2	\N	\N	2.000	5.000	0.000	0.00	10.000	3
cmqgp4mo2007e8wpzxpbx4uio	cmqgp4mo200798wpzxv76siab	SPARE_PART	\N	FRONT BUMPER + BRACKET	\N	\N	1.000	160.000	0.000	0.00	160.000	4
cmqgp4mo2007f8wpzkxaxlssd	cmqgp4mo200798wpzxv76siab	SPARE_PART	\N	FRONT FENDER RH	\N	\N	1.000	80.000	0.000	0.00	80.000	5
cmqgp4mo2007g8wpzljvjtk66	cmqgp4mo200798wpzxv76siab	SPARE_PART	\N	FRONT GRILL + CHROME	\N	\N	1.000	120.000	0.000	0.00	120.000	6
cmqgp4mo2007h8wpzegu88900	cmqgp4mo200798wpzxv76siab	SPARE_PART	\N	FRONT LOWER GRILL	\N	\N	1.000	60.000	0.000	0.00	60.000	7
cmqgp4mo2007i8wpzyzeiqumt	cmqgp4mo200798wpzxv76siab	SPARE_PART	\N	INDICATOR L + R	\N	\N	2.000	40.000	0.000	0.00	80.000	8
cmqgp4mo2007j8wpz40dk1411	cmqgp4mo200798wpzxv76siab	SPARE_PART	\N	FOG LIGHT L + R	\N	\N	2.000	60.000	0.000	0.00	120.000	9
cmqgp4mo2007k8wpzqg7qoit7	cmqgp4mo200798wpzxv76siab	SPARE_PART	\N	FOG COVER L + R	\N	\N	2.000	30.000	0.000	0.00	60.000	10
cmqgp4mo2007l8wpzy8dy0zjk	cmqgp4mo200798wpzxv76siab	SPARE_PART	\N	FRONT FENDER LINER COVER RH`	\N	\N	1.000	60.000	0.000	0.00	60.000	11
cmqgqb9qc008j8wpzzjeoryel	cmqgqb9qb008i8wpzdpri2jvy	LABOUR	\N	FRONT WIND SCREEN FITTING	\N	\N	1.000	30.000	0.000	0.00	30.000	0
cmqgqb9qc008k8wpzcq308ej6	cmqgqb9qb008i8wpzdpri2jvy	SPARE_PART	\N	FRONT WIND SCREEN 	\N	\N	1.000	600.000	0.000	0.00	600.000	1
cmqhonryh00bn8wpz4ld800ch	cmqholsh700bd8wpz224063jy	LABOUR	\N	FRONT BUMPER 			1.000	30.000	0.000	0.00	30.000	0
cmqhonryh00bo8wpzv7fj1h0w	cmqholsh700bd8wpz224063jy	LABOUR	\N	FRONT FENDER RH			1.000	30.000	0.000	0.00	30.000	1
cmqhonryh00bp8wpzlm2d0x94	cmqholsh700bd8wpz224063jy	LABOUR	\N	HEADLIGHT RH			1.000	5.000	0.000	0.00	5.000	2
cmqhonryh00bq8wpzurq96ys1	cmqholsh700bd8wpz224063jy	SPARE_PART	\N	FRONT BUMPER + BRACKETS			1.000	600.000	0.000	0.00	600.000	3
cmqhonryh00br8wpzgno1t9pi	cmqholsh700bd8wpz224063jy	SPARE_PART	\N	WHEEL RIM FRT RH			1.000	350.000	0.000	0.00	350.000	4
cmqhonryh00bs8wpzvc3j9itq	cmqholsh700bd8wpz224063jy	SPARE_PART	\N	FRONT BUMPER GARNISH & BRACKETS RH			1.000	120.000	0.000	0.00	120.000	5
cmqhonryh00bt8wpzhm0wu5ek	cmqholsh700bd8wpz224063jy	SPARE_PART	\N	FRT RH FENDER LINER COVER + MOULDING 			1.000	90.000	0.000	0.00	90.000	6
cmqhonryh00bu8wpzgjw4hat8	cmqholsh700bd8wpz224063jy	SPARE_PART	\N	HEADLIGHT RH			1.000	350.000	0.000	0.00	350.000	7
cmqj2gs1r00ho8wpz2ejao9to	cmqj2gs1r00hn8wpzyybspee5	LABOUR	\N	REAR BUMPER 	\N	\N	1.000	35.000	0.000	0.00	35.000	0
cmqj2gs1r00hp8wpzsg0refah	cmqj2gs1r00hn8wpzyybspee5	LABOUR	\N	REAR REINFORCEMENT	\N	\N	1.000	5.000	0.000	0.00	5.000	1
cmqj2gs1r00hq8wpz1ols9gbh	cmqj2gs1r00hn8wpzyybspee5	SPARE_PART	\N	REAR BUMPER + BRACKETS	\N	\N	1.000	800.000	0.000	0.00	800.000	2
cmqj2gs1r00hr8wpz9epxweni	cmqj2gs1r00hn8wpzyybspee5	SPARE_PART	\N	REAR BUMPER SENSOR 	\N	\N	1.000	100.000	0.000	0.00	100.000	3
cmqj2gs1r00hs8wpzezurzgek	cmqj2gs1r00hn8wpzyybspee5	SPARE_PART	\N	REAR BUMPER REFLECTOR LH	\N	\N	1.000	120.000	0.000	0.00	120.000	4
cmqj2gs1r00ht8wpzge7wpl30	cmqj2gs1r00hn8wpzyybspee5	SPARE_PART	\N	REAR BUMPER DIFFUSER 	\N	\N	1.000	180.000	0.000	0.00	180.000	5
cmqj2gs1r00hu8wpz0er3l821	cmqj2gs1r00hn8wpzyybspee5	SPARE_PART	\N	REAR BUMPER MOULDING 	\N	\N	1.000	130.000	0.000	0.00	130.000	6
cmqj2gs1r00hv8wpzvbahagen	cmqj2gs1r00hn8wpzyybspee5	SPARE_PART	\N	PROGRAMMING 	\N	\N	1.000	120.000	0.000	0.00	120.000	7
cmqj2gs1r00hw8wpzej19kuaz	cmqj2gs1r00hn8wpzyybspee5	SPARE_PART	\N	REAR REINFORCEMENT 	\N	\N	1.000	100.000	0.000	0.00	100.000	8
cmqj40ft100jh8wpz6v5efrs2	cmqj40ft000jg8wpzjpycw4l8	LABOUR	\N	REAR WORK	\N	\N	1.000	180.000	0.000	0.00	180.000	0
cmqj40ft100ji8wpzk2xem772	cmqj40ft000jg8wpzjpycw4l8	SPARE_PART	\N	REAR PARTS	\N	\N	1.000	150.000	0.000	0.00	150.000	1
cmqme7i17001dh4cvpxnizqoj	cmqm3nra6000eh4cvvmh182k9	LABOUR	\N	REAR BUMPER 			1.000	35.000	0.000	0.00	35.000	0
cmqme7i17001eh4cves7o8ogd	cmqm3nra6000eh4cvvmh182k9	LABOUR	\N	REAR FENDER RH			1.000	55.000	0.000	0.00	55.000	1
cmqme7i17001fh4cvv8ndz4lh	cmqm3nra6000eh4cvvmh182k9	LABOUR	\N	TRUNK LID 			1.000	30.000	0.000	0.00	30.000	2
cmqme7i17001gh4cvenruvtol	cmqm3nra6000eh4cvvmh182k9	LABOUR	\N	EXHAUST SYSTEM			1.000	10.000	0.000	0.00	10.000	3
cmqme7i17001hh4cv76jmj5qy	cmqm3nra6000eh4cvvmh182k9	SPARE_PART	\N	REAR BUMPER + BRACKETS			1.000	550.000	0.000	0.00	550.000	4
cmqme7i17001ih4cv0o28ve0g	cmqm3nra6000eh4cvvmh182k9	SPARE_PART	\N	REAR FENDER RH MOULDING 			1.000	90.000	0.000	0.00	90.000	5
cmqme7i17001jh4cv1g3p65db	cmqm3nra6000eh4cvvmh182k9	SPARE_PART	\N	EXHAUST MUFFLER 			1.000	350.000	0.000	0.00	350.000	6
cmqmggksx0022h4cvfq4623ug	cmqmggksx0021h4cv5zcdykwx	LABOUR	\N	FRONT BUMPER 	\N	\N	1.000	30.000	0.000	0.00	30.000	0
cmqmggksx0023h4cvokjc2i89	cmqmggksx0021h4cv5zcdykwx	LABOUR	\N	FRONT FENDER RH	\N	\N	1.000	30.000	0.000	0.00	30.000	1
cmqmggksx0024h4cv8hppnkzy	cmqmggksx0021h4cv5zcdykwx	LABOUR	\N	FRONT REINFORCEMENT 	\N	\N	1.000	5.000	0.000	0.00	5.000	2
cmqmggksx0025h4cv7am27lzx	cmqmggksx0021h4cv5zcdykwx	LABOUR	\N	HEADLIGHT 	\N	\N	1.000	5.000	0.000	0.00	5.000	3
cmqmggksx0026h4cvixbnzydo	cmqmggksx0021h4cv5zcdykwx	SPARE_PART	\N	FRONT BUMPER + BRACKETS	\N	\N	1.000	180.000	0.000	0.00	180.000	4
cmqmggksx0027h4cvtx472zhe	cmqmggksx0021h4cv5zcdykwx	SPARE_PART	\N	FRONT GRILL + MONOGRAM	\N	\N	1.000	200.000	0.000	0.00	200.000	5
cmqmggksx0028h4cv4xb9bv9s	cmqmggksx0021h4cv5zcdykwx	SPARE_PART	\N	WHEEL RIM + TIRE 	\N	\N	1.000	250.000	0.000	0.00	250.000	6
cmqmggksx0029h4cviozlxcw5	cmqmggksx0021h4cv5zcdykwx	SPARE_PART	\N	FRONT DIFFUSER + MOULDING 	\N	\N	1.000	120.000	0.000	0.00	120.000	7
cmqmggksx002ah4cvsu9kh3z6	cmqmggksx0021h4cv5zcdykwx	SPARE_PART	\N	FRONT REINFORCEMENT 	\N	\N	1.000	70.000	0.000	0.00	70.000	8
cmqmggksx002bh4cvjaso1zcj	cmqmggksx0021h4cv5zcdykwx	SPARE_PART	\N	HEADLIGHT 	\N	\N	1.000	300.000	0.000	0.00	300.000	9
cmqmggksx002ch4cvsmbrru6a	cmqmggksx0021h4cv5zcdykwx	SPARE_PART	\N	FRONT FENDER MOUDLING RH	\N	\N	1.000	50.000	0.000	0.00	50.000	10
cmqnuy5wb005nh4cvh37lpue8	cmqnuxzfz005dh4cvo628q2zm	LABOUR	\N	FRONT BUMPER 			1.000	25.000	0.000	0.00	25.000	0
cmqnuy5wb005oh4cv4t1tn8sa	cmqnuxzfz005dh4cvo628q2zm	LABOUR	\N	FRONT FENDER RH 			1.000	25.000	0.000	0.00	25.000	1
cmqnuy5wb005ph4cvvvwnm2ow	cmqnuxzfz005dh4cvo628q2zm	LABOUR	\N	FRONT REINFORCEMENT			1.000	5.000	0.000	0.00	5.000	2
cmqnuy5wb005qh4cvsaxusvuj	cmqnuxzfz005dh4cvo628q2zm	LABOUR	\N	FOG LIGHT 			1.000	5.000	0.000	0.00	5.000	3
cmqnuy5wb005rh4cvpsrdxckv	cmqnuxzfz005dh4cvo628q2zm	SPARE_PART	\N	FRONT BUMPER + BRACKET			1.000	140.000	0.000	0.00	140.000	4
cmqnuy5wb005sh4cvnkrot1bc	cmqnuxzfz005dh4cvo628q2zm	SPARE_PART	\N	FRONT GRILL + MONOGRAM			1.000	90.000	0.000	0.00	90.000	5
cmqnuy5wb005th4cvxuy9htuj	cmqnuxzfz005dh4cvo628q2zm	SPARE_PART	\N	FRONT REINFORCEMNT 			1.000	60.000	0.000	0.00	60.000	6
cmqnuy5wb005uh4cvn08is1g2	cmqnuxzfz005dh4cvo628q2zm	SPARE_PART	\N	FOG LIGHT + COVER 			1.000	50.000	0.000	0.00	50.000	7
cmqp9l5q2001uvz4hs7nnxk0m	cmqp9kzir001qvz4hlzmxa38d	LABOUR	\N	FRONT WIND SCREEN FITTING 			1.000	30.000	0.000	0.00	30.000	0
cmqp9l5q2001vvz4he0rghu6z	cmqp9kzir001qvz4hlzmxa38d	SPARE_PART	\N	FRONT WIND SCREEN 			1.000	700.000	0.000	0.00	700.000	1
cmqqrib0v002ivz4htjsikai8	cmqqrib0v002hvz4hxo160s89	LABOUR	\N	REAR BUMPER 	\N	\N	1.000	25.000	0.000	0.00	25.000	0
cmqqrib0v002jvz4hr9azfroy	cmqqrib0v002hvz4hxo160s89	LABOUR	\N	REAR REINFORCEMENT 	\N	\N	1.000	5.000	0.000	0.00	5.000	1
cmqqrib0v002kvz4hxqhtj2dw	cmqqrib0v002hvz4hxo160s89	LABOUR	\N	PROGRAMMING 	\N	\N	1.000	90.000	0.000	0.00	90.000	2
cmqqrib0v002lvz4hs59at8pi	cmqqrib0v002hvz4hxo160s89	SPARE_PART	\N	REAR BUMPER + BRACKETS	\N	\N	1.000	180.000	0.000	0.00	180.000	3
cmqqrib0v002mvz4harcjdek2	cmqqrib0v002hvz4hxo160s89	SPARE_PART	\N	REAR BUMPER SENSOR	\N	\N	1.000	45.000	0.000	0.00	45.000	4
cmqqrib0v002nvz4hnj4ms2np	cmqqrib0v002hvz4hxo160s89	SPARE_PART	\N	REAR BUMPER DIFFUSER 	\N	\N	1.000	100.000	0.000	0.00	100.000	5
cmqqrib0v002ovz4hlg0bsusp	cmqqrib0v002hvz4hxo160s89	SPARE_PART	\N	REAR TRUNK LIGHT RH 	\N	\N	1.000	130.000	0.000	0.00	130.000	6
cmqqrib0v002pvz4hu5xslesc	cmqqrib0v002hvz4hxo160s89	SPARE_PART	\N	REAR REINFORCEMENT 	\N	\N	1.000	60.000	0.000	0.00	60.000	7
cmqqrib0v002qvz4hqmwel49u	cmqqrib0v002hvz4hxo160s89	SPARE_PART	\N	SENSOR HARNESS 	\N	\N	1.000	80.000	0.000	0.00	80.000	8
cmqqrib0v002rvz4hlacaw2qs	cmqqrib0v002hvz4hxo160s89	SPARE_PART	\N	REAR BLIND SPOT L + R 	\N	\N	2.000	90.000	0.000	0.00	180.000	9
cmqrn6rzg007fvz4h0qac4sew	cmqrn6bq9007bvz4hvw3fksrm	LABOUR	\N	FRONT WIND SCREEN FITTING 			1.000	30.000	0.000	0.00	30.000	0
cmqrn6rzg007gvz4h8fzt88gv	cmqrn6bq9007bvz4hvw3fksrm	SPARE_PART	\N	FRONT WIND SCREEN 			1.000	750.000	0.000	0.00	750.000	1
cmqs8euea000564jzv6z6rd2t	cmqs8euea000464jzl4kjhf3j	LABOUR	\N	FRONT BUMPER 	\N	\N	1.000	25.000	0.000	0.00	25.000	0
cmqs8euea000664jz491w7iqk	cmqs8euea000464jzl4kjhf3j	LABOUR	\N	FRONT FENDER RH 	\N	\N	1.000	25.000	0.000	0.00	25.000	1
cmqs8euea000764jz5xw4gqye	cmqs8euea000464jzl4kjhf3j	LABOUR	\N	REAR FENDER RH 	\N	\N	1.000	45.000	0.000	0.00	45.000	2
cmqs8euea000864jzxevjg5ls	cmqs8euea000464jzl4kjhf3j	LABOUR	\N	PILLAR CENTER RH 	\N	\N	1.000	20.000	0.000	0.00	20.000	3
cmqs8euea000964jzqk8z9j6n	cmqs8euea000464jzl4kjhf3j	LABOUR	\N	BONNET 	\N	\N	1.000	30.000	0.000	0.00	30.000	4
cmqs8euea000a64jz64ysnxq5	cmqs8euea000464jzl4kjhf3j	LABOUR	\N	DOOR RH FRT 	\N	\N	1.000	30.000	0.000	0.00	30.000	5
cmqs8euea000b64jzsmc7z9kr	cmqs8euea000464jzl4kjhf3j	LABOUR	\N	DOOR RH RR	\N	\N	1.000	30.000	0.000	0.00	30.000	6
cmqs8eueb000c64jz0oiqdq7j	cmqs8euea000464jzl4kjhf3j	LABOUR	\N	DOOR MIRROR RH 	\N	\N	1.000	5.000	0.000	0.00	5.000	7
cmqs8eueb000d64jz7j7e3biu	cmqs8euea000464jzl4kjhf3j	LABOUR	\N	HEADLIGHT 	\N	\N	1.000	5.000	0.000	0.00	5.000	8
cmqs8eueb000e64jzocs3haje	cmqs8euea000464jzl4kjhf3j	LABOUR	\N	MECHANIC WORK	\N	\N	1.000	25.000	0.000	0.00	25.000	9
cmqs8eueb000f64jz67uzssve	cmqs8euea000464jzl4kjhf3j	SPARE_PART	\N	FRONT BUMPER + BRACKETS	\N	\N	1.000	140.000	0.000	0.00	140.000	10
cmqs8eueb000g64jz5woap0ve	cmqs8euea000464jzl4kjhf3j	SPARE_PART	\N	FRONT FENDER RH + LINER 	\N	\N	1.000	70.000	0.000	0.00	70.000	11
cmqs8eueb000h64jzpz7vd57x	cmqs8euea000464jzl4kjhf3j	SPARE_PART	\N	DOOR MIRROR RH 	\N	\N	1.000	100.000	0.000	0.00	100.000	12
cmqs8eueb000i64jzzzojelyz	cmqs8euea000464jzl4kjhf3j	SPARE_PART	\N	DOOR FRT RH	\N	\N	1.000	150.000	0.000	0.00	150.000	13
cmqs8eueb000j64jz9ts3p3si	cmqs8euea000464jzl4kjhf3j	SPARE_PART	\N	HEADLIGHT 	\N	\N	1.000	140.000	0.000	0.00	140.000	14
cmqs8eueb000k64jznt8wh2z1	cmqs8euea000464jzl4kjhf3j	SPARE_PART	\N	SIDE LIGHT RH 	\N	\N	1.000	30.000	0.000	0.00	30.000	15
cmqs8eueb000l64jz6gun78qo	cmqs8euea000464jzl4kjhf3j	SPARE_PART	\N	KNUCKLE + HUB + BRGS FRT RH	\N	\N	1.000	70.000	0.000	0.00	70.000	16
cmqs8eueb000m64jz9h9crpdi	cmqs8euea000464jzl4kjhf3j	SPARE_PART	\N	SHOCK ABSORBER FRT RH	\N	\N	1.000	80.000	0.000	0.00	80.000	17
cmqs8eueb000n64jzn2glsidz	cmqs8euea000464jzl4kjhf3j	SPARE_PART	\N	SHOCK ABSORBER FRT LH 	\N	\N	1.000	80.000	0.000	0.00	80.000	18
cmqs8eueb000o64jz519chk7e	cmqs8euea000464jzl4kjhf3j	SPARE_PART	\N	TIE ROD ARM + BALL JOINT FRT RH 	\N	\N	1.000	70.000	0.000	0.00	70.000	19
cmqs8eueb000p64jzryx0rjqy	cmqs8euea000464jzl4kjhf3j	SPARE_PART	\N	LOWER ARM FRT RH 	\N	\N	1.000	70.000	0.000	0.00	70.000	20
cmqs8eueb000q64jzh4bukuga	cmqs8euea000464jzl4kjhf3j	SPARE_PART	\N	FRONT AXLE FRT RH 	\N	\N	1.000	100.000	0.000	0.00	100.000	21
cmqt9p567001e2wwog7ak6yd8	cmqt9p566001d2wwo8y1q446z	LABOUR	\N	FRONT BUMPER 	\N	\N	1.000	25.000	0.000	0.00	25.000	0
cmqt9p567001f2wwoan3gtu0x	cmqt9p566001d2wwo8y1q446z	LABOUR	\N	FRONT FENDER RH 	\N	\N	1.000	25.000	0.000	0.00	25.000	1
cmqt9p567001g2wwo5sv5ayir	cmqt9p566001d2wwo8y1q446z	LABOUR	\N	RADIATOR PANEL	\N	\N	1.000	20.000	0.000	0.00	20.000	2
cmqt9p567001h2wwom3r1gudq	cmqt9p566001d2wwo8y1q446z	LABOUR	\N	BONNET 	\N	\N	1.000	30.000	0.000	0.00	30.000	3
cmqt9p567001i2wwoi6ebe0xt	cmqt9p566001d2wwo8y1q446z	LABOUR	\N	FRONT WIND SCREEN FITTING	\N	\N	1.000	30.000	0.000	0.00	30.000	4
cmqt9p567001j2wwow7xg5h8j	cmqt9p566001d2wwo8y1q446z	LABOUR	\N	FRONT REINFORCEMENT 	\N	\N	1.000	5.000	0.000	0.00	5.000	5
cmqt9p567001k2wwol95dnp6n	cmqt9p566001d2wwo8y1q446z	LABOUR	\N	HEADLIGHT 	\N	\N	2.000	5.000	0.000	0.00	10.000	6
cmqt9p567001l2wwoxri2qmuf	cmqt9p566001d2wwo8y1q446z	LABOUR	\N	A/C GAS	\N	\N	1.000	10.000	0.000	0.00	10.000	7
cmqt9p567001m2wwo73kc8735	cmqt9p566001d2wwo8y1q446z	LABOUR	\N	MECHANIC WORK	\N	\N	1.000	30.000	0.000	0.00	30.000	8
cmqt9p567001n2wwovdrnlifl	cmqt9p566001d2wwo8y1q446z	SPARE_PART	\N	FRONT BUMPER + BRACKET	\N	\N	1.000	100.000	0.000	0.00	100.000	9
cmqt9p567001o2wwouzpvmgv7	cmqt9p566001d2wwo8y1q446z	SPARE_PART	\N	FRONT FENDER RH + LINER 	\N	\N	1.000	40.000	0.000	0.00	40.000	10
cmqt9p567001p2wwothf75ff5	cmqt9p566001d2wwo8y1q446z	SPARE_PART	\N	RADIATOR SUPPORT	\N	\N	1.000	80.000	0.000	0.00	80.000	11
cmqt9p567001q2wwolam4nbcf	cmqt9p566001d2wwo8y1q446z	SPARE_PART	\N	FRONT GRILL + MONOGRAM 	\N	\N	1.000	60.000	0.000	0.00	60.000	12
cmqt9p567001r2wwob6nclsjv	cmqt9p566001d2wwo8y1q446z	SPARE_PART	\N	BONNET + HIJUS 2	\N	\N	1.000	70.000	0.000	0.00	70.000	13
cmqt9p567001s2wwocq42av8t	cmqt9p566001d2wwo8y1q446z	SPARE_PART	\N	FRONT WIND SCREEN 	\N	\N	1.000	250.000	0.000	0.00	250.000	14
cmqt9p567001t2wwo6kbczxgn	cmqt9p566001d2wwo8y1q446z	SPARE_PART	\N	WIPER TANK 	\N	\N	1.000	40.000	0.000	0.00	40.000	15
cmqt9p567001u2wwoc60haqwh	cmqt9p566001d2wwo8y1q446z	SPARE_PART	\N	FRONT REINFORCEMENT 	\N	\N	1.000	40.000	0.000	0.00	40.000	16
cmqt9p567001v2wwonizxdv83	cmqt9p566001d2wwo8y1q446z	SPARE_PART	\N	HEADLIGHT 2	\N	\N	2.000	80.000	0.000	0.00	160.000	17
cmqt9p567001w2wwor596y4y2	cmqt9p566001d2wwo8y1q446z	SPARE_PART	\N	FRONT LINER LH	\N	\N	1.000	30.000	0.000	0.00	30.000	18
cmqt9p567001x2wwo1wds3pyv	cmqt9p566001d2wwo8y1q446z	SPARE_PART	\N	WIPER BLADE	\N	\N	1.000	10.000	0.000	0.00	10.000	19
cmqt9p567001y2wwozw1q3osk	cmqt9p566001d2wwo8y1q446z	SPARE_PART	\N	ENGINE MOUNTING 	\N	\N	1.000	90.000	0.000	0.00	90.000	20
cmqt9p567001z2wwomn624hzb	cmqt9p566001d2wwo8y1q446z	SPARE_PART	\N	RADIATOR 	\N	\N	1.000	40.000	0.000	0.00	40.000	21
cmqt9p56700202wwol162myjj	cmqt9p566001d2wwo8y1q446z	SPARE_PART	\N	RADIATOR FAN MOTOR	\N	\N	1.000	60.000	0.000	0.00	60.000	22
cmqt9p56700212wwo8ihw0dag	cmqt9p566001d2wwo8y1q446z	SPARE_PART	\N	NUMBER PLATE 	\N	\N	1.000	5.000	0.000	0.00	5.000	23
cmqt9p56700222wwogo81qop0	cmqt9p566001d2wwo8y1q446z	SPARE_PART	\N	A/C CONDENSOR 	\N	\N	1.000	80.000	0.000	0.00	80.000	24
cmqt9p56700232wwoxquz0v6r	cmqt9p566001d2wwo8y1q446z	SPARE_PART	\N	A/C COMPRESSOR 	\N	\N	1.000	120.000	0.000	0.00	120.000	25
cmqt9p56700242wwoy70y9b8p	cmqt9p566001d2wwo8y1q446z	SPARE_PART	\N	A/C EVAPORATOR 	\N	\N	1.000	80.000	0.000	0.00	80.000	26
cmqw2coeb003w2wwoh4d6rr82	cmqw2coea003v2wwo7jvxp099	LABOUR	\N	FRONT BUMPER 	\N	\N	1.000	30.000	0.000	0.00	30.000	0
cmqw2coeb003x2wwo5c9nasxl	cmqw2coea003v2wwo7jvxp099	LABOUR	\N	FRONT FENDER RH 	\N	\N	1.000	30.000	0.000	0.00	30.000	1
cmqw2coeb003y2wwocd5qoxe8	cmqw2coea003v2wwo7jvxp099	LABOUR	\N	DOOR MIRROR RH	\N	\N	1.000	5.000	0.000	0.00	5.000	2
cmqw2coeb003z2wwoey3z1yhl	cmqw2coea003v2wwo7jvxp099	LABOUR	\N	DOOR FRT RH 	\N	\N	1.000	35.000	0.000	0.00	35.000	3
cmqw2coeb00402wwokm5i98ux	cmqw2coea003v2wwo7jvxp099	SPARE_PART	\N	FRONT FENDER RH 	\N	\N	1.000	90.000	0.000	0.00	90.000	4
cmqw2coeb00412wwo3vqdszwi	cmqw2coea003v2wwo7jvxp099	SPARE_PART	\N	DOOR MIRROR RH 	\N	\N	1.000	150.000	0.000	0.00	150.000	5
cmqw2coeb00422wwoul46198e	cmqw2coea003v2wwo7jvxp099	SPARE_PART	\N	FRT DOOR GLASS RH 	\N	\N	1.000	100.000	0.000	0.00	100.000	6
cmqw2coeb00432wwo5t7xqdxh	cmqw2coea003v2wwo7jvxp099	SPARE_PART	\N	FRT DOOR CHROME MOULDING 	\N	\N	1.000	100.000	0.000	0.00	100.000	7
cmqw2coeb00442wwod2ccznzt	cmqw2coea003v2wwo7jvxp099	SPARE_PART	\N	FRT FENDER MOULDING RH 	\N	\N	1.000	80.000	0.000	0.00	80.000	8
cmqw2coeb00452wwoy7layal6	cmqw2coea003v2wwo7jvxp099	LABOUR	\N	FRT PILLAR 	\N	\N	1.000	20.000	0.000	0.00	20.000	9
cmqw3xsec005c2wwoomfjq5ck	cmqw3v2ey00532wwo5a8c71gr	LABOUR	\N	REAR BUMPER 			1.000	0.000	0.000	0.00	0.000	0
cmqw3xsec005d2wwoq0s4fz0g	cmqw3v2ey00532wwo5a8c71gr	LABOUR	\N	REAR FENDER LH 			1.000	30.000	0.000	0.00	30.000	1
cmqw3xsec005e2wwoxku8jtcp	cmqw3v2ey00532wwo5a8c71gr	SPARE_PART	\N	BUMPER MOULDING LH 			1.000	10.000	0.000	0.00	10.000	2
cmr0ror17003dsqsqz67ri3hz	cmr0ror13002usqsqoctayn61	SPARE_PART	\N	A/C CONDENSOR +RELATED	\N	\N	1.000	130.000	0.000	0.00	130.000	18
cmr0ror17003esqsq9mjvhzyb	cmr0ror13002usqsqoctayn61	SPARE_PART	\N	A/C PIPES 	\N	\N	1.000	80.000	0.000	0.00	80.000	19
cmr1mu13l003yqowuv31y9c06	cmr1mu13k003xqowugr569uo9	LABOUR	\N	FRONT BUMPER 	\N	\N	1.000	25.000	0.000	0.00	25.000	0
cmr1mu13l003zqowuwnnu353k	cmr1mu13k003xqowugr569uo9	LABOUR	\N	FRONT FENDER RH	\N	\N	1.000	25.000	0.000	0.00	25.000	1
cmr1mu13l0040qowudgyqsdoh	cmr1mu13k003xqowugr569uo9	LABOUR	\N	RADIATOR PANEL	\N	\N	1.000	20.000	0.000	0.00	20.000	2
cmr1mu13l0041qowu1xehv2pr	cmr1mu13k003xqowugr569uo9	LABOUR	\N	BONNET	\N	\N	1.000	30.000	0.000	0.00	30.000	3
cmr1mu13l0042qowu4zvuy7yw	cmr1mu13k003xqowugr569uo9	LABOUR	\N	FRONT REINFORCEMENT	\N	\N	1.000	5.000	0.000	0.00	5.000	4
cmr1mu13l0043qowuy90flg4f	cmr1mu13k003xqowugr569uo9	LABOUR	\N	A/C GAS 	\N	\N	1.000	10.000	0.000	0.00	10.000	5
cmr1mu13l0044qowu7os5eb5y	cmr1mu13k003xqowugr569uo9	SPARE_PART	\N	FRONT BUMPER + BRACKETS	\N	\N	1.000	140.000	0.000	0.00	140.000	6
cmr1mu13l0045qowucx9wp8fn	cmr1mu13k003xqowugr569uo9	SPARE_PART	\N	FRONT GRILL + MONOGRAM 	\N	\N	1.000	120.000	0.000	0.00	120.000	7
cmr1mu13l0046qowun9k7dbs4	cmr1mu13k003xqowugr569uo9	SPARE_PART	\N	BONNET + LOCK 	\N	\N	1.000	150.000	0.000	0.00	150.000	8
cmr1mu13l0047qowuk4hjgyui	cmr1mu13k003xqowugr569uo9	SPARE_PART	\N	FRONT LOWER GRILL 	\N	\N	1.000	80.000	0.000	0.00	80.000	9
cmr1mu13l0048qowue7jr6fu3	cmr1mu13k003xqowugr569uo9	SPARE_PART	\N	FRONT REINFORCEMENT 	\N	\N	1.000	130.000	0.000	0.00	130.000	10
cmr1mu13l0049qowuivafw5u7	cmr1mu13k003xqowugr569uo9	SPARE_PART	\N	ENGINE COVER RH+ LH	\N	\N	2.000	40.000	0.000	0.00	80.000	11
cmr1mu13l004aqowu95gng7xl	cmr1mu13k003xqowugr569uo9	SPARE_PART	\N	FRONT FENDER LINER COVER 	\N	\N	2.000	30.000	0.000	0.00	60.000	12
cmr1mu13l004bqowu5nvhtt4h	cmr1mu13k003xqowugr569uo9	SPARE_PART	\N	RADIATOR	\N	\N	1.000	130.000	0.000	0.00	130.000	13
cmr1mu13l004cqowu4xeiwz7j	cmr1mu13k003xqowugr569uo9	SPARE_PART	\N	BONNET HINJUS 	\N	\N	2.000	20.000	0.000	0.00	40.000	14
cmr1mu13l004dqowu9hyp4923	cmr1mu13k003xqowugr569uo9	SPARE_PART	\N	A/C CONDENSOR 	\N	\N	1.000	130.000	0.000	0.00	130.000	15
\.


--
-- Data for Name: Setting; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Setting" (key, value, "updatedAt") FROM stdin;
currency	"OMR"	2026-05-23 17:46:53.155
roundOffEnabled	true	2026-05-23 17:46:53.158
discountEnabled	true	2026-05-23 17:46:53.164
mandatoryPhotos	{"onClose": ["AFTER_REPAIR"], "onJobCard": ["FRONT", "REAR", "LEFT", "RIGHT", "PLATE", "ODOMETER"], "onDelivery": [], "onQuotation": ["FRONT", "REAR", "PLATE"], "onVehicleSave": ["FRONT", "PLATE"]}	2026-05-23 17:46:53.167
vatPercent	5	2026-06-03 08:34:07.659
company	{"gsm1": "97761666", "gsm2": "92864909", "logo": "/uploads/branding/logo-1780584705962.png", "name": "KHATH ALSAHALA LLC", "email": "", "phone": "97761666", "poBox": "6", "vatin": "OM1100287954", "address": "South Mabela - Muscat - Sultanate of Oman", "country": "Sultanate of Oman", "crNumber": "1745930", "nameArabic": "خط السهالة ش م م", "postalCode": "121", "addressArabic": "المعبيلة الجنوبية - مسقط - سلطنة عمان", "subtitleArabic": "إصلاح وسمكرة ودهان المركبات", "letterheadTopMm": 40, "hideDigitalHeader": false, "letterheadBottomMm": 30}	2026-06-15 15:16:15.93
customerPrivacy	{"showPhotos": true, "showBalance": true, "showInvoice": true, "showQuotation": true}	2026-06-16 07:46:16.582
\.


--
-- Data for Name: StickerTemplate; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."StickerTemplate" (id, name, width_mm, height_mm, layout, active) FROM stdin;
cmpin4rrn001rjvxbe8pfzqnj	Default 80x50	80	50	{"rows": ["logo", "jobNumber", "plate", "makeModel", "customer", "phone", "qr", "barcode"]}	t
\.


--
-- Data for Name: StockMovement; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."StockMovement" (id, "itemId", delta, reason, "refType", "refId", notes, "createdAt") FROM stdin;
\.


--
-- Data for Name: User; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."User" (id, email, "passwordHash", "fullName", phone, role, active, "customerId", "createdAt", "updatedAt") FROM stdin;
cmpin4rx8001sjvxb86fd2np5	admin@garage.local	$2a$10$Y7cF53ndA4L.XPG9myZ39uM/6.sM/G/dBue5lFagtaP3fMae0olu2	Garage Admin	\N	ADMIN	t	\N	2026-05-23 17:46:53.66	2026-05-23 17:46:53.66
\.


--
-- Data for Name: Vehicle; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Vehicle" (id, code, "customerId", "plateNumber", make, model, year, color, "chassisNumber", "engineNumber", odometer, "fuelLevel", "registrationExpiry", "receivedAt", "deliveredAt", status, notes, "ownerName", "ownerMobile", "createdAt", "updatedAt") FROM stdin;
cmpxtihj2006dugy9ox4yv9qy	VEH-0021	cmpxtihi20069ugy9bza7lgka	96711 B	Nissan	Navara	2016	Silver	\N	\N	170764	\N	\N	\N	\N	ACTIVE	\N	Maryam Al Rawahi	95925711	2026-06-03 08:42:03.71	2026-06-03 08:42:03.71
cmpxtih4f0057ugy9jz6brsji	VEH-0004	cmpxtih3p0055ugy97asq9m7u	21574 M	Toyota	Prado	2017	White	\N	\N	101351	\N	\N	\N	\N	ACTIVE	\N	Maryam Al Amri	92416928	2026-06-03 08:42:03.183	2026-06-03 08:42:03.183
cmpzlpcsc001ij78e3yp2rszl	VEH-0033	cmpxtigw8004gugy91q0wuv16	27 R Y	Audi	Q5	2021	Blue	WA1ZZZFY3M2128624	Nil	0	HALF	\N	\N	\N	ACTIVE	\N	Sarah Mohamed khamis al araiml	99449909	2026-06-04 14:38:59.581	2026-06-04 14:38:59.581
cmq2ghi1p006nj78exnr7lmt3	VEH-0034	cmpxtigw8004gugy91q0wuv16	38935 Y	Mazda	CX-9	2017	Silver	JM5TCAWY3H0113166	PY30649995	187704	QUARTER	\N	\N	\N	ACTIVE	\N	ZEYANA HAMOOD AL AZRI	92998919	2026-06-06 14:36:13.597	2026-06-06 14:36:13.597
cmq5d393p00atj78epi2lduow	VEH-0035	cmq5d2hn000arj78eigas2f1d	29103 M	GMC	Yukon	2018	Red	\N	\N	\N	HALF	\N	\N	\N	ACTIVE	\N	\N	\N	2026-06-08 15:24:28.501	2026-06-08 15:24:28.501
cmqdwz55l00bnj78etcakmv0z	VEH-0036	cmqdwy2lh00blj78ex9k2hmsy	34989 DD	BYD	Song	2025	White	\N	\N	\N	\N	\N	\N	\N	ACTIVE	\N	\N	\N	2026-06-14 15:03:18.489	2026-06-14 15:03:18.489
cmqf90a570003s3249papjomv	VEH-0037	cmpxtigw8004gugy91q0wuv16	68241 B	TOYOTA	FORTUNER	2018	White	MHFKU8FS3J0175515	1GRH188462	179426	QUARTER	\N	\N	\N	ACTIVE	\N	LAILA SAID SAIF SAID SAIF AL SIYABI	97883775	2026-06-15 13:27:53.179	2026-06-16 07:32:39.433
cmqgdggf9000p8wpzmv4mfh5x	VEH-0038	cmpxtigw8004gugy91q0wuv16	34782 R	Honda	Civic	2018	Silver	19XFC2676KE450148	K20C2414455	84474	FULL	\N	\N	\N	ACTIVE	\N	Shatha Khalaf Ali Al Hilali	99575464	2026-06-16 08:20:12.453	2026-06-16 08:20:53.542
cmqgdulpz002l8wpzr15q1icy	VEH-0039	cmpxtigw8004gugy91q0wuv16	13224 W	GMC	Sierra	2016	Red	3GTU29EC2GG142407	TGG142407	203338	EMPTY	\N	\N	\N	ACTIVE	\N	Sultan Habsi	93119300	2026-06-16 08:31:12.503	2026-06-16 08:31:12.503
cmqge81fo004v8wpz4g53bxvu	VEH-0040	cmpxtigw8004gugy91q0wuv16	9996 H S	Toyota	Avalon	2016	White	4T1BK1EB9GU210744	2GR7825060	307011	HALF	\N	\N	\N	ACTIVE	\N	Khalil Ibrahim Said Al Zadjali	93221180	2026-06-16 08:41:39.396	2026-06-16 08:41:39.396
cmqi1mu1n00ci8wpzy0wkp3ik	VEH-0042	cmpxtigw8004gugy91q0wuv16	27 R Y	Audi	Q5	2021	Blue	WA1ZZZFY3M2128624	DGK009354	115901	QUARTER	\N	\N	\N	ACTIVE	\N	Sarah Mohamed Khamis Al Araimi	99449909	2026-06-17 12:24:47.003	2026-06-17 12:24:47.003
cmqi2y6ip00ea8wpz6wjluqbq	VEH-0043	cmpxtigw8004gugy91q0wuv16	38935 Y	Mazda	CX-9	2017	Silver	JM5TCAWY3H0113166	PY30649995	187822	EMPTY	\N	\N	\N	ACTIVE	\N	Zeyana Hamood Al Azri	92998919	2026-06-17 13:01:35.97	2026-06-17 13:03:56.134
cmqho4to7009c8wpzpblrgfqx	VEH-0041	cmpxtigw8004gugy91q0wuv16	21465 R	Dodge	RAM 1500	2014	Red	1C6RR7NT9ES167369	6263311577	7792741	HALF	\N	\N	\N	ACTIVE	\N	Hussam Salim Fankhar Alshanfari	92050500	2026-06-17 06:06:51.703	2026-06-17 20:48:51.318
cmqj19t6q00g08wpzqf0w4xlx	VEH-0044	cmpxtigw8004gugy91q0wuv16	9505 K A	Nissan	Sentra	2018	White	MNTBB7A98J6057630	HR16924024c	331814	QUARTER	\N	\N	\N	ACTIVE	\N	Samir Mohamed Ahmed Al Bulushi	93322729	2026-06-18 05:02:25.524	2026-06-18 05:02:25.524
cmqj3q0ks00il8wpz0a2whqus	VEH-0045	cmqj3nhap00ij8wpz6a4cidlw	6286 TA	MG	MG5	2025	White	\N	\N	\N	\N	\N	\N	\N	ACTIVE	\N	\N	\N	2026-06-18 06:11:00.845	2026-06-18 06:11:00.845
cmqozomti001vtl6gvbh4zzxa	VEH-0048	cmpxtigw8004gugy91q0wuv16	6262 S S	Toyota	Land Cruiser	2022	White	JTMABBBJ2N4003174	V35A0361280	165074	QUARTER	\N	\N	\N	ACTIVE	\N	Sulaiman Salim Mohammed Al Aisari	99887784	2026-06-22 09:04:34.95	2026-06-22 09:04:34.95
cmqp6vaei0003vz4htp1wbdji	VEH-0049	cmpxtigw8004gugy91q0wuv16	809 R Y	Nissan	Altima	2019	Grey	1N4BL4DW5KO172358	Nil	205485	QUARTER	\N	\N	\N	ACTIVE	\N	Ahmed Mubarak Juma Al zadjali	99855588	2026-06-22 12:25:42.762	2026-06-22 12:25:42.762
cmqoz300x0003tl6gwypx4hy6	VEH-0047	cmpxtigw8004gugy91q0wuv16	50178 H	MG	HS	2023	White	LSJA24W91PN059453	20L4E7KSN9280102	96656	QUARTER	\N	\N	\N	ACTIVE	\N	Ahmed Issa Khamis Al Harthi	92420901	2026-06-22 08:47:45.634	2026-06-23 15:32:08.287
cmqrlsu4t005mvz4hg67zm6z2	VEH-0051	cmpxtigw8004gugy91q0wuv16	53527 Y	Toyota	Land Cruiser	2021	White	JTMHY05J5M4098101	ON	118640	QUARTER	\N	\N	\N	ACTIVE	\N	Zakariya Yahya Abdulla Al Rawahi	99467295	2026-06-24 04:59:14.957	2026-06-24 04:59:14.957
cmqrlc60z003jvz4hz9siycxv	VEH-0050	cmpxtigw8004gugy91q0wuv16	7883 R W	Toyota	Corolla	2011	White	2T1BU4EE1BC632605	Nil	260084	EMPTY	\N	\N	\N	ACTIVE	\N	KHALID NASSER SALIM AL KHUDHAIRI	7883 RW	2026-06-24 04:46:17.219	2026-06-24 05:29:13.424
cmqw3rlu9004w2wwo4mt9oo58	VEH-0052	cmqw3q9y4004u2wwoqzlwtrrj	25667 BB	Toyota	Camry	2018	Grey	NIL	NIL	\N		\N	\N	\N	ACTIVE	\N	\N	\N	2026-06-27 08:33:15.345	2026-06-27 08:33:15.345
cmqxe8jwk005h2wwocolt1h49	VEH-0053	cmqxe7bn9005f2wwoe2rfl1dp	2/50	Toyota	Corolla	\N	\N	\N	\N	\N	\N	\N	\N	\N	ACTIVE	\N	\N	\N	2026-06-28 06:14:08.324	2026-06-28 06:14:08.324
cmqnrnovw003ih4cvsz7t6u1v	VEH-0046	cmpxtigw8004gugy91q0wuv16	52605 D D	Toyota	Corolla	2015	White	2T1BURHE5FC399908	Nil	384965	QUARTER	\N	\N	\N	ACTIVE	\N	Nasser Mohammed Nasser	97719378	2026-06-21 12:32:07.868	2026-06-28 07:15:10.822
cmqxju2qn005p2wwobm7dz5cn	VEH-0054	cmpxtigw8004gugy91q0wuv16	668 R H	Changan	Alsvin	2025	White	LS5A2ASE9SD921087	R3CT525579	33047	HALF	\N	\N	\N	ACTIVE	\N	Kamar Hashim HASSAN	95278779	2026-06-28 08:50:50.591	2026-06-28 12:39:51.285
cmr0r42zw000dsqsq88gba0lm	VEH-0055	cmpxtigw8004gugy91q0wuv16	9772 MS	Toyota	Hiace	2023	White	JTFHX02P6P0128379	2TR2474466	127085	HALF	\N	\N	\N	ACTIVE	\N	THE SHINING SPACE TRAD	99596366	2026-06-30 14:37:53.295	2026-06-30 14:37:53.295
cmr1lw25o001uqowu3xg619e3	VEH-0056	cmpxtigw8004gugy91q0wuv16	71981 W	Lexus	ES	2010	White	JTHBK1EG9A2368096	Nil	178301	EMPTY	\N	\N	\N	ACTIVE	\N	Mohamed Nassir Mohamed Al Abri	96525322	2026-07-01 04:59:27.083	2026-07-01 05:17:55.985
\.


--
-- Data for Name: VehiclePhoto; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."VehiclePhoto" (id, "vehicleId", "jobCardId", category, "fileUrl", "previewUrl", "fileName", notes, "uploadedById", "createdAt") FROM stdin;
cmpxuhmui00016jez84gvq04f	cmpxtihj2006dugy9ox4yv9qy	\N	FRONT	/uploads/vehicles/cmpl93sxm006merlzbggglu44/1779716290516-BEFORE_REPAIR.jpg	/uploads/vehicles/cmpl93sxm006merlzbggglu44/1779716290516-BEFORE_REPAIR.jpg	test.jpg	\N	\N	2026-06-03 09:09:23.562
cmpxuhmum00036jezwaolj3gn	cmpxtihj2006dugy9ox4yv9qy	\N	REAR	/uploads/vehicles/cmpl93sxm006merlzbggglu44/1779716290755-BEFORE_REPAIR.jpg	/uploads/vehicles/cmpl93sxm006merlzbggglu44/1779716290755-BEFORE_REPAIR.jpg	test.jpg	\N	\N	2026-06-03 09:09:23.567
cmq1zzfu2004ej78efnjtsr8p	cmpzlpcsc001ij78e3yp2rszl	\N	FRONT	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728857063-FRONT.jpg	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728857063-FRONT-prev.jpg	WhatsApp Image 2026-05-21 at 11.54.43 AM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 06:54:17.066
cmq1zzgww004gj78evy0krqyo	cmpzlpcsc001ij78e3yp2rszl	\N	FRONT	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728858463-FRONT.jpg	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728858463-FRONT-prev.jpg	WhatsApp Image 2026-05-21 at 11.54.44 AM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 06:54:18.465
cmq1zzhs1004ij78er4ukm37j	cmpzlpcsc001ij78e3yp2rszl	\N	FRONT	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728859583-FRONT.jpg	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728859583-FRONT-prev.jpg	WhatsApp Image 2026-05-21 at 11.54.44 AM (2).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 06:54:19.586
cmq1zzirx004kj78eeiikb22z	cmpzlpcsc001ij78e3yp2rszl	\N	FRONT	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728860875-FRONT.jpg	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728860875-FRONT-prev.jpg	WhatsApp Image 2026-05-21 at 11.54.44 AM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 06:54:20.877
cmq1zzjkh004mj78ev73ev1sz	cmpzlpcsc001ij78e3yp2rszl	\N	FRONT	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728861903-FRONT.jpg	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728861903-FRONT-prev.jpg	WhatsApp Image 2026-05-21 at 11.54.45 AM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 06:54:21.906
cmq1zzk6p004oj78e4zo1t3cj	cmpzlpcsc001ij78e3yp2rszl	\N	FRONT	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728862703-FRONT.jpg	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728862703-FRONT-prev.jpg	WhatsApp Image 2026-05-21 at 11.54.45 AM (2).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 06:54:22.705
cmq1zzkq3004qj78exoeqvcux	cmpzlpcsc001ij78e3yp2rszl	\N	FRONT	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728863401-FRONT.jpg	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728863401-FRONT-prev.jpg	WhatsApp Image 2026-05-21 at 11.54.45 AM (3).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 06:54:23.404
cmq1zzl69004sj78e23ubpe5a	cmpzlpcsc001ij78e3yp2rszl	\N	FRONT	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728863983-FRONT.jpg	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728863983-FRONT-prev.jpg	WhatsApp Image 2026-05-21 at 11.54.45 AM (4).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 06:54:23.986
cmq1zzllx004uj78e5jxzk0du	cmpzlpcsc001ij78e3yp2rszl	\N	FRONT	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728864548-FRONT.jpg	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728864548-FRONT-prev.jpg	WhatsApp Image 2026-05-21 at 11.54.45 AM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 06:54:24.55
cmq1zzlz8004wj78ed18njsmh	cmpzlpcsc001ij78e3yp2rszl	\N	FRONT	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728865026-FRONT.jpg	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728865026-FRONT-prev.jpg	WhatsApp Image 2026-05-21 at 11.54.46 AM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 06:54:25.028
cmq1zzmfv004yj78ezfzppjjp	cmpzlpcsc001ij78e3yp2rszl	\N	FRONT	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728865624-FRONT.jpg	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728865624-FRONT-prev.jpg	WhatsApp Image 2026-05-21 at 11.54.46 AM (2).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 06:54:25.627
cmq1zzmr30050j78enshtogao	cmpzlpcsc001ij78e3yp2rszl	\N	FRONT	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728866030-FRONT.jpg	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728866030-FRONT-prev.jpg	WhatsApp Image 2026-05-21 at 11.54.46 AM (3).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 06:54:26.032
cmq1zzncw0052j78edz0olyvv	cmpzlpcsc001ij78e3yp2rszl	\N	FRONT	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728866814-FRONT.jpg	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728866814-FRONT-prev.jpg	WhatsApp Image 2026-05-21 at 11.54.46 AM (4).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 06:54:26.816
cmq1zznqp0054j78e740j290m	cmpzlpcsc001ij78e3yp2rszl	\N	FRONT	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728867311-FRONT.jpg	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728867311-FRONT-prev.jpg	WhatsApp Image 2026-05-21 at 11.54.46 AM (5).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 06:54:27.313
cmq1zzo2c0056j78e8wq4gn5v	cmpzlpcsc001ij78e3yp2rszl	\N	FRONT	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728867730-FRONT.jpg	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728867730-FRONT-prev.jpg	WhatsApp Image 2026-05-21 at 11.54.46 AM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 06:54:27.732
cmq1zzogd0058j78e7gz20df3	cmpzlpcsc001ij78e3yp2rszl	\N	FRONT	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728868235-FRONT.jpg	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728868235-FRONT-prev.jpg	WhatsApp Image 2026-05-21 at 11.54.47 AM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 06:54:28.237
cmq1zzorw005aj78e6zi87mev	cmpzlpcsc001ij78e3yp2rszl	\N	FRONT	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728868651-FRONT.jpg	/uploads/vehicles/cmpzlpcsc001ij78e3yp2rszl/1780728868651-FRONT-prev.jpg	WhatsApp Image 2026-05-21 at 11.54.47 AM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 06:54:28.653
cmq2gkm0x006pj78eppq9cwnx	cmq2ghi1p006nj78exnr7lmt3	\N	BEFORE_REPAIR	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756718718-BEFORE_REPAIR.jpg	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756718718-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-06 at 5.46.05 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 14:38:38.721
cmq2gkms3006rj78ekv4lpidi	cmq2ghi1p006nj78exnr7lmt3	\N	BEFORE_REPAIR	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756719697-BEFORE_REPAIR.jpg	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756719697-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-06 at 5.46.06 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 14:38:39.7
cmq2gkn45006tj78emwd1p4gp	cmq2ghi1p006nj78exnr7lmt3	\N	BEFORE_REPAIR	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756720131-BEFORE_REPAIR.jpg	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756720131-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-06 at 5.46.07 PM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 14:38:40.133
cmq2gknh4006vj78eh62tdfr1	cmq2ghi1p006nj78exnr7lmt3	\N	BEFORE_REPAIR	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756720598-BEFORE_REPAIR.jpg	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756720598-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-06 at 5.46.07 PM (2).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 14:38:40.6
cmq2gknnc006xj78e86eqv485	cmq2ghi1p006nj78exnr7lmt3	\N	BEFORE_REPAIR	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756720822-BEFORE_REPAIR.jpg	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756720822-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-06 at 5.46.07 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 14:38:40.824
cmq2gknvb006zj78esho4wo70	cmq2ghi1p006nj78exnr7lmt3	\N	BEFORE_REPAIR	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756721109-BEFORE_REPAIR.jpg	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756721109-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-06 at 5.46.08 PM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 14:38:41.112
cmq2gko8t0071j78erdgbdtd5	cmq2ghi1p006nj78exnr7lmt3	\N	BEFORE_REPAIR	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756721595-BEFORE_REPAIR.jpg	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756721595-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-06 at 5.46.08 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 14:38:41.597
cmq2gkofw0073j78ebr3rq6tq	cmq2ghi1p006nj78exnr7lmt3	\N	BEFORE_REPAIR	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756721850-BEFORE_REPAIR.jpg	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756721850-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-06 at 5.46.10 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 14:38:41.852
cmq2gkoob0075j78eyhlw8epn	cmq2ghi1p006nj78exnr7lmt3	\N	BEFORE_REPAIR	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756722153-BEFORE_REPAIR.jpg	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756722153-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-06 at 5.46.11 PM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 14:38:42.155
cmq2gkozv0077j78eis1y2q3i	cmq2ghi1p006nj78exnr7lmt3	\N	BEFORE_REPAIR	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756722570-BEFORE_REPAIR.jpg	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756722570-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-06 at 5.46.11 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 14:38:42.571
cmq2gkphx0079j78e38l6vhe6	cmq2ghi1p006nj78exnr7lmt3	\N	BEFORE_REPAIR	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756723219-BEFORE_REPAIR.jpg	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756723219-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-06 at 5.46.13 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 14:38:43.221
cmq2gkpn4007bj78ei8t8qla1	cmq2ghi1p006nj78exnr7lmt3	\N	BEFORE_REPAIR	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756723406-BEFORE_REPAIR.jpg	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756723406-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-06 at 5.46.14 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 14:38:43.409
cmq2gkpsf007dj78enslw8rw2	cmq2ghi1p006nj78exnr7lmt3	\N	BEFORE_REPAIR	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756723597-BEFORE_REPAIR.jpg	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756723597-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-06 at 5.46.18 PM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 14:38:43.599
cmq2gkpxn007fj78epztuyv0c	cmq2ghi1p006nj78exnr7lmt3	\N	BEFORE_REPAIR	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756723785-BEFORE_REPAIR.jpg	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756723785-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-06 at 5.46.18 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 14:38:43.787
cmq2gkq83007hj78e5ms85knd	cmq2ghi1p006nj78exnr7lmt3	\N	BEFORE_REPAIR	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756724114-BEFORE_REPAIR.jpg	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756724114-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-06 at 5.46.19 PM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 14:38:44.163
cmq2gkqow007jj78e8oelcomt	cmq2ghi1p006nj78exnr7lmt3	\N	BEFORE_REPAIR	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756724766-BEFORE_REPAIR.jpg	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756724766-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-06 at 5.46.19 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 14:38:44.768
cmq2gkqvj007lj78ev052chlv	cmq2ghi1p006nj78exnr7lmt3	\N	BEFORE_REPAIR	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756725005-BEFORE_REPAIR.jpg	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756725005-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-06 at 5.46.20 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 14:38:45.007
cmq2gkr1m007nj78ent5n3xwk	cmq2ghi1p006nj78exnr7lmt3	\N	BEFORE_REPAIR	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756725224-BEFORE_REPAIR.jpg	/uploads/vehicles/cmq2ghi1p006nj78exnr7lmt3/1780756725224-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-06 at 5.46.21 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-06 14:38:45.226
cmqgdivr500118wpzf2fd8mtx	cmqgdggf9000p8wpzmv4mfh5x	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598125630-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598125630-BEFORE_REPAIR-prev.jpg	IMG20260608082115.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:22:05.633
cmqf96zuv001hs3243f8h6he8	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530386438-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530386438-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.16 AM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:06.44
cmqf9700l001js324eg1wvd7k	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530386643-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530386643-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.17 AM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:06.645
cmqf9705t001ls324f6vqhk96	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530386831-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530386831-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.17 AM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:06.833
cmqf970b2001ns3247n7jyhhk	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530387020-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530387020-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.18 AM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:07.022
cmqf970g5001ps324jntn1ory	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530387204-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530387204-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.19 AM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:07.205
cmqf970lp001rs324zrnayh8o	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530387403-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530387403-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.20 AM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:07.406
cmqf970s0001ts3243655yxdq	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530387630-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530387630-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.21 AM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:07.632
cmqf970zf001vs3246pbv85ty	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530387897-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530387897-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.21 AM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:07.899
cmqf9715x001xs324wzhzj5sg	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530388131-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530388131-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.22 AM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:08.133
cmqf971b0001zs324c677wjlm	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530388314-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530388314-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.22 AM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:08.316
cmqf971fw0021s324mm03gnzx	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530388489-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530388489-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.23 AM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:08.493
cmqf971kv0023s3241bpuai4l	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530388669-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530388669-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.23 AM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:08.671
cmqf971q10025s3248fmzz7yg	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530388855-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530388855-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.24 AM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:08.857
cmqf971vh0027s324eorcszji	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530389051-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530389051-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.24 AM (2).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:09.053
cmqf9723s0029s324dhz5ilz7	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530389350-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530389350-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.24 AM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:09.352
cmqf9729k002bs324jzzargqb	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530389558-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530389558-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.25 AM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:09.56
cmqf972fu002ds324ipbcbgu9	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530389784-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530389784-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.25 AM (2).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:09.786
cmqf972ly002fs324xy1raptw	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530390005-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530390005-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.25 AM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:10.007
cmqf972rp002hs3242dwlkjbn	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530390211-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530390211-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.26 AM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:10.214
cmqf972xr002js3243stz5eie	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530390429-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530390429-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.26 AM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:10.432
cmqf97342002ls324m45rzrm2	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530390657-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530390657-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.27 AM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:10.659
cmqf9739a002ns324fc9nuq6y	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530390845-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530390845-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.27 AM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:10.847
cmqf973fc002ps324mtgubck8	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530391062-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530391062-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.28 AM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:11.065
cmqf973l3002rs324mxs2qyqz	cmqf90a570003s3249papjomv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530391268-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530391268-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-03 at 10.26.28 AM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:33:11.271
cmqf995rr002ts3244jz3r6l3	cmqf90a570003s3249papjomv	\N	AFTER_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530487413-AFTER_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530487413-AFTER_REPAIR-prev.jpg	WhatsApp Image 2026-06-11 at 6.18.29 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:34:47.415
cmqf9968b002vs324qenk8apb	cmqf90a570003s3249papjomv	\N	AFTER_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530488009-AFTER_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530488009-AFTER_REPAIR-prev.jpg	WhatsApp Image 2026-06-11 at 6.18.30 PM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:34:48.011
cmqf996kw002xs324naqyh9wd	cmqf90a570003s3249papjomv	\N	AFTER_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530488462-AFTER_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530488462-AFTER_REPAIR-prev.jpg	WhatsApp Image 2026-06-11 at 6.18.30 PM (2).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:34:48.464
cmqf996y3002zs324tz2b57py	cmqf90a570003s3249papjomv	\N	AFTER_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530488936-AFTER_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530488936-AFTER_REPAIR-prev.jpg	WhatsApp Image 2026-06-11 at 6.18.30 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:34:48.939
cmqf9977y0031s324d6to3uox	cmqf90a570003s3249papjomv	\N	AFTER_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530489293-AFTER_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530489293-AFTER_REPAIR-prev.jpg	WhatsApp Image 2026-06-11 at 6.18.31 PM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:34:49.295
cmqf997j10033s324iywxh3lh	cmqf90a570003s3249papjomv	\N	AFTER_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530489689-AFTER_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530489689-AFTER_REPAIR-prev.jpg	WhatsApp Image 2026-06-11 at 6.18.31 PM (2).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:34:49.693
cmqf997w20035s3244qu7yjr8	cmqf90a570003s3249papjomv	\N	AFTER_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530490161-AFTER_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530490161-AFTER_REPAIR-prev.jpg	WhatsApp Image 2026-06-11 at 6.18.31 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:34:50.163
cmqf998620037s324vrfludet	cmqf90a570003s3249papjomv	\N	AFTER_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530490520-AFTER_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530490520-AFTER_REPAIR-prev.jpg	WhatsApp Image 2026-06-11 at 6.18.32 PM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:34:50.522
cmqf998hi0039s324sthvlyeb	cmqf90a570003s3249papjomv	\N	AFTER_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530490933-AFTER_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530490933-AFTER_REPAIR-prev.jpg	WhatsApp Image 2026-06-11 at 6.18.32 PM (2).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:34:50.935
cmqf998r8003bs324y5nwqufm	cmqf90a570003s3249papjomv	\N	AFTER_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530491283-AFTER_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530491283-AFTER_REPAIR-prev.jpg	WhatsApp Image 2026-06-11 at 6.18.32 PM (3).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:34:51.285
cmqf99918003ds3241z4ivksu	cmqf90a570003s3249papjomv	\N	AFTER_REPAIR	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530491642-AFTER_REPAIR.jpg	/uploads/vehicles/cmqf90a570003s3249papjomv/1781530491642-AFTER_REPAIR-prev.jpg	WhatsApp Image 2026-06-11 at 6.18.32 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-15 13:34:51.644
cmqgcmw3x000b8wpzdb5nk76k	cmqdwz55l00bnj78etcakmv0z	\N	BEFORE_REPAIR	/uploads/vehicles/cmqdwz55l00bnj78etcakmv0z/1781596633098-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqdwz55l00bnj78etcakmv0z/1781596633098-BEFORE_REPAIR-prev.jpg	20260608_191723.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 07:57:13.102
cmqgcmwnz000d8wpzu3flrrs5	cmqdwz55l00bnj78etcakmv0z	\N	BEFORE_REPAIR	/uploads/vehicles/cmqdwz55l00bnj78etcakmv0z/1781596633820-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqdwz55l00bnj78etcakmv0z/1781596633820-BEFORE_REPAIR-prev.jpg	20260608_191719.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 07:57:13.824
cmqgcmx63000f8wpzfohyurb9	cmqdwz55l00bnj78etcakmv0z	\N	BEFORE_REPAIR	/uploads/vehicles/cmqdwz55l00bnj78etcakmv0z/1781596634471-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqdwz55l00bnj78etcakmv0z/1781596634471-BEFORE_REPAIR-prev.jpg	20260608_191714.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 07:57:14.475
cmqgcmxm0000h8wpzqb8irepo	cmqdwz55l00bnj78etcakmv0z	\N	BEFORE_REPAIR	/uploads/vehicles/cmqdwz55l00bnj78etcakmv0z/1781596635044-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqdwz55l00bnj78etcakmv0z/1781596635044-BEFORE_REPAIR-prev.jpg	20260608_191654.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 07:57:15.048
cmqgcmxzo000j8wpz6g49aifo	cmqdwz55l00bnj78etcakmv0z	\N	BEFORE_REPAIR	/uploads/vehicles/cmqdwz55l00bnj78etcakmv0z/1781596635537-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqdwz55l00bnj78etcakmv0z/1781596635537-BEFORE_REPAIR-prev.jpg	20260608_191645.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 07:57:15.54
cmqgdismh000r8wpzuc2wwxzj	cmqgdggf9000p8wpzmv4mfh5x	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598121574-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598121574-BEFORE_REPAIR-prev.jpg	IMG20260608084809.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:22:01.577
cmqgditbt000t8wpznyngmp08	cmqgdggf9000p8wpzmv4mfh5x	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598122486-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598122486-BEFORE_REPAIR-prev.jpg	IMG20260608084749.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:22:02.489
cmqgdiu0n000v8wpz57sgxl1p	cmqgdggf9000p8wpzmv4mfh5x	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598123379-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598123379-BEFORE_REPAIR-prev.jpg	IMG20260608084718.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:22:03.383
cmqgdiuj4000x8wpzsg2kj0pf	cmqgdggf9000p8wpzmv4mfh5x	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598124045-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598124045-BEFORE_REPAIR-prev.jpg	IMG20260608082155.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:22:04.049
cmqgdiv4u000z8wpz0bn49nqx	cmqgdggf9000p8wpzmv4mfh5x	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598124827-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598124827-BEFORE_REPAIR-prev.jpg	IMG20260608082133.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:22:04.83
cmqgdiw8p00138wpzqatdrds8	cmqgdggf9000p8wpzmv4mfh5x	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598126261-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598126261-BEFORE_REPAIR-prev.jpg	IMG20260608082105.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:22:06.266
cmqgdiwrf00158wpzunc8wddc	cmqgdggf9000p8wpzmv4mfh5x	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598126914-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598126914-BEFORE_REPAIR-prev.jpg	IMG20260608082053.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:22:06.939
cmqgdixbf00178wpzrrd0ncfn	cmqgdggf9000p8wpzmv4mfh5x	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598127656-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598127656-BEFORE_REPAIR-prev.jpg	IMG20260608082050.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:22:07.66
cmqgdixsp00198wpz2s7vxhb4	cmqgdggf9000p8wpzmv4mfh5x	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598128279-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598128279-BEFORE_REPAIR-prev.jpg	IMG20260608082043.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:22:08.282
cmqgdiya6001b8wpzy2onhnl4	cmqgdggf9000p8wpzmv4mfh5x	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598128907-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598128907-BEFORE_REPAIR-prev.jpg	IMG20260608082036.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:22:08.911
cmqgdiyyb001d8wpzaa3xpifh	cmqgdggf9000p8wpzmv4mfh5x	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598129776-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598129776-BEFORE_REPAIR-prev.jpg	IMG20260608082015.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:22:09.779
cmqgdizlg001f8wpzw1bmbtle	cmqgdggf9000p8wpzmv4mfh5x	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598130609-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598130609-BEFORE_REPAIR-prev.jpg	IMG20260608082006.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:22:10.613
cmqgdj06t001h8wpz6fdptrlg	cmqgdggf9000p8wpzmv4mfh5x	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598131378-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598131378-BEFORE_REPAIR-prev.jpg	IMG20260608082001.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:22:11.381
cmqgdj0pj001j8wpzgb6ybv8w	cmqgdggf9000p8wpzmv4mfh5x	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598132051-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598132051-BEFORE_REPAIR-prev.jpg	IMG20260608081949.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:22:12.056
cmqgdj19l001l8wpz440i47i4	cmqgdggf9000p8wpzmv4mfh5x	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598132774-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598132774-BEFORE_REPAIR-prev.jpg	IMG20260608081938.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:22:12.778
cmqgdj1x7001n8wpznq5eiofd	cmqgdggf9000p8wpzmv4mfh5x	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598133624-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598133624-BEFORE_REPAIR-prev.jpg	IMG20260608081928.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:22:13.628
cmqgdj2gu001p8wpzkcxlq7e1	cmqgdggf9000p8wpzmv4mfh5x	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598134330-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598134330-BEFORE_REPAIR-prev.jpg	IMG20260608081920.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:22:14.334
cmqgdj2zs001r8wpzy2qjuvqz	cmqgdggf9000p8wpzmv4mfh5x	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598134978-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598134978-BEFORE_REPAIR-prev.jpg	IMG20260608081909.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:22:15.017
cmqgdj3lb001t8wpzmfdfvx8n	cmqgdggf9000p8wpzmv4mfh5x	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598135787-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598135787-BEFORE_REPAIR-prev.jpg	IMG20260608081902.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:22:15.792
cmqgdj46y001v8wpzmjy37gxa	cmqgdggf9000p8wpzmv4mfh5x	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598136566-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598136566-BEFORE_REPAIR-prev.jpg	IMG20260608081834.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:22:16.57
cmqgdkrvs001x8wpzbvxqoz7h	cmqgdggf9000p8wpzmv4mfh5x	\N	AFTER_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598213924-AFTER_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598213924-AFTER_REPAIR-prev.jpg	IMG20260616120606.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:23:33.928
cmqgdksec001z8wpz0sn89b1e	cmqgdggf9000p8wpzmv4mfh5x	\N	AFTER_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598214593-AFTER_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598214593-AFTER_REPAIR-prev.jpg	IMG20260616120554.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:23:34.596
cmqgdksun00218wpz83yxe9wh	cmqgdggf9000p8wpzmv4mfh5x	\N	AFTER_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598215180-AFTER_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598215180-AFTER_REPAIR-prev.jpg	IMG20260616120549.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:23:35.184
cmqgdktdz00238wpz6jyruusa	cmqgdggf9000p8wpzmv4mfh5x	\N	AFTER_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598215843-AFTER_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598215843-AFTER_REPAIR-prev.jpg	IMG20260616120543.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:23:35.879
cmqgdktuc00258wpza1y96ist	cmqgdggf9000p8wpzmv4mfh5x	\N	AFTER_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598216465-AFTER_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598216465-AFTER_REPAIR-prev.jpg	IMG20260616120539.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:23:36.468
cmqgdkur800278wpzq538qj1c	cmqgdggf9000p8wpzmv4mfh5x	\N	AFTER_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598217649-AFTER_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598217649-AFTER_REPAIR-prev.jpg	IMG20260616120527.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:23:37.653
cmqgdkvgh00298wpzmgq1t1es	cmqgdggf9000p8wpzmv4mfh5x	\N	AFTER_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598218558-AFTER_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598218558-AFTER_REPAIR-prev.jpg	IMG20260616120515.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:23:38.561
cmqgdkw7a002b8wpzru0ui1vu	cmqgdggf9000p8wpzmv4mfh5x	\N	AFTER_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598219483-AFTER_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598219483-AFTER_REPAIR-prev.jpg	IMG20260616120507.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:23:39.527
cmqgdkwud002d8wpzsitg2tly	cmqgdggf9000p8wpzmv4mfh5x	\N	AFTER_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598220352-AFTER_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598220352-AFTER_REPAIR-prev.jpg	IMG20260616120501.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:23:40.357
cmqgdkxgp002f8wpzazn751vi	cmqgdggf9000p8wpzmv4mfh5x	\N	AFTER_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598221157-AFTER_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598221157-AFTER_REPAIR-prev.jpg	IMG20260616120456.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:23:41.161
cmqgdky2g002h8wpz2awk2f8i	cmqgdggf9000p8wpzmv4mfh5x	\N	AFTER_REPAIR	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598221915-AFTER_REPAIR.jpg	/uploads/vehicles/cmqgdggf9000p8wpzmv4mfh5x/1781598221915-AFTER_REPAIR-prev.jpg	IMG20260616115635.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:23:41.944
cmqgdxfv9002n8wpz0da4m8rk	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598804882-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598804882-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.03 (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:24.885
cmqgdxg3b002p8wpzrh5xmeet	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598805174-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598805174-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.03.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:25.176
cmqgdxg9o002r8wpzep0o6v07	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598805402-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598805402-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.04 (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:25.405
cmqgdxgff002t8wpz8h7ehuwn	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598805609-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598805609-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.04 (2).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:25.611
cmqgdxgm3002v8wpz3oo7mh34	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598805848-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598805848-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.04.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:25.851
cmqgdxgt3002x8wpzfe0ibndi	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598806101-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598806101-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.05.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:26.103
cmqgdxgyf002z8wpzar88uvey	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598806293-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598806293-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.06 (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:26.296
cmqgdxh4600318wpzxuf3i3co	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598806500-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598806500-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.06 (2).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:26.502
cmqgdxh9n00338wpzx6ivlyml	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598806697-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598806697-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.06 (3).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:26.7
cmqgdxhfk00358wpz5i7jht3q	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598806909-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598806909-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.06 (4).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:26.912
cmqgdxhl800378wpzjy1ip7s8	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598807114-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598807114-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.06.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:27.116
cmqgdxhr100398wpzi7z9gr45	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598807323-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598807323-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.07 (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:27.326
cmqgdxhx6003b8wpz5z0nvvyz	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598807545-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598807545-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.07 (2).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:27.547
cmqgdxi38003d8wpzzdamfmli	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598807762-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598807762-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.07 (3).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:27.764
cmqgdxid0003f8wpzj7gojrek	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598808113-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598808113-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.07 (4).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:28.116
cmqgdxijp003h8wpzhcc541q0	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598808355-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598808355-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.07 (5).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:28.358
cmqgdxipq003j8wpzhk5xnbe7	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598808573-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598808573-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.07.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:28.575
cmqgdxivn003l8wpzsrw9j0mh	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598808785-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598808785-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.08 (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:28.787
cmqgdxj13003n8wpzti5iav1u	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598808982-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598808982-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.08 (2).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:28.984
cmqgdxj78003p8wpzthtdubwa	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598809202-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598809202-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.08 (3).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:29.204
cmqgdxjdq003r8wpz26rvvasp	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598809436-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598809436-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.08 (4).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:29.438
cmqgdxjjw003t8wpzfuwda7sf	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598809658-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598809658-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.08 (5).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:29.66
cmqgdxjq8003v8wpzaq2dcw4z	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598809886-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598809886-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.08.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:29.888
cmqgdxjx1003x8wpzvwxhscmp	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598810131-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598810131-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.09 (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:30.134
cmqgdxk30003z8wpzjkoplgn7	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598810346-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598810346-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.09 (2).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:30.349
cmqgdxk9o00418wpzjw41s0qk	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598810586-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598810586-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.09 (3).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:30.588
cmqgdxkfl00438wpzagfcad2h	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598810799-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598810799-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.09 (4).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:30.801
cmqgdxkmb00458wpza2iu4sqc	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598811040-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598811040-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.09 (5).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:31.043
cmqgdxksy00478wpz28eauidw	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598811280-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598811280-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.09.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:31.283
cmqgdxl0600498wpzlc85wtv8	cmqgdulpz002l8wpzr15q1icy	\N	BEFORE_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598811540-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598811540-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-04-09 at 09.43.10.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:33:31.542
cmqgdyhg9004b8wpz31jeyaco	cmqgdulpz002l8wpzr15q1icy	\N	AFTER_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598853589-AFTER_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598853589-AFTER_REPAIR-prev.jpg	IMG20260615095445.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:34:13.593
cmqgdyi0k004d8wpz6nmcfmv7	cmqgdulpz002l8wpzr15q1icy	\N	AFTER_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598854321-AFTER_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598854321-AFTER_REPAIR-prev.jpg	IMG20260615095242.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:34:14.324
cmqgdyim8004f8wpz990wf29w	cmqgdulpz002l8wpzr15q1icy	\N	AFTER_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598855101-AFTER_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598855101-AFTER_REPAIR-prev.jpg	IMG20260615095236.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:34:15.105
cmqgdyjb2004h8wpzacf1la8g	cmqgdulpz002l8wpzr15q1icy	\N	AFTER_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598855994-AFTER_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598855994-AFTER_REPAIR-prev.jpg	IMG20260615095217.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:34:15.999
cmqgdyjw4004j8wpzwoukcuif	cmqgdulpz002l8wpzr15q1icy	\N	AFTER_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598856753-AFTER_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598856753-AFTER_REPAIR-prev.jpg	IMG20260615095205.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:34:16.756
cmqgdykgn004l8wpzzw21r3lv	cmqgdulpz002l8wpzr15q1icy	\N	AFTER_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598857492-AFTER_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598857492-AFTER_REPAIR-prev.jpg	IMG20260615095200.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:34:17.495
cmqgdyl04004n8wpzvavet2hh	cmqgdulpz002l8wpzr15q1icy	\N	AFTER_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598858193-AFTER_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598858193-AFTER_REPAIR-prev.jpg	IMG20260615095146.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:34:18.196
cmqgdylmy004p8wpzkjpu36jh	cmqgdulpz002l8wpzr15q1icy	\N	AFTER_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598859015-AFTER_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598859015-AFTER_REPAIR-prev.jpg	IMG20260615095139.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:34:19.019
cmqgdym87004r8wpz4qkf7624	cmqgdulpz002l8wpzr15q1icy	\N	AFTER_REPAIR	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598859780-AFTER_REPAIR.jpg	/uploads/vehicles/cmqgdulpz002l8wpzr15q1icy/1781598859780-AFTER_REPAIR-prev.jpg	IMG20260615095132.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:34:19.783
cmqgebo33004x8wpzry56rl7x	cmqge81fo004v8wpz4g53bxvu	\N	BEFORE_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599468715-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599468715-BEFORE_REPAIR-prev.jpg	IMG20260611085903.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:44:28.719
cmqgeborp004z8wpzv0e872zx	cmqge81fo004v8wpz4g53bxvu	\N	BEFORE_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599469601-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599469601-BEFORE_REPAIR-prev.jpg	IMG20260611085909.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:44:29.605
cmqgebpgc00518wpz3npy1teg	cmqge81fo004v8wpz4g53bxvu	\N	BEFORE_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599470488-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599470488-BEFORE_REPAIR-prev.jpg	IMG20260611085916.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:44:30.493
cmqgebq6f00538wpz3u2f33tr	cmqge81fo004v8wpz4g53bxvu	\N	BEFORE_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599471427-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599471427-BEFORE_REPAIR-prev.jpg	IMG20260611085932.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:44:31.432
cmqgebqqb00558wpzq9tj9p38	cmqge81fo004v8wpz4g53bxvu	\N	BEFORE_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599472143-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599472143-BEFORE_REPAIR-prev.jpg	IMG20260611085940.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:44:32.147
cmqgebrc700578wpzxafv630v	cmqge81fo004v8wpz4g53bxvu	\N	BEFORE_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599472912-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599472912-BEFORE_REPAIR-prev.jpg	IMG20260611090008.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:44:32.936
cmqgebrum00598wpzlfid3kxy	cmqge81fo004v8wpz4g53bxvu	\N	BEFORE_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599473595-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599473595-BEFORE_REPAIR-prev.jpg	IMG20260611090018.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:44:33.598
cmqgebsft005b8wpzhjbh5dq8	cmqge81fo004v8wpz4g53bxvu	\N	BEFORE_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599474358-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599474358-BEFORE_REPAIR-prev.jpg	IMG20260611090023.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:44:34.361
cmqgebt3s005d8wpz4rqnf1yg	cmqge81fo004v8wpz4g53bxvu	\N	BEFORE_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599475219-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599475219-BEFORE_REPAIR-prev.jpg	IMG20260611090029.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:44:35.225
cmqgebtp8005f8wpzg19je0qz	cmqge81fo004v8wpz4g53bxvu	\N	BEFORE_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599475993-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599475993-BEFORE_REPAIR-prev.jpg	IMG20260611090046.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:44:35.996
cmqgebu7z005h8wpzah1tc6au	cmqge81fo004v8wpz4g53bxvu	\N	BEFORE_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599476668-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599476668-BEFORE_REPAIR-prev.jpg	IMG20260611090113.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:44:36.671
cmqgebuyv005j8wpzd75uscef	cmqge81fo004v8wpz4g53bxvu	\N	BEFORE_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599477635-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599477635-BEFORE_REPAIR-prev.jpg	IMG20260611095209.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:44:37.639
cmqgebvhq005l8wpz16qadbvy	cmqge81fo004v8wpz4g53bxvu	\N	BEFORE_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599478313-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599478313-BEFORE_REPAIR-prev.jpg	IMG20260611095511.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:44:38.318
cmqged3a0005n8wpzy4hynfma	cmqge81fo004v8wpz4g53bxvu	\N	AFTER_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599535061-AFTER_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599535061-AFTER_REPAIR-prev.jpg	IMG20260611103142.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:45:35.065
cmqged3xo005p8wpzqz3veux0	cmqge81fo004v8wpz4g53bxvu	\N	AFTER_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599535910-AFTER_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599535910-AFTER_REPAIR-prev.jpg	IMG20260611103147.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:45:35.916
cmqged4hi005r8wpze8zpil5o	cmqge81fo004v8wpz4g53bxvu	\N	AFTER_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599536627-AFTER_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599536627-AFTER_REPAIR-prev.jpg	IMG20260611103152.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:45:36.631
cmqged53i005t8wpzvt8tmt2b	cmqge81fo004v8wpz4g53bxvu	\N	AFTER_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599537418-AFTER_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599537418-AFTER_REPAIR-prev.jpg	IMG20260611103157.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:45:37.422
cmqged5n2005v8wpzd4of4ekm	cmqge81fo004v8wpz4g53bxvu	\N	AFTER_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599538120-AFTER_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599538120-AFTER_REPAIR-prev.jpg	IMG20260611103206.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:45:38.126
cmqged69w005x8wpz64yvv1e0	cmqge81fo004v8wpz4g53bxvu	\N	AFTER_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599538890-AFTER_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599538890-AFTER_REPAIR-prev.jpg	IMG20260611103212.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:45:38.949
cmqged6wa005z8wpzljk0f3ld	cmqge81fo004v8wpz4g53bxvu	\N	AFTER_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599539750-AFTER_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599539750-AFTER_REPAIR-prev.jpg	IMG20260611103219.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:45:39.754
cmqged7j800618wpzwh1i5y17	cmqge81fo004v8wpz4g53bxvu	\N	AFTER_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599540577-AFTER_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599540577-AFTER_REPAIR-prev.jpg	IMG20260611103229.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:45:40.581
cmqged83w00638wpzz1rgd59p	cmqge81fo004v8wpz4g53bxvu	\N	AFTER_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599541302-AFTER_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599541302-AFTER_REPAIR-prev.jpg	IMG20260611103233.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:45:41.324
cmqged8qs00658wpzdrwuzgx6	cmqge81fo004v8wpz4g53bxvu	\N	AFTER_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599542144-AFTER_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599542144-AFTER_REPAIR-prev.jpg	IMG20260611103239.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:45:42.149
cmqged99n00678wpzx0ifbfct	cmqge81fo004v8wpz4g53bxvu	\N	AFTER_REPAIR	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599542802-AFTER_REPAIR.jpg	/uploads/vehicles/cmqge81fo004v8wpz4g53bxvu/1781599542802-AFTER_REPAIR-prev.jpg	IMG20260611095511.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-16 08:45:42.827
cmqho6ch5009e8wpzfeqj1brl	cmqho4to7009c8wpzpblrgfqx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676482720-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676482720-BEFORE_REPAIR-prev.jpg	IMG20260613175649.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:08:02.729
cmqho6fzh009g8wpzj54k0p10	cmqho4to7009c8wpzpblrgfqx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676487272-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676487272-BEFORE_REPAIR-prev.jpg	IMG20260613182610.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:08:07.277
cmqho6i7r009i8wpzqmza0jef	cmqho4to7009c8wpzpblrgfqx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676490164-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676490164-BEFORE_REPAIR-prev.jpg	IMG20260613182605.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:08:10.168
cmqho6j1v009k8wpz6vc4no14	cmqho4to7009c8wpzpblrgfqx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676491248-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676491248-BEFORE_REPAIR-prev.jpg	IMG20260613182552.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:08:11.251
cmqho6kcw009m8wpzfs2cy027	cmqho4to7009c8wpzpblrgfqx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676492940-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676492940-BEFORE_REPAIR-prev.jpg	IMG20260613182511.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:08:12.945
cmqho6m57009o8wpz97uocj39	cmqho4to7009c8wpzpblrgfqx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676495252-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676495252-BEFORE_REPAIR-prev.jpg	IMG20260613182508.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:08:15.257
cmqho6n52009q8wpzan2b09dh	cmqho4to7009c8wpzpblrgfqx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676496546-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676496546-BEFORE_REPAIR-prev.jpg	IMG20260613182505.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:08:16.55
cmqho6ny5009s8wpz5awpalk4	cmqho4to7009c8wpzpblrgfqx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676497593-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676497593-BEFORE_REPAIR-prev.jpg	IMG20260613182502.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:08:17.597
cmqho6oku009u8wpzaklo8pes	cmqho4to7009c8wpzpblrgfqx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676498410-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676498410-BEFORE_REPAIR-prev.jpg	IMG20260613175551.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:08:18.414
cmqho6p4p009w8wpz241y5pnl	cmqho4to7009c8wpzpblrgfqx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676499126-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676499126-BEFORE_REPAIR-prev.jpg	IMG20260613175549.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:08:19.13
cmqho6ppm009y8wpznygi79kj	cmqho4to7009c8wpzpblrgfqx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676499879-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676499879-BEFORE_REPAIR-prev.jpg	IMG20260613175545.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:08:19.882
cmqho6qlq00a08wpzz35pzbcl	cmqho4to7009c8wpzpblrgfqx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676501035-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676501035-BEFORE_REPAIR-prev.jpg	IMG20260613175539.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:08:21.039
cmqho6rcm00a28wpznzh2a4vf	cmqho4to7009c8wpzpblrgfqx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676502002-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676502002-BEFORE_REPAIR-prev.jpg	IMG20260613175529.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:08:22.006
cmqho6rvb00a48wpzfaxsq6di	cmqho4to7009c8wpzpblrgfqx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676502675-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676502675-BEFORE_REPAIR-prev.jpg	IMG20260613175504.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:08:22.679
cmqho6sh600a68wpz29rb6r18	cmqho4to7009c8wpzpblrgfqx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676503462-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676503462-BEFORE_REPAIR-prev.jpg	IMG20260613175443.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:08:23.466
cmqho6sy200a88wpzqsl95a3s	cmqho4to7009c8wpzpblrgfqx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676504071-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676504071-BEFORE_REPAIR-prev.jpg	IMG20260613175417.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:08:24.074
cmqho6tmq00aa8wpzgqkf0a3i	cmqho4to7009c8wpzpblrgfqx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676504958-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676504958-BEFORE_REPAIR-prev.jpg	IMG20260613175520.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:08:24.962
cmqho6u6500ac8wpzsuoshdjs	cmqho4to7009c8wpzpblrgfqx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676505658-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676505658-BEFORE_REPAIR-prev.jpg	IMG20260613175410.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:08:25.661
cmqho6uqa00ae8wpzfi3ruguj	cmqho4to7009c8wpzpblrgfqx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676506383-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676506383-BEFORE_REPAIR-prev.jpg	IMG20260613175358.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:08:26.386
cmqho6v7x00ag8wpzrgncjz4l	cmqho4to7009c8wpzpblrgfqx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676507019-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676507019-BEFORE_REPAIR-prev.jpg	IMG20260613175351.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:08:27.022
cmqho6vs200ai8wpzab2p0twu	cmqho4to7009c8wpzpblrgfqx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676507742-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676507742-BEFORE_REPAIR-prev.jpg	IMG20260613175345.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:08:27.746
cmqho7o8o00ak8wpz2wk40y3s	cmqho4to7009c8wpzpblrgfqx	\N	AFTER_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676544628-AFTER_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676544628-AFTER_REPAIR-prev.jpg	IMG20260616185527.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:09:04.632
cmqho7p3s00am8wpzjxwxvtt3	cmqho4to7009c8wpzpblrgfqx	\N	AFTER_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676545747-AFTER_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676545747-AFTER_REPAIR-prev.jpg	IMG20260616184909.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:09:05.752
cmqho7psr00ao8wpzp22z8kwk	cmqho4to7009c8wpzpblrgfqx	\N	AFTER_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676546646-AFTER_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676546646-AFTER_REPAIR-prev.jpg	IMG20260616184902.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:09:06.651
cmqho7qhu00aq8wpzg8l1151w	cmqho4to7009c8wpzpblrgfqx	\N	AFTER_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676547551-AFTER_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676547551-AFTER_REPAIR-prev.jpg	IMG20260616184400.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:09:07.554
cmqho7r0400as8wpzlob5l4ya	cmqho4to7009c8wpzpblrgfqx	\N	AFTER_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676548209-AFTER_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676548209-AFTER_REPAIR-prev.jpg	IMG20260616184351.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:09:08.212
cmqho7rlu00au8wpzwz48gw5t	cmqho4to7009c8wpzpblrgfqx	\N	AFTER_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676548970-AFTER_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676548970-AFTER_REPAIR-prev.jpg	IMG20260616184346.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:09:08.994
cmqho7s6f00aw8wpzxuhuz348	cmqho4to7009c8wpzpblrgfqx	\N	AFTER_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676549733-AFTER_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676549733-AFTER_REPAIR-prev.jpg	IMG20260616184339.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:09:09.736
cmqho7so400ay8wpzwp3tvj0v	cmqho4to7009c8wpzpblrgfqx	\N	AFTER_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676550369-AFTER_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676550369-AFTER_REPAIR-prev.jpg	IMG20260616184331.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:09:10.373
cmqho7t7u00b08wpzg7g0f9bq	cmqho4to7009c8wpzpblrgfqx	\N	AFTER_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676551078-AFTER_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676551078-AFTER_REPAIR-prev.jpg	IMG20260616184255.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:09:11.082
cmqho7tuu00b28wpzgspxqlct	cmqho4to7009c8wpzpblrgfqx	\N	AFTER_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676551904-AFTER_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676551904-AFTER_REPAIR-prev.jpg	IMG20260616184246.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:09:11.91
cmqho7ue000b48wpzg181zw8p	cmqho4to7009c8wpzpblrgfqx	\N	AFTER_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676552597-AFTER_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676552597-AFTER_REPAIR-prev.jpg	IMG20260616184237.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:09:12.6
cmqho7v0a00b68wpz7ibe0ekt	cmqho4to7009c8wpzpblrgfqx	\N	AFTER_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676553398-AFTER_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676553398-AFTER_REPAIR-prev.jpg	IMG20260616184229.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:09:13.402
cmqho7vko00b88wpzne8omwrt	cmqho4to7009c8wpzpblrgfqx	\N	AFTER_REPAIR	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676554133-AFTER_REPAIR.jpg	/uploads/vehicles/cmqho4to7009c8wpzpblrgfqx/1781676554133-AFTER_REPAIR-prev.jpg	IMG20260616184218.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 06:09:14.137
cmqi1oh8b00ck8wpznaxgziz2	cmqi1mu1n00ci8wpzy0wkp3ik	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699163701-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699163701-BEFORE_REPAIR-prev.jpg	IMG20260603114948.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:26:03.707
cmqi1ojnr00cm8wpzu167mtmv	cmqi1mu1n00ci8wpzy0wkp3ik	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699166850-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699166850-BEFORE_REPAIR-prev.jpg	IMG20260603114023.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:26:06.855
cmqi1ol7600co8wpzquzkxwnh	cmqi1mu1n00ci8wpzy0wkp3ik	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699168843-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699168843-BEFORE_REPAIR-prev.jpg	IMG20260603114020.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:26:08.85
cmqi1onb000cq8wpzxoghyr36	cmqi1mu1n00ci8wpzy0wkp3ik	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699171573-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699171573-BEFORE_REPAIR-prev.jpg	IMG20260603114012.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:26:11.581
cmqi1oocr00cs8wpzb14k2j9t	cmqi1mu1n00ci8wpzy0wkp3ik	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699172934-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699172934-BEFORE_REPAIR-prev.jpg	IMG20260603113958.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:26:12.939
cmqi1op1g00cu8wpzs9qk3ovc	cmqi1mu1n00ci8wpzy0wkp3ik	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699173823-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699173823-BEFORE_REPAIR-prev.jpg	IMG20260603113954.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:26:13.828
cmqi1oq0f00cw8wpza41s75yy	cmqi1mu1n00ci8wpzy0wkp3ik	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699175083-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699175083-BEFORE_REPAIR-prev.jpg	IMG20260603113950.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:26:15.087
cmqi1oqqj00cy8wpz0x6mq4a9	cmqi1mu1n00ci8wpzy0wkp3ik	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699175989-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699175989-BEFORE_REPAIR-prev.jpg	IMG20260603113947.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:26:16.028
cmqi1orgf00d08wpzw8gyrcw6	cmqi1mu1n00ci8wpzy0wkp3ik	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699176955-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699176955-BEFORE_REPAIR-prev.jpg	IMG20260603113943.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:26:16.959
cmqi1os5l00d28wpzp4gw72oa	cmqi1mu1n00ci8wpzy0wkp3ik	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699177859-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699177859-BEFORE_REPAIR-prev.jpg	IMG20260603113938.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:26:17.866
cmqi1osra00d48wpznpz613or	cmqi1mu1n00ci8wpzy0wkp3ik	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699178642-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699178642-BEFORE_REPAIR-prev.jpg	IMG20260603113934.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:26:18.646
cmqi1ottn00d68wpz4qyax100	cmqi1mu1n00ci8wpzy0wkp3ik	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699180022-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699180022-BEFORE_REPAIR-prev.jpg	IMG20260603113927.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:26:20.027
cmqi1ouir00d88wpzq7xl4dlb	cmqi1mu1n00ci8wpzy0wkp3ik	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699180927-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699180927-BEFORE_REPAIR-prev.jpg	IMG20260603113923.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:26:20.932
cmqi1ov2n00da8wpzl2oa78h5	cmqi1mu1n00ci8wpzy0wkp3ik	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699181643-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699181643-BEFORE_REPAIR-prev.jpg	IMG20260603113913.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:26:21.647
cmqi1owhm00dc8wpz8lm0gznp	cmqi1mu1n00ci8wpzy0wkp3ik	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699183477-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699183477-BEFORE_REPAIR-prev.jpg	IMG20260603113909.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:26:23.482
cmqi1oxbx00de8wpznuw0o7h1	cmqi1mu1n00ci8wpzy0wkp3ik	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699184569-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699184569-BEFORE_REPAIR-prev.jpg	IMG20260603113903.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:26:24.574
cmqi1oy4y00dg8wpzykwpp55i	cmqi1mu1n00ci8wpzy0wkp3ik	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699185614-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699185614-BEFORE_REPAIR-prev.jpg	IMG20260603113858.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:26:25.619
cmqi1oyxj00di8wpzmdsbqm52	cmqi1mu1n00ci8wpzy0wkp3ik	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699186641-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699186641-BEFORE_REPAIR-prev.jpg	IMG20260603113853.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:26:26.646
cmqi1ozlh00dk8wpzjgkmqka2	cmqi1mu1n00ci8wpzy0wkp3ik	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699187506-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699187506-BEFORE_REPAIR-prev.jpg	IMG20260617131539.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:26:27.51
cmqi1q1ri00dm8wpzyxyhc6se	cmqi1mu1n00ci8wpzy0wkp3ik	\N	AFTER_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699236953-AFTER_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699236953-AFTER_REPAIR-prev.jpg	IMG20260617131333.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:27:16.975
cmqi1q2lg00do8wpz00dufg2j	cmqi1mu1n00ci8wpzy0wkp3ik	\N	AFTER_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699238048-AFTER_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699238048-AFTER_REPAIR-prev.jpg	IMG20260617131337.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:27:18.052
cmqi1q37b00dq8wpzbu2nq1mz	cmqi1mu1n00ci8wpzy0wkp3ik	\N	AFTER_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699238835-AFTER_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699238835-AFTER_REPAIR-prev.jpg	IMG20260617131343.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:27:18.839
cmqi1q3x800ds8wpz76e2ojpg	cmqi1mu1n00ci8wpzy0wkp3ik	\N	AFTER_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699239769-AFTER_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699239769-AFTER_REPAIR-prev.jpg	IMG20260617131352.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:27:19.773
cmqi1q4ji00du8wpzh6olnpuz	cmqi1mu1n00ci8wpzy0wkp3ik	\N	AFTER_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699240571-AFTER_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699240571-AFTER_REPAIR-prev.jpg	IMG20260617131355.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:27:20.574
cmqi1q57o00dw8wpz9a4tl5zw	cmqi1mu1n00ci8wpzy0wkp3ik	\N	AFTER_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699241440-AFTER_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699241440-AFTER_REPAIR-prev.jpg	IMG20260617131408.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:27:21.444
cmqi1q5sn00dy8wpzarrrvpjb	cmqi1mu1n00ci8wpzy0wkp3ik	\N	AFTER_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699242195-AFTER_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699242195-AFTER_REPAIR-prev.jpg	IMG20260617131419.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:27:22.199
cmqi1q69f00e08wpz30uamufm	cmqi1mu1n00ci8wpzy0wkp3ik	\N	AFTER_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699242801-AFTER_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699242801-AFTER_REPAIR-prev.jpg	IMG20260617131428.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:27:22.804
cmqi1q6ra00e28wpznn36tg7x	cmqi1mu1n00ci8wpzy0wkp3ik	\N	AFTER_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699243444-AFTER_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699243444-AFTER_REPAIR-prev.jpg	IMG20260617131433.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:27:23.447
cmqi1q7fh00e48wpznd769xqa	cmqi1mu1n00ci8wpzy0wkp3ik	\N	AFTER_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699244314-AFTER_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699244314-AFTER_REPAIR-prev.jpg	IMG20260617131438.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:27:24.318
cmqi1q7xk00e68wpzkfb5wufm	cmqi1mu1n00ci8wpzy0wkp3ik	\N	AFTER_REPAIR	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699244965-AFTER_REPAIR.jpg	/uploads/vehicles/cmqi1mu1n00ci8wpzy0wkp3ik/1781699244965-AFTER_REPAIR-prev.jpg	IMG20260617131539.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 12:27:24.968
cmqi2zy5w00ec8wpzbi0rjeki	cmqi2y6ip00ea8wpz6wjluqbq	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701378482-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701378482-BEFORE_REPAIR-prev.jpg	IMG20260606174348.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:02:58.485
cmqi2zyqd00ee8wpzec4kfuvn	cmqi2y6ip00ea8wpz6wjluqbq	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701379218-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701379218-BEFORE_REPAIR-prev.jpg	IMG20260606174246.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:02:59.221
cmqi2zzc100eg8wpz3gbif0nb	cmqi2y6ip00ea8wpz6wjluqbq	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701379996-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701379996-BEFORE_REPAIR-prev.jpg	IMG20260606173737.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:03:00.001
cmqi3004n00ei8wpznc8bkbg6	cmqi2y6ip00ea8wpz6wjluqbq	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701381008-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701381008-BEFORE_REPAIR-prev.jpg	IMG20260606173728.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:03:01.032
cmqi300tz00ek8wpzo4d188ay	cmqi2y6ip00ea8wpz6wjluqbq	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701381940-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701381940-BEFORE_REPAIR-prev.jpg	IMG20260606173712.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:03:01.943
cmqi301rm00em8wpzgpe8cvld	cmqi2y6ip00ea8wpz6wjluqbq	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701383150-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701383150-BEFORE_REPAIR-prev.jpg	IMG20260606173653.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:03:03.154
cmqi302jj00eo8wpzqc29gwcs	cmqi2y6ip00ea8wpz6wjluqbq	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701384117-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701384117-BEFORE_REPAIR-prev.jpg	IMG20260606173642.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:03:04.159
cmqi3037300eq8wpzvdw9uowz	cmqi2y6ip00ea8wpz6wjluqbq	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701385003-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701385003-BEFORE_REPAIR-prev.jpg	IMG20260606173625.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:03:05.007
cmqi303q100es8wpzo3ifjdr0	cmqi2y6ip00ea8wpz6wjluqbq	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701385686-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701385686-BEFORE_REPAIR-prev.jpg	IMG20260606173612.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:03:05.69
cmqi304c600eu8wpzkzxxju23	cmqi2y6ip00ea8wpz6wjluqbq	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701386465-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701386465-BEFORE_REPAIR-prev.jpg	IMG20260606173603.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:03:06.486
cmqi304wi00ew8wpzemtyyvzb	cmqi2y6ip00ea8wpz6wjluqbq	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701387215-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701387215-BEFORE_REPAIR-prev.jpg	IMG20260606173555.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:03:07.218
cmqi305je00ey8wpzumqf3hls	cmqi2y6ip00ea8wpz6wjluqbq	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701388021-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701388021-BEFORE_REPAIR-prev.jpg	IMG20260606173545.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:03:08.043
cmqi3067500f08wpzsioh3ham	cmqi2y6ip00ea8wpz6wjluqbq	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701388893-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701388893-BEFORE_REPAIR-prev.jpg	IMG20260606173540.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:03:08.898
cmqi306si00f28wpzq12oijkz	cmqi2y6ip00ea8wpz6wjluqbq	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701389645-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701389645-BEFORE_REPAIR-prev.jpg	IMG20260606173531.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:03:09.666
cmqi307b000f48wpzjyc33r96	cmqi2y6ip00ea8wpz6wjluqbq	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701390328-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701390328-BEFORE_REPAIR-prev.jpg	IMG20260606173527.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:03:10.332
cmqi307vy00f68wpzuyasb1qq	cmqi2y6ip00ea8wpz6wjluqbq	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701391082-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701391082-BEFORE_REPAIR-prev.jpg	IMG20260606173521.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:03:11.086
cmqi308kn00f88wpzexgdsb4p	cmqi2y6ip00ea8wpz6wjluqbq	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701391971-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701391971-BEFORE_REPAIR-prev.jpg	IMG20260606173505.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:03:11.975
cmqi3098c00fa8wpzkvl54y3i	cmqi2y6ip00ea8wpz6wjluqbq	\N	BEFORE_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701392805-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701392805-BEFORE_REPAIR-prev.jpg	IMG20260606173511.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:03:12.827
cmqi32f2h00fc8wpzsei5zfi0	cmqi2y6ip00ea8wpz6wjluqbq	\N	AFTER_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701493701-AFTER_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701493701-AFTER_REPAIR-prev.jpg	IMG20260617114717.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:04:53.705
cmqi32fmi00fe8wpz60fwx6de	cmqi2y6ip00ea8wpz6wjluqbq	\N	AFTER_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701494422-AFTER_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701494422-AFTER_REPAIR-prev.jpg	IMG20260617114721.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:04:54.426
cmqi32g8z00fg8wpzjtc6eq17	cmqi2y6ip00ea8wpz6wjluqbq	\N	AFTER_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701495232-AFTER_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701495232-AFTER_REPAIR-prev.jpg	IMG20260617114725.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:04:55.236
cmqi32gw300fi8wpz5ple8yiz	cmqi2y6ip00ea8wpz6wjluqbq	\N	AFTER_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701496064-AFTER_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701496064-AFTER_REPAIR-prev.jpg	IMG20260617114730.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:04:56.067
cmqi32hed00fk8wpzi91qlupb	cmqi2y6ip00ea8wpz6wjluqbq	\N	AFTER_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701496722-AFTER_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701496722-AFTER_REPAIR-prev.jpg	IMG20260617114739.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:04:56.725
cmqi32i2600fm8wpzfi08rd02	cmqi2y6ip00ea8wpz6wjluqbq	\N	AFTER_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701497579-AFTER_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701497579-AFTER_REPAIR-prev.jpg	IMG20260617114748.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:04:57.582
cmqi32ilz00fo8wpzze1ist2c	cmqi2y6ip00ea8wpz6wjluqbq	\N	AFTER_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701498292-AFTER_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701498292-AFTER_REPAIR-prev.jpg	IMG20260617114752.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:04:58.295
cmqi32j6c00fq8wpz63iju57d	cmqi2y6ip00ea8wpz6wjluqbq	\N	AFTER_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701499024-AFTER_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701499024-AFTER_REPAIR-prev.jpg	IMG20260617114758.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:04:59.028
cmqi32jpb00fs8wpz0n329nae	cmqi2y6ip00ea8wpz6wjluqbq	\N	AFTER_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701499707-AFTER_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701499707-AFTER_REPAIR-prev.jpg	IMG20260617114802.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:04:59.711
cmqi32kcx00fu8wpzcieclxsk	cmqi2y6ip00ea8wpz6wjluqbq	\N	AFTER_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701500557-AFTER_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701500557-AFTER_REPAIR-prev.jpg	IMG20260617114806.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:05:00.561
cmqi32kvn00fw8wpzpyilvty3	cmqi2y6ip00ea8wpz6wjluqbq	\N	AFTER_REPAIR	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701501232-AFTER_REPAIR.jpg	/uploads/vehicles/cmqi2y6ip00ea8wpz6wjluqbq/1781701501232-AFTER_REPAIR-prev.jpg	IMG20260617114820.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-17 13:05:01.235
cmqj1bgwo00g28wpztp9uulb5	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759022931-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759022931-BEFORE_REPAIR-prev.jpg	IMG20260618085230.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:03:42.936
cmqj1bkc400g48wpzlvvwod2d	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759027375-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759027375-BEFORE_REPAIR-prev.jpg	IMG20260618085218.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:03:47.38
cmqj1blmz00g68wpznlhvv0q1	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759029060-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759029060-BEFORE_REPAIR-prev.jpg	IMG20260618081619.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:03:49.067
cmqj1bnd200g88wpzjcmx0fj7	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759031295-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759031295-BEFORE_REPAIR-prev.jpg	IMG20260618081611.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:03:51.302
cmqj1bocc00ga8wpzr2tgyj1i	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759032567-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759032567-BEFORE_REPAIR-prev.jpg	IMG20260618081606.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:03:52.572
cmqj1bp8o00gc8wpzgpk8mfmu	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759033732-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759033732-BEFORE_REPAIR-prev.jpg	IMG20260617093638.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:03:53.736
cmqj1bpxr00ge8wpzljp32mqj	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759034630-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759034630-BEFORE_REPAIR-prev.jpg	IMG20260617095247.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:03:54.64
cmqj1bqsi00gg8wpzrf0o534m	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759035742-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759035742-BEFORE_REPAIR-prev.jpg	IMG20260617093616.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:03:55.746
cmqj1bs6r00gi8wpz3lngvrjl	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759037552-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759037552-BEFORE_REPAIR-prev.jpg	IMG20260617093546.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:03:57.555
cmqj1bt3800gk8wpzdluw94dz	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759038721-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759038721-BEFORE_REPAIR-prev.jpg	IMG20260617093541.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:03:58.724
cmqj1btzh00gm8wpzp3kh4spi	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759039881-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759039881-BEFORE_REPAIR-prev.jpg	IMG20260617093537.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:03:59.885
cmqj1buo100go8wpz39g9jeln	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759040748-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759040748-BEFORE_REPAIR-prev.jpg	IMG20260617093534.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:04:00.77
cmqj1bvez00gq8wpz54kwc6bp	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759041736-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759041736-BEFORE_REPAIR-prev.jpg	IMG20260617093531.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:04:01.74
cmqj1bw5600gs8wpzfh9uzisw	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759042677-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759042677-BEFORE_REPAIR-prev.jpg	IMG20260617093517.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:04:02.682
cmqj1bwse00gu8wpzo1cv4bs1	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759043515-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759043515-BEFORE_REPAIR-prev.jpg	IMG20260617093513.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:04:03.518
cmqj1bxfz00gw8wpz33ebyx4f	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759044363-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759044363-BEFORE_REPAIR-prev.jpg	IMG20260617093500.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:04:04.367
cmqj1by7100gy8wpz93ipk3xt	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759045337-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759045337-BEFORE_REPAIR-prev.jpg	IMG20260617093452.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:04:05.342
cmqj1bysk00h08wpzhjg4hysb	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759046111-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759046111-BEFORE_REPAIR-prev.jpg	IMG20260617093447.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:04:06.116
cmqj1bzcb00h28wpz8n4elhet	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759046825-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759046825-BEFORE_REPAIR-prev.jpg	IMG20260617093439.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:04:06.828
cmqj1bzzs00h48wpz27wbl7rc	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759047668-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759047668-BEFORE_REPAIR-prev.jpg	IMG20260617093435.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:04:07.672
cmqj1c0kf00h68wpzsjrh5oa3	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759048410-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759048410-BEFORE_REPAIR-prev.jpg	IMG20260617093353.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:04:08.415
cmqj1c18500h88wpzx3r0xoep	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759049265-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759049265-BEFORE_REPAIR-prev.jpg	IMG20260617093348.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:04:09.269
cmqj1c1vc00ha8wpzqmnswhtl	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759050101-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759050101-BEFORE_REPAIR-prev.jpg	IMG20260617093327.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:04:10.104
cmqj1c2ly00hc8wpzuj8ephv8	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759051058-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759051058-BEFORE_REPAIR-prev.jpg	IMG20260617093318.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:04:11.062
cmqj1c35z00he8wpzjogum84d	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759051779-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759051779-BEFORE_REPAIR-prev.jpg	IMG20260617093313.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:04:11.783
cmqj1c3sf00hg8wpz7eym2pnr	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759052587-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759052587-BEFORE_REPAIR-prev.jpg	IMG20260617195137.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:04:12.591
cmqj1c4mu00hi8wpzc7598z9b	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759053684-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781759053684-BEFORE_REPAIR-prev.jpg	IMG20260617195054.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 05:04:13.686
cmqj3r2b300in8wpzqolddosa	cmqj3q0ks00il8wpz0a2whqus	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763109737-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763109737-BEFORE_REPAIR-prev.jpg	17817630812886092979031419749296.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 06:11:49.743
cmqj3s0sn00ip8wpz38n9h1x8	cmqj3q0ks00il8wpz0a2whqus	\N	FRONT	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763154434-FRONT.jpg	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763154434-FRONT-prev.jpg	17817631425735203534371722368323.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 06:12:34.439
cmqj3ujax00ir8wpzz1ynjq3u	cmqj3q0ks00il8wpz0a2whqus	\N	FRONT	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763271734-FRONT.jpg	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763271734-FRONT-prev.jpg	1000263245.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 06:14:31.737
cmqj3umz300it8wpze0db9oqu	cmqj3q0ks00il8wpz0a2whqus	\N	FRONT	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763276491-FRONT.jpg	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763276491-FRONT-prev.jpg	1000263246.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 06:14:36.495
cmqj3urnt00iv8wpzuqi5x1fs	cmqj3q0ks00il8wpz0a2whqus	\N	FRONT	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763282565-FRONT.jpg	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763282565-FRONT-prev.jpg	1000263247.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 06:14:42.569
cmqj3uvvh00ix8wpzbig5dxqp	cmqj3q0ks00il8wpz0a2whqus	\N	FRONT	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763288025-FRONT.jpg	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763288025-FRONT-prev.jpg	1000263253.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 06:14:48.03
cmqj3v1zb00iz8wpzc96ryr77	cmqj3q0ks00il8wpz0a2whqus	\N	FRONT	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763295941-FRONT.jpg	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763295941-FRONT-prev.jpg	1000263252.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 06:14:55.944
cmqj3v53100j18wpz5wg8l3f4	cmqj3q0ks00il8wpz0a2whqus	\N	FRONT	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763299962-FRONT.jpg	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763299962-FRONT-prev.jpg	1000263251.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 06:14:59.966
cmqj3v97d00j38wpz9u3knpbc	cmqj3q0ks00il8wpz0a2whqus	\N	FRONT	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763305301-FRONT.jpg	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763305301-FRONT-prev.jpg	1000263250.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 06:15:05.306
cmqj3vd4v00j58wpztyjigppn	cmqj3q0ks00il8wpz0a2whqus	\N	FRONT	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763310395-FRONT.jpg	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763310395-FRONT-prev.jpg	1000263249.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 06:15:10.4
cmqj3vhv700j78wpz01jx4znx	cmqj3q0ks00il8wpz0a2whqus	\N	FRONT	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763316528-FRONT.jpg	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763316528-FRONT-prev.jpg	1000263248.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 06:15:16.531
cmqj3viw400j98wpz13ulizeh	cmqj3q0ks00il8wpz0a2whqus	\N	FRONT	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763317857-FRONT.jpg	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763317857-FRONT-prev.jpg	1000263256.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 06:15:17.86
cmqj3vjmf00jb8wpzcl4bx0sz	cmqj3q0ks00il8wpz0a2whqus	\N	FRONT	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763318803-FRONT.jpg	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763318803-FRONT-prev.jpg	1000263255.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 06:15:18.808
cmqj3vk8x00jd8wpz2isuhb96	cmqj3q0ks00il8wpz0a2whqus	\N	FRONT	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763319613-FRONT.jpg	/uploads/vehicles/cmqj3q0ks00il8wpz0a2whqus/1781763319613-FRONT-prev.jpg	1000263254.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-18 06:15:19.617
cmqlwfep50001h4cv7gquhldq	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781932207129-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781932207129-BEFORE_REPAIR-prev.jpg	IMG20260620090926.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-20 05:10:07.145
cmqlwfkar0003h4cvjf8o9dai	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781932214400-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781932214400-BEFORE_REPAIR-prev.jpg	IMG20260620090843.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-20 05:10:14.404
cmqlwfpnr0005h4cv6os99mix	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781932221341-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781932221341-BEFORE_REPAIR-prev.jpg	IMG20260620090836.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-20 05:10:21.351
cmqlwfv710007h4cvwcxux7sh	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781932228521-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781932228521-BEFORE_REPAIR-prev.jpg	IMG20260620090829.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-20 05:10:28.526
cmqlwg00q0009h4cv5lek7nb2	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781932234775-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1781932234775-BEFORE_REPAIR-prev.jpg	IMG20260620090825.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-20 05:10:34.778
cmqnrq5nm003kh4cvmvsdurpx	cmqnrnovw003ih4cvsz7t6u1v	\N	BEFORE_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045242906-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045242906-BEFORE_REPAIR-prev.jpg	IMG20260617163655.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:34:02.914
cmqnrq8vg003mh4cvampy7jyt	cmqnrnovw003ih4cvsz7t6u1v	\N	BEFORE_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045247080-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045247080-BEFORE_REPAIR-prev.jpg	IMG20260617163811.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:34:07.084
cmqnrqbm7003oh4cv8bhrywk1	cmqnrnovw003ih4cvsz7t6u1v	\N	BEFORE_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045250635-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045250635-BEFORE_REPAIR-prev.jpg	IMG20260617163748.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:34:10.64
cmqnrqd25003qh4cvx4s1sjea	cmqnrnovw003ih4cvsz7t6u1v	\N	BEFORE_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045252505-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045252505-BEFORE_REPAIR-prev.jpg	IMG20260617164103.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:34:12.509
cmqnrqdtr003sh4cvovbvtkut	cmqnrnovw003ih4cvsz7t6u1v	\N	BEFORE_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045253498-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045253498-BEFORE_REPAIR-prev.jpg	IMG20260617164029.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:34:13.503
cmqnrqec6003uh4cvb866vzij	cmqnrnovw003ih4cvsz7t6u1v	\N	BEFORE_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045254163-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045254163-BEFORE_REPAIR-prev.jpg	IMG20260617164019.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:34:14.166
cmqnrqfpq003wh4cvyslfkkxl	cmqnrnovw003ih4cvsz7t6u1v	\N	BEFORE_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045255946-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045255946-BEFORE_REPAIR-prev.jpg	IMG20260617164007.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:34:15.95
cmqnrqge3003yh4cvbcyvauks	cmqnrnovw003ih4cvsz7t6u1v	\N	BEFORE_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045256825-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045256825-BEFORE_REPAIR-prev.jpg	IMG20260617164003.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:34:16.827
cmqnrqh3s0040h4cvo8avz3gt	cmqnrnovw003ih4cvsz7t6u1v	\N	BEFORE_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045257749-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045257749-BEFORE_REPAIR-prev.jpg	IMG20260617163956.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:34:17.753
cmqnrqhn80042h4cvs3nleczm	cmqnrnovw003ih4cvsz7t6u1v	\N	BEFORE_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045258450-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045258450-BEFORE_REPAIR-prev.jpg	IMG20260617163640.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:34:18.453
cmqnrqimn0044h4cv2pqxub23	cmqnrnovw003ih4cvsz7t6u1v	\N	BEFORE_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045259720-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045259720-BEFORE_REPAIR-prev.jpg	IMG20260617163631.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:34:19.727
cmqnrqjql0046h4cv2c2bgcqw	cmqnrnovw003ih4cvsz7t6u1v	\N	BEFORE_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045261158-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045261158-BEFORE_REPAIR-prev.jpg	IMG20260617163625.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:34:21.165
cmqnrqkgu0048h4cvcipckr9u	cmqnrnovw003ih4cvsz7t6u1v	\N	BEFORE_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045262107-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045262107-BEFORE_REPAIR-prev.jpg	IMG20260617163616.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:34:22.11
cmqnrql0d004ah4cvo1vpyo8s	cmqnrnovw003ih4cvsz7t6u1v	\N	BEFORE_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045262810-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045262810-BEFORE_REPAIR-prev.jpg	IMG20260617163611.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:34:22.813
cmqnrqlra004ch4cvg8cxwv0p	cmqnrnovw003ih4cvsz7t6u1v	\N	BEFORE_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045263779-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045263779-BEFORE_REPAIR-prev.jpg	IMG20260617163600.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:34:23.783
cmqnrqmak004eh4cv6n70afeq	cmqnrnovw003ih4cvsz7t6u1v	\N	BEFORE_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045264474-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045264474-BEFORE_REPAIR-prev.jpg	IMG20260617163545.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:34:24.477
cmqnrqmwu004gh4cvvzw84dht	cmqnrnovw003ih4cvsz7t6u1v	\N	BEFORE_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045265274-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045265274-BEFORE_REPAIR-prev.jpg	IMG20260617163538.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:34:25.278
cmqnrqngw004ih4cvpap4htsj	cmqnrnovw003ih4cvsz7t6u1v	\N	BEFORE_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045265997-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045265997-BEFORE_REPAIR-prev.jpg	IMG20260617163356.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:34:26
cmqnrqo17004kh4cv7mte70zw	cmqnrnovw003ih4cvsz7t6u1v	\N	BEFORE_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045266709-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045266709-BEFORE_REPAIR-prev.jpg	IMG20260617163341.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:34:26.731
cmqnrsk05004mh4cvx1xbrb0n	cmqnrnovw003ih4cvsz7t6u1v	\N	AFTER_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045354817-AFTER_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045354817-AFTER_REPAIR-prev.jpg	IMG20260621161319.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:35:54.821
cmqnrskxf004oh4cv1teaaw9o	cmqnrnovw003ih4cvsz7t6u1v	\N	AFTER_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045356016-AFTER_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045356016-AFTER_REPAIR-prev.jpg	IMG20260621161307.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:35:56.02
cmqnrslhk004qh4cvgjmtukhf	cmqnrnovw003ih4cvsz7t6u1v	\N	AFTER_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045356742-AFTER_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045356742-AFTER_REPAIR-prev.jpg	IMG20260621161118.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:35:56.745
cmqnrsm50004sh4cvcmgzphnk	cmqnrnovw003ih4cvsz7t6u1v	\N	AFTER_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045357585-AFTER_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045357585-AFTER_REPAIR-prev.jpg	IMG20260621161101.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:35:57.589
cmqnrsmsu004uh4cvane2ixn6	cmqnrnovw003ih4cvsz7t6u1v	\N	AFTER_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045358443-AFTER_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045358443-AFTER_REPAIR-prev.jpg	IMG20260621161051.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:35:58.446
cmqnrsni1004wh4cvrn3au01g	cmqnrnovw003ih4cvsz7t6u1v	\N	AFTER_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045359349-AFTER_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045359349-AFTER_REPAIR-prev.jpg	IMG20260621161047.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:35:59.353
cmqnrso40004yh4cvuxjqzv85	cmqnrnovw003ih4cvsz7t6u1v	\N	AFTER_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045360141-AFTER_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045360141-AFTER_REPAIR-prev.jpg	IMG20260621161035.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:36:00.145
cmqnrsora0050h4cvv2d40sja	cmqnrnovw003ih4cvsz7t6u1v	\N	AFTER_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045360979-AFTER_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045360979-AFTER_REPAIR-prev.jpg	IMG20260621161032.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:36:00.983
cmqnrspjz0052h4cv9e2yjlmj	cmqnrnovw003ih4cvsz7t6u1v	\N	AFTER_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045361993-AFTER_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045361993-AFTER_REPAIR-prev.jpg	IMG20260621161024.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:36:02.016
cmqnrsqi60054h4cvfqvfeg30	cmqnrnovw003ih4cvsz7t6u1v	\N	AFTER_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045363242-AFTER_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045363242-AFTER_REPAIR-prev.jpg	IMG20260621161019.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:36:03.246
cmqnrsrgj0056h4cv8wby70ps	cmqnrnovw003ih4cvsz7t6u1v	\N	AFTER_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045364478-AFTER_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782045364478-AFTER_REPAIR-prev.jpg	IMG20260621161014.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:36:04.483
cmqnshxwl0058h4cvvgvj0no5	cmqnrnovw003ih4cvsz7t6u1v	\N	AFTER_REPAIR	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782046539233-AFTER_REPAIR.jpg	/uploads/vehicles/cmqnrnovw003ih4cvsz7t6u1v/1782046539233-AFTER_REPAIR-prev.jpg	IMG20260621165350.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-21 12:55:39.237
cmqoz6p7u0005tl6gosd282jx	cmqoz300x0003tl6gwypx4hy6	\N	BEFORE_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118238242-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118238242-BEFORE_REPAIR-prev.jpg	IMG20260614191818.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:50:38.25
cmqoz6py10007tl6g268wpw84	cmqoz300x0003tl6gwypx4hy6	\N	BEFORE_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118239191-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118239191-BEFORE_REPAIR-prev.jpg	IMG20260614191806.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:50:39.194
cmqoz6qq00009tl6gw1idwpcw	cmqoz300x0003tl6gwypx4hy6	\N	BEFORE_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118240192-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118240192-BEFORE_REPAIR-prev.jpg	IMG20260614190605.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:50:40.2
cmqoz6r7x000btl6gulqn4blq	cmqoz300x0003tl6gwypx4hy6	\N	BEFORE_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118240841-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118240841-BEFORE_REPAIR-prev.jpg	IMG20260614190417.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:50:40.845
cmqoz6rwa000dtl6g23px7szt	cmqoz300x0003tl6gwypx4hy6	\N	BEFORE_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118241717-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118241717-BEFORE_REPAIR-prev.jpg	IMG20260614190320.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:50:41.722
cmqoz6smu000ftl6gh91engbf	cmqoz300x0003tl6gwypx4hy6	\N	BEFORE_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118242642-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118242642-BEFORE_REPAIR-prev.jpg	IMG20260614190316.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:50:42.678
cmqoz6t5u000htl6gkiic3hub	cmqoz300x0003tl6gwypx4hy6	\N	BEFORE_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118243359-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118243359-BEFORE_REPAIR-prev.jpg	IMG20260614190313.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:50:43.362
cmqoz6tsw000jtl6gwbb9mdhy	cmqoz300x0003tl6gwypx4hy6	\N	BEFORE_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118244188-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118244188-BEFORE_REPAIR-prev.jpg	IMG20260614190308.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:50:44.193
cmqoz6ufs000ltl6gbyiq59g0	cmqoz300x0003tl6gwypx4hy6	\N	BEFORE_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118245014-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118245014-BEFORE_REPAIR-prev.jpg	IMG20260614190302.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:50:45.017
cmqoz6v1s000ntl6goghi6cak	cmqoz300x0003tl6gwypx4hy6	\N	BEFORE_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118245805-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118245805-BEFORE_REPAIR-prev.jpg	IMG20260614190258.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:50:45.808
cmqoz6vh1000ptl6gy213qc6c	cmqoz300x0003tl6gwypx4hy6	\N	BEFORE_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118246354-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118246354-BEFORE_REPAIR-prev.jpg	IMG20260614190250.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:50:46.357
cmqoz6vzm000rtl6g5apfwt0v	cmqoz300x0003tl6gwypx4hy6	\N	BEFORE_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118247023-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118247023-BEFORE_REPAIR-prev.jpg	IMG20260614190242.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:50:47.027
cmqoz6wj9000ttl6g5eahmu1x	cmqoz300x0003tl6gwypx4hy6	\N	BEFORE_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118247730-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118247730-BEFORE_REPAIR-prev.jpg	IMG20260614190207.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:50:47.733
cmqoz6x0a000vtl6g6f54dbv8	cmqoz300x0003tl6gwypx4hy6	\N	BEFORE_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118248343-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118248343-BEFORE_REPAIR-prev.jpg	IMG20260614190156.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:50:48.346
cmqoz6xks000xtl6g9inrf0hh	cmqoz300x0003tl6gwypx4hy6	\N	BEFORE_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118249080-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118249080-BEFORE_REPAIR-prev.jpg	IMG20260614190143.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:50:49.084
cmqoz6y6z000ztl6gedy9pgbl	cmqoz300x0003tl6gwypx4hy6	\N	BEFORE_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118249880-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118249880-BEFORE_REPAIR-prev.jpg	IMG20260614190135.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:50:49.883
cmqoz6yun0011tl6gqd9ta5pr	cmqoz300x0003tl6gwypx4hy6	\N	BEFORE_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118250732-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118250732-BEFORE_REPAIR-prev.jpg	IMG20260614190131.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:50:50.735
cmqoz6zqx0013tl6g7u964j79	cmqoz300x0003tl6gwypx4hy6	\N	BEFORE_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118251893-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118251893-BEFORE_REPAIR-prev.jpg	IMG20260614190439.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:50:51.897
cmqoz7t9f0015tl6g0q3bxfjd	cmqoz300x0003tl6gwypx4hy6	\N	AFTER_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118290144-AFTER_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118290144-AFTER_REPAIR-prev.jpg	IMG20260620202247.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:51:30.147
cmqoz7tta0017tl6gze3x66of	cmqoz300x0003tl6gwypx4hy6	\N	AFTER_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118290842-AFTER_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118290842-AFTER_REPAIR-prev.jpg	IMG20260620202158.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:51:30.862
cmqoz7ug30019tl6gzn82u09s	cmqoz300x0003tl6gwypx4hy6	\N	AFTER_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118291678-AFTER_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118291678-AFTER_REPAIR-prev.jpg	IMG20260620202139.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:51:31.683
cmqoz7v1m001btl6ggtz6z06s	cmqoz300x0003tl6gwypx4hy6	\N	AFTER_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118292454-AFTER_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118292454-AFTER_REPAIR-prev.jpg	IMG20260620202134.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:51:32.458
cmqoz7vln001dtl6gflvrx9gi	cmqoz300x0003tl6gwypx4hy6	\N	AFTER_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118293176-AFTER_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118293176-AFTER_REPAIR-prev.jpg	IMG20260620202124.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:51:33.18
cmqoz7w5g001ftl6gfeeuzx8j	cmqoz300x0003tl6gwypx4hy6	\N	AFTER_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118293868-AFTER_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118293868-AFTER_REPAIR-prev.jpg	IMG20260620202112.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:51:33.892
cmqoz7wo0001htl6gprvalzno	cmqoz300x0003tl6gwypx4hy6	\N	AFTER_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118294557-AFTER_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118294557-AFTER_REPAIR-prev.jpg	IMG20260620202057.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:51:34.561
cmqoz7xdn001jtl6gwngpf3zk	cmqoz300x0003tl6gwypx4hy6	\N	AFTER_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118295462-AFTER_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118295462-AFTER_REPAIR-prev.jpg	IMG20260620202050.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:51:35.483
cmqoz7xzn001ltl6gheag5h51	cmqoz300x0003tl6gwypx4hy6	\N	AFTER_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118296272-AFTER_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118296272-AFTER_REPAIR-prev.jpg	IMG20260620202040.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:51:36.275
cmqoz7yk8001ntl6g60wn72tj	cmqoz300x0003tl6gwypx4hy6	\N	AFTER_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118296978-AFTER_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118296978-AFTER_REPAIR-prev.jpg	IMG20260620201855.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:51:37.016
cmqoz7z2q001ptl6gn5cujk2f	cmqoz300x0003tl6gwypx4hy6	\N	AFTER_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118297673-AFTER_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118297673-AFTER_REPAIR-prev.jpg	IMG20260620201849.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:51:37.682
cmqoz7zlg001rtl6gic5kh1ii	cmqoz300x0003tl6gwypx4hy6	\N	AFTER_REPAIR	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118298353-AFTER_REPAIR.jpg	/uploads/vehicles/cmqoz300x0003tl6gwypx4hy6/1782118298353-AFTER_REPAIR-prev.jpg	IMG20260620201645.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 08:51:38.356
cmqozq3f4001xtl6ggq3hyx1z	cmqozomti001vtl6gvbh4zzxa	\N	BEFORE_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119143114-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119143114-BEFORE_REPAIR-prev.jpg	IMG20260621185414.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:05:43.12
cmqozq4ds001ztl6g3tpqj2yc	cmqozomti001vtl6gvbh4zzxa	\N	BEFORE_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119144365-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119144365-BEFORE_REPAIR-prev.jpg	IMG20260621185358.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:05:44.368
cmqozq5ih0021tl6gy45nmn0x	cmqozomti001vtl6gvbh4zzxa	\N	BEFORE_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119145828-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119145828-BEFORE_REPAIR-prev.jpg	IMG20260621185452.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:05:45.833
cmqozq7po0023tl6gyx5lntk8	cmqozomti001vtl6gvbh4zzxa	\N	BEFORE_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119148680-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119148680-BEFORE_REPAIR-prev.jpg	IMG20260621185441.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:05:48.684
cmqozq8k60025tl6gbwaortxv	cmqozomti001vtl6gvbh4zzxa	\N	BEFORE_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119149779-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119149779-BEFORE_REPAIR-prev.jpg	IMG20260621185435.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:05:49.782
cmqozq96p0027tl6gs5jv58r5	cmqozomti001vtl6gvbh4zzxa	\N	BEFORE_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119150590-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119150590-BEFORE_REPAIR-prev.jpg	IMG20260621185345.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:05:50.593
cmqozq9sc0029tl6g8k948ixr	cmqozomti001vtl6gvbh4zzxa	\N	BEFORE_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119151368-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119151368-BEFORE_REPAIR-prev.jpg	IMG20260621185336.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:05:51.372
cmqozqadm002btl6ghp3sdx7s	cmqozomti001vtl6gvbh4zzxa	\N	BEFORE_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119152135-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119152135-BEFORE_REPAIR-prev.jpg	IMG20260621185330.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:05:52.138
cmqozqau2002dtl6gkd8t0cat	cmqozomti001vtl6gvbh4zzxa	\N	BEFORE_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119152727-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119152727-BEFORE_REPAIR-prev.jpg	IMG20260621185320.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:05:52.73
cmqozqbsj002ftl6gradfriix	cmqozomti001vtl6gvbh4zzxa	\N	BEFORE_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119153968-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119153968-BEFORE_REPAIR-prev.jpg	IMG20260621185310.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:05:53.972
cmqozqcbv002htl6g4bqqvnrw	cmqozomti001vtl6gvbh4zzxa	\N	BEFORE_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119154664-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119154664-BEFORE_REPAIR-prev.jpg	IMG20260621185300.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:05:54.667
cmqozqcw4002jtl6gqjr3km8j	cmqozomti001vtl6gvbh4zzxa	\N	BEFORE_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119155393-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119155393-BEFORE_REPAIR-prev.jpg	IMG20260621185256.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:05:55.396
cmqozqdgm002ltl6gsfej8av9	cmqozomti001vtl6gvbh4zzxa	\N	BEFORE_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119156127-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119156127-BEFORE_REPAIR-prev.jpg	IMG20260621185248.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:05:56.134
cmqozqe2x002ntl6g3qtlhl1f	cmqozomti001vtl6gvbh4zzxa	\N	BEFORE_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119156933-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119156933-BEFORE_REPAIR-prev.jpg	IMG20260621185242.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:05:56.937
cmqozqenp002ptl6gpyeudb5l	cmqozomti001vtl6gvbh4zzxa	\N	BEFORE_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119157682-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119157682-BEFORE_REPAIR-prev.jpg	IMG20260621185238.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:05:57.685
cmqozrckb002rtl6gzfgc7usy	cmqozomti001vtl6gvbh4zzxa	\N	AFTER_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119201602-AFTER_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119201602-AFTER_REPAIR-prev.jpg	IMG20260622110918.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:06:41.627
cmqozrd4m002ttl6gj2waeoa5	cmqozomti001vtl6gvbh4zzxa	\N	AFTER_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119202355-AFTER_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119202355-AFTER_REPAIR-prev.jpg	IMG20260622110911.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:06:42.359
cmqozrdtc002vtl6gk3q7odsl	cmqozomti001vtl6gvbh4zzxa	\N	AFTER_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119203244-AFTER_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119203244-AFTER_REPAIR-prev.jpg	IMG20260622110908.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:06:43.248
cmqozreo4002xtl6g94uwqii6	cmqozomti001vtl6gvbh4zzxa	\N	AFTER_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119204353-AFTER_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119204353-AFTER_REPAIR-prev.jpg	IMG20260622110856.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:06:44.356
cmqozrfbm002ztl6gkngeeoni	cmqozomti001vtl6gvbh4zzxa	\N	AFTER_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119205199-AFTER_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119205199-AFTER_REPAIR-prev.jpg	IMG20260622110853.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:06:45.202
cmqozrfvr0031tl6gvqxv70sr	cmqozomti001vtl6gvbh4zzxa	\N	AFTER_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119205921-AFTER_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119205921-AFTER_REPAIR-prev.jpg	IMG20260622110849.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:06:45.927
cmqozrgp80033tl6gijwz8v9s	cmqozomti001vtl6gvbh4zzxa	\N	AFTER_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119206985-AFTER_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119206985-AFTER_REPAIR-prev.jpg	IMG20260622110844.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:06:46.988
cmqozrhhx0035tl6gah81pktp	cmqozomti001vtl6gvbh4zzxa	\N	AFTER_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119208016-AFTER_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119208016-AFTER_REPAIR-prev.jpg	IMG20260622110842.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:06:48.021
cmqozrif30037tl6gj471ffdp	cmqozomti001vtl6gvbh4zzxa	\N	AFTER_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119209210-AFTER_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119209210-AFTER_REPAIR-prev.jpg	IMG20260622110832.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:06:49.215
cmqozrj8p0039tl6ghmlt9pvu	cmqozomti001vtl6gvbh4zzxa	\N	AFTER_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119210278-AFTER_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119210278-AFTER_REPAIR-prev.jpg	IMG20260622110815.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:06:50.282
cmqozrjzs003btl6gausmgm6o	cmqozomti001vtl6gvbh4zzxa	\N	AFTER_REPAIR	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119211253-AFTER_REPAIR.jpg	/uploads/vehicles/cmqozomti001vtl6gvbh4zzxa/1782119211253-AFTER_REPAIR-prev.jpg	IMG20260622110811.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 09:06:51.256
cmqp6xeyg0005vz4h4o6qdata	cmqp6vaei0003vz4htp1wbdji	\N	BEFORE_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131241968-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131241968-BEFORE_REPAIR-prev.jpg	IMG20260517171556.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:27:21.976
cmqp6xfjd0007vz4hrf8j3qdd	cmqp6vaei0003vz4htp1wbdji	\N	BEFORE_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131242726-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131242726-BEFORE_REPAIR-prev.jpg	IMG20260517171605.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:27:22.729
cmqp6xg810009vz4h95x8q71t	cmqp6vaei0003vz4htp1wbdji	\N	BEFORE_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131243612-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131243612-BEFORE_REPAIR-prev.jpg	IMG20260517171612.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:27:23.618
cmqp6xgqa000bvz4h2fq1g6u2	cmqp6vaei0003vz4htp1wbdji	\N	BEFORE_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131244270-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131244270-BEFORE_REPAIR-prev.jpg	IMG20260517171621.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:27:24.274
cmqp6xhe3000dvz4hymim572p	cmqp6vaei0003vz4htp1wbdji	\N	BEFORE_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131245126-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131245126-BEFORE_REPAIR-prev.jpg	IMG20260517171625.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:27:25.131
cmqp6xi0e000fvz4ht9pd9zoj	cmqp6vaei0003vz4htp1wbdji	\N	BEFORE_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131245896-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131245896-BEFORE_REPAIR-prev.jpg	IMG20260517171638.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:27:25.935
cmqp6xikb000hvz4h74u73nc7	cmqp6vaei0003vz4htp1wbdji	\N	BEFORE_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131246648-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131246648-BEFORE_REPAIR-prev.jpg	IMG20260517171646.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:27:26.651
cmqp6xj8m000jvz4h800ek7vs	cmqp6vaei0003vz4htp1wbdji	\N	BEFORE_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131247523-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131247523-BEFORE_REPAIR-prev.jpg	IMG20260517171652.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:27:27.527
cmqp6xjva000lvz4h2d1gjc8z	cmqp6vaei0003vz4htp1wbdji	\N	BEFORE_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131248338-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131248338-BEFORE_REPAIR-prev.jpg	IMG20260517171658.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:27:28.342
cmqp6xkjn000nvz4h70tpgfrj	cmqp6vaei0003vz4htp1wbdji	\N	BEFORE_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131249215-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131249215-BEFORE_REPAIR-prev.jpg	IMG20260517171711.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:27:29.219
cmqp6xl4v000pvz4hfc39og40	cmqp6vaei0003vz4htp1wbdji	\N	BEFORE_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131249980-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131249980-BEFORE_REPAIR-prev.jpg	IMG20260517171717.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:27:29.983
cmqp6xlnt000rvz4hw2h1elb7	cmqp6vaei0003vz4htp1wbdji	\N	BEFORE_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131250662-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131250662-BEFORE_REPAIR-prev.jpg	IMG20260517171734.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:27:30.665
cmqp6xm4u000tvz4hgbo8wbeo	cmqp6vaei0003vz4htp1wbdji	\N	BEFORE_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131251259-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131251259-BEFORE_REPAIR-prev.jpg	IMG20260517171744.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:27:31.279
cmqp6xmog000vvz4h9y7p0p69	cmqp6vaei0003vz4htp1wbdji	\N	BEFORE_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131251981-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131251981-BEFORE_REPAIR-prev.jpg	IMG20260517171754.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:27:31.984
cmqp6xn8v000xvz4ho7ph1kwv	cmqp6vaei0003vz4htp1wbdji	\N	BEFORE_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131252717-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131252717-BEFORE_REPAIR-prev.jpg	IMG20260517171801.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:27:32.72
cmqp6xnty000zvz4hnxl5cgkx	cmqp6vaei0003vz4htp1wbdji	\N	BEFORE_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131253475-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131253475-BEFORE_REPAIR-prev.jpg	IMG20260517171811.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:27:33.479
cmqp6zaie0011vz4hq5groz0r	cmqp6vaei0003vz4htp1wbdji	\N	AFTER_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131329524-AFTER_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131329524-AFTER_REPAIR-prev.jpg	IMG20260622122028.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:28:49.527
cmqp6zb190013vz4h5jvf949f	cmqp6vaei0003vz4htp1wbdji	\N	AFTER_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131330202-AFTER_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131330202-AFTER_REPAIR-prev.jpg	IMG20260622121929.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:28:50.206
cmqp6zbmg0015vz4hi202p0oa	cmqp6vaei0003vz4htp1wbdji	\N	AFTER_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131330965-AFTER_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131330965-AFTER_REPAIR-prev.jpg	IMG20260622121923.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:28:50.968
cmqp6zc3r0017vz4hokizdqz6	cmqp6vaei0003vz4htp1wbdji	\N	AFTER_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131331588-AFTER_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131331588-AFTER_REPAIR-prev.jpg	IMG20260622121919.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:28:51.591
cmqp6zcmo0019vz4hysr730jz	cmqp6vaei0003vz4htp1wbdji	\N	AFTER_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131332270-AFTER_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131332270-AFTER_REPAIR-prev.jpg	IMG20260622121906.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:28:52.273
cmqp6zd34001bvz4h8jlgn16c	cmqp6vaei0003vz4htp1wbdji	\N	AFTER_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131332861-AFTER_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131332861-AFTER_REPAIR-prev.jpg	IMG20260622121902.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:28:52.864
cmqp6zdka001dvz4ha59d62f4	cmqp6vaei0003vz4htp1wbdji	\N	AFTER_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131333480-AFTER_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131333480-AFTER_REPAIR-prev.jpg	IMG20260622121849.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:28:53.483
cmqp6ze70001fvz4hqs0qg7ca	cmqp6vaei0003vz4htp1wbdji	\N	AFTER_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131334297-AFTER_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131334297-AFTER_REPAIR-prev.jpg	IMG20260622121845.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:28:54.301
cmqp6zf07001hvz4h5swqkkbt	cmqp6vaei0003vz4htp1wbdji	\N	AFTER_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131335323-AFTER_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131335323-AFTER_REPAIR-prev.jpg	IMG20260622121839.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:28:55.351
cmqp6zfoc001jvz4hvhmwrop8	cmqp6vaei0003vz4htp1wbdji	\N	AFTER_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131336215-AFTER_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131336215-AFTER_REPAIR-prev.jpg	IMG20260622121831.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:28:56.22
cmqp6zg7r001lvz4hbzbu70sr	cmqp6vaei0003vz4htp1wbdji	\N	AFTER_REPAIR	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131336898-AFTER_REPAIR.jpg	/uploads/vehicles/cmqp6vaei0003vz4htp1wbdji/1782131336898-AFTER_REPAIR-prev.jpg	IMG20260622121824.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-22 12:28:56.919
cmqrlg17u003lvz4h6l9h7heh	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276557597-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276557597-BEFORE_REPAIR-prev.jpg	IMG20260606172635.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:17.61
cmqrlg3rg003nvz4h3ysib3ws	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276560904-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276560904-BEFORE_REPAIR-prev.jpg	IMG20260606172731.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:20.908
cmqrlg79t003pvz4hl279tm3d	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276565451-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276565451-BEFORE_REPAIR-prev.jpg	IMG20260606172748.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:25.457
cmqrlg83r003rvz4hi1ov5p0b	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276566532-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276566532-BEFORE_REPAIR-prev.jpg	IMG20260606172801.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:26.536
cmqrlg8ut003tvz4heacyzg5x	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276567506-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276567506-BEFORE_REPAIR-prev.jpg	IMG20260606172857.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:27.51
cmqrlgbi0003vvz4howfgqjqx	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276570931-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276570931-BEFORE_REPAIR-prev.jpg	IMG20260606172903.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:30.936
cmqrlgcew003xvz4hjklujeck	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276572117-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276572117-BEFORE_REPAIR-prev.jpg	IMG20260606172913.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:32.121
cmqrlgd2o003zvz4hyi308nhc	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276572973-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276572973-BEFORE_REPAIR-prev.jpg	IMG20260606172922.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:32.976
cmqrlgdni0041vz4hjpmta76l	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276573723-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276573723-BEFORE_REPAIR-prev.jpg	IMG20260606172936.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:33.727
cmqrlge760043vz4hlf5supzr	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276574431-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276574431-BEFORE_REPAIR-prev.jpg	IMG20260606173215.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:34.435
cmqrlgeux0045vz4hc7svvg2c	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276575285-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276575285-BEFORE_REPAIR-prev.jpg	IMG20260606173221.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:35.289
cmqrlgff30047vz4h2y025ih8	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276576003-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276576003-BEFORE_REPAIR-prev.jpg	IMG20260606173227.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:36.015
cmqrlgfz80049vz4hantye0ky	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276576736-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276576736-BEFORE_REPAIR-prev.jpg	IMG20260604104648.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:36.74
cmqrlggk2004bvz4hvyntfi3u	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276577468-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276577468-BEFORE_REPAIR-prev.jpg	IMG20260604104653.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:37.49
cmqrlgh5y004dvz4h429dfjk7	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276578275-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276578275-BEFORE_REPAIR-prev.jpg	IMG20260604104700.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:38.278
cmqrlghot004fvz4hxi27ed63	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276578954-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276578954-BEFORE_REPAIR-prev.jpg	IMG20260604104708.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:38.957
cmqrlgiar004hvz4hiojyqfes	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276579743-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276579743-BEFORE_REPAIR-prev.jpg	IMG20260604104722.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:39.747
cmqrlgiu5004jvz4h5xumwqzz	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276580442-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276580442-BEFORE_REPAIR-prev.jpg	IMG20260604104728.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:40.446
cmqrlgjdf004lvz4hmni15xor	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276581136-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276581136-BEFORE_REPAIR-prev.jpg	IMG20260604104736.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:41.14
cmqrlgjw3004nvz4hj06ve4un	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276581809-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276581809-BEFORE_REPAIR-prev.jpg	IMG20260604104745.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:41.812
cmqrlgkn8004pvz4ha9lo9b7l	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276582784-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276582784-BEFORE_REPAIR-prev.jpg	IMG20260604104752.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:42.788
cmqrlgl8j004rvz4hhpv36nui	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276583551-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276583551-BEFORE_REPAIR-prev.jpg	IMG20260604104756.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:43.555
cmqrlglvu004tvz4hdzed3htz	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276584391-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276584391-BEFORE_REPAIR-prev.jpg	IMG20260604104804.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:44.394
cmqrlgmk7004vvz4ht5q17zus	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276585248-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276585248-BEFORE_REPAIR-prev.jpg	IMG20260604104821.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:45.271
cmqrlgn1v004xvz4h167dayuf	cmqrlc60z003jvz4hz9siycxv	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276585904-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276585904-BEFORE_REPAIR-prev.jpg	IMG20260604105533.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:49:45.907
cmqrli18x004zvz4hh0hu57qf	cmqrlc60z003jvz4hz9siycxv	\N	AFTER_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276650958-AFTER_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276650958-AFTER_REPAIR-prev.jpg	IMG20260623212704.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:50:50.961
cmqrli2240051vz4h1ezz4ref	cmqrlc60z003jvz4hz9siycxv	\N	AFTER_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276652008-AFTER_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276652008-AFTER_REPAIR-prev.jpg	IMG20260623213022.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:50:52.012
cmqrli2n30053vz4hcnkaucdq	cmqrlc60z003jvz4hz9siycxv	\N	AFTER_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276652764-AFTER_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276652764-AFTER_REPAIR-prev.jpg	IMG20260623213026.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:50:52.768
cmqrli38u0055vz4hhek3y1a5	cmqrlc60z003jvz4hz9siycxv	\N	AFTER_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276653548-AFTER_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276653548-AFTER_REPAIR-prev.jpg	IMG20260623213033.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:50:53.551
cmqrli3q90057vz4hug66sy0l	cmqrlc60z003jvz4hz9siycxv	\N	AFTER_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276654155-AFTER_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276654155-AFTER_REPAIR-prev.jpg	IMG20260623213039.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:50:54.178
cmqrli4au0059vz4hb4xan8ky	cmqrlc60z003jvz4hz9siycxv	\N	AFTER_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276654915-AFTER_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276654915-AFTER_REPAIR-prev.jpg	IMG20260623213046.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:50:54.918
cmqrli4yh005bvz4h8han0mx9	cmqrlc60z003jvz4hz9siycxv	\N	AFTER_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276655766-AFTER_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276655766-AFTER_REPAIR-prev.jpg	IMG20260623213104.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:50:55.769
cmqrli5j6005dvz4hh9i9plrb	cmqrlc60z003jvz4hz9siycxv	\N	AFTER_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276656511-AFTER_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276656511-AFTER_REPAIR-prev.jpg	IMG20260623213112.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:50:56.514
cmqrli619005fvz4hu5nby4e3	cmqrlc60z003jvz4hz9siycxv	\N	AFTER_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276657163-AFTER_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276657163-AFTER_REPAIR-prev.jpg	IMG20260623213117.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:50:57.166
cmqrli6lr005hvz4hr9pz5quv	cmqrlc60z003jvz4hz9siycxv	\N	AFTER_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276657899-AFTER_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276657899-AFTER_REPAIR-prev.jpg	IMG20260623213121.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:50:57.903
cmqrli7bt005jvz4h7be5dp2d	cmqrlc60z003jvz4hz9siycxv	\N	AFTER_REPAIR	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276658838-AFTER_REPAIR.jpg	/uploads/vehicles/cmqrlc60z003jvz4hz9siycxv/1782276658838-AFTER_REPAIR-prev.jpg	IMG20260623213128.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 04:50:58.842
cmqrlu2dp005ovz4haag339nl	cmqrlsu4t005mvz4hg67zm6z2	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277212294-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277212294-BEFORE_REPAIR-prev.jpg	IMG20260623124304.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:00:12.301
cmqrlu3u8005qvz4h5nnyv366	cmqrlsu4t005mvz4hg67zm6z2	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277214189-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277214189-BEFORE_REPAIR-prev.jpg	IMG20260623124307.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:00:14.193
cmqrlu4t4005svz4hwieofq0s	cmqrlsu4t005mvz4hg67zm6z2	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277215438-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277215438-BEFORE_REPAIR-prev.jpg	IMG20260623124313.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:00:15.448
cmqrlu5oz005uvz4hwk5hwdzv	cmqrlsu4t005mvz4hg67zm6z2	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277216587-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277216587-BEFORE_REPAIR-prev.jpg	IMG20260623124320.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:00:16.595
cmqrlvlf0005wvz4hgtqpu8i4	cmqrlsu4t005mvz4hg67zm6z2	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277283624-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277283624-BEFORE_REPAIR-prev.jpg	IMG20260623124326.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:01:23.628
cmqrlvm3p005yvz4h6ly8wait	cmqrlsu4t005mvz4hg67zm6z2	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277284514-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277284514-BEFORE_REPAIR-prev.jpg	IMG20260623124335.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:01:24.518
cmqrlvnwl0060vz4hljlxg3g0	cmqrlsu4t005mvz4hg67zm6z2	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277286850-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277286850-BEFORE_REPAIR-prev.jpg	IMG20260623124344.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:01:26.854
cmqrlvoqj0062vz4ht1ursgbz	cmqrlsu4t005mvz4hg67zm6z2	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277287929-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277287929-BEFORE_REPAIR-prev.jpg	IMG20260623124356.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:01:27.932
cmqrlvpbx0064vz4hi9i1ioo8	cmqrlsu4t005mvz4hg67zm6z2	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277288698-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277288698-BEFORE_REPAIR-prev.jpg	IMG20260623124401.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:01:28.701
cmqrlvpzm0066vz4h99rk8rv8	cmqrlsu4t005mvz4hg67zm6z2	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277289551-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277289551-BEFORE_REPAIR-prev.jpg	IMG20260623124407.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:01:29.555
cmqrlvqko0068vz4hl25c0x4c	cmqrlsu4t005mvz4hg67zm6z2	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277290309-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277290309-BEFORE_REPAIR-prev.jpg	IMG20260623124420.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:01:30.312
cmqrlvr63006avz4hw54iet32	cmqrlsu4t005mvz4hg67zm6z2	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277291080-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277291080-BEFORE_REPAIR-prev.jpg	IMG20260623124556.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:01:31.084
cmqrlvrmd006cvz4h6tn9gw3g	cmqrlsu4t005mvz4hg67zm6z2	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277291666-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277291666-BEFORE_REPAIR-prev.jpg	IMG20260623124656.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:01:31.67
cmqrlvs2t006evz4ha3c2fhov	cmqrlsu4t005mvz4hg67zm6z2	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277292258-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277292258-BEFORE_REPAIR-prev.jpg	IMG20260623124659.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:01:32.261
cmqrlvsn2006gvz4hb58hcp9g	cmqrlsu4t005mvz4hg67zm6z2	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277292987-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277292987-BEFORE_REPAIR-prev.jpg	IMG20260623124703.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:01:32.991
cmqrlvta5006ivz4hgqtrf0za	cmqrlsu4t005mvz4hg67zm6z2	\N	BEFORE_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277293817-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277293817-BEFORE_REPAIR-prev.jpg	IMG20260623124712.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:01:33.821
cmqrlwjbl006kvz4hkyb23ry1	cmqrlsu4t005mvz4hg67zm6z2	\N	AFTER_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277327564-AFTER_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277327564-AFTER_REPAIR-prev.jpg	IMG20260624075812.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:02:07.569
cmqrlwjza006mvz4hbmoeswlk	cmqrlsu4t005mvz4hg67zm6z2	\N	AFTER_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277328418-AFTER_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277328418-AFTER_REPAIR-prev.jpg	IMG20260624075759.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:02:08.422
cmqrlwkpi006ovz4hcu1v22lm	cmqrlsu4t005mvz4hg67zm6z2	\N	AFTER_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277329363-AFTER_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277329363-AFTER_REPAIR-prev.jpg	IMG20260624075753.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:02:09.367
cmqrlwlcf006qvz4higx6ra51	cmqrlsu4t005mvz4hg67zm6z2	\N	AFTER_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277330188-AFTER_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277330188-AFTER_REPAIR-prev.jpg	IMG20260624075746.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:02:10.191
cmqrlwm4s006svz4hbzjz3p72	cmqrlsu4t005mvz4hg67zm6z2	\N	AFTER_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277331209-AFTER_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277331209-AFTER_REPAIR-prev.jpg	IMG20260624075737.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:02:11.213
cmqrlwmn7006uvz4hgpgq69h1	cmqrlsu4t005mvz4hg67zm6z2	\N	AFTER_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277331872-AFTER_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277331872-AFTER_REPAIR-prev.jpg	IMG20260624075727.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:02:11.876
cmqrlwn8u006wvz4hf6gkf1u6	cmqrlsu4t005mvz4hg67zm6z2	\N	AFTER_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277332651-AFTER_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277332651-AFTER_REPAIR-prev.jpg	IMG20260624075714.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:02:12.654
cmqrlwnuu006yvz4hzrh3nzxx	cmqrlsu4t005mvz4hg67zm6z2	\N	AFTER_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277333419-AFTER_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277333419-AFTER_REPAIR-prev.jpg	IMG20260624075706.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:02:13.447
cmqrlwog90070vz4hrh48qtyn	cmqrlsu4t005mvz4hg67zm6z2	\N	AFTER_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277334213-AFTER_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277334213-AFTER_REPAIR-prev.jpg	IMG20260624075659.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:02:14.217
cmqrlwp590072vz4h3fzvmzwj	cmqrlsu4t005mvz4hg67zm6z2	\N	AFTER_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277335114-AFTER_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277335114-AFTER_REPAIR-prev.jpg	IMG20260624075651.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:02:15.118
cmqrlwptl0074vz4h4fq1jtx2	cmqrlsu4t005mvz4hg67zm6z2	\N	AFTER_REPAIR	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277335989-AFTER_REPAIR.jpg	/uploads/vehicles/cmqrlsu4t005mvz4hg67zm6z2/1782277335989-AFTER_REPAIR-prev.jpg	IMG20260624075644.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-24 05:02:15.993
cmqt4e3o8000o2wwoup4ikqf7	cmqj19t6q00g08wpzqf0w4xlx	\N	AFTER_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782368846353-AFTER_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782368846353-AFTER_REPAIR-prev.jpg	IMG20260624171831.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-25 06:27:26.36
cmqt4e4wi000q2wwoloo5ra7u	cmqj19t6q00g08wpzqf0w4xlx	\N	AFTER_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782368847949-AFTER_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782368847949-AFTER_REPAIR-prev.jpg	IMG20260624171804.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-25 06:27:27.954
cmqt4e622000s2wwokoplf774	cmqj19t6q00g08wpzqf0w4xlx	\N	AFTER_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782368849446-AFTER_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782368849446-AFTER_REPAIR-prev.jpg	IMG20260624171756.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-25 06:27:29.451
cmqt4e6xd000u2wwoutfn1ccg	cmqj19t6q00g08wpzqf0w4xlx	\N	AFTER_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782368850555-AFTER_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782368850555-AFTER_REPAIR-prev.jpg	IMG20260624171748.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-25 06:27:30.577
cmqt4e7va000w2wwo1zamdeq0	cmqj19t6q00g08wpzqf0w4xlx	\N	AFTER_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782368851793-AFTER_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782368851793-AFTER_REPAIR-prev.jpg	IMG20260624171737.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-25 06:27:31.798
cmqt4e8qj000y2wwongnshway	cmqj19t6q00g08wpzqf0w4xlx	\N	AFTER_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782368852893-AFTER_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782368852893-AFTER_REPAIR-prev.jpg	IMG20260624171727.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-25 06:27:32.923
cmqt4e9i700102wwoi48jrm0g	cmqj19t6q00g08wpzqf0w4xlx	\N	AFTER_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782368853913-AFTER_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782368853913-AFTER_REPAIR-prev.jpg	IMG20260624171718.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-25 06:27:33.919
cmqt4ea8h00122wwow06c6erl	cmqj19t6q00g08wpzqf0w4xlx	\N	AFTER_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782368854861-AFTER_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782368854861-AFTER_REPAIR-prev.jpg	IMG20260624171713.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-25 06:27:34.865
cmqt4eb5k00142wwouxiae8oe	cmqj19t6q00g08wpzqf0w4xlx	\N	AFTER_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782368856032-AFTER_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782368856032-AFTER_REPAIR-prev.jpg	IMG20260624171706.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-25 06:27:36.056
cmqt4ebwl00162wwoflz9lgh8	cmqj19t6q00g08wpzqf0w4xlx	\N	AFTER_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782368857025-AFTER_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782368857025-AFTER_REPAIR-prev.jpg	IMG20260624171659.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-25 06:27:37.029
cmqt4ecnd00182wwot9eu2ias	cmqj19t6q00g08wpzqf0w4xlx	\N	AFTER_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782368857989-AFTER_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782368857989-AFTER_REPAIR-prev.jpg	IMG20260624171654.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-25 06:27:37.993
cmqw3sx19004y2wwoz98bn4yj	cmqw3rlu9004w2wwo4mt9oo58	\N	FRONT	/uploads/vehicles/cmqw3rlu9004w2wwo4mt9oo58/1782549256501-FRONT.jpg	/uploads/vehicles/cmqw3rlu9004w2wwo4mt9oo58/1782549256501-FRONT-prev.jpg	1000264392.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-27 08:34:16.509
cmqw3sxr600502wwoitynr8eg	cmqw3rlu9004w2wwo4mt9oo58	\N	FRONT	/uploads/vehicles/cmqw3rlu9004w2wwo4mt9oo58/1782549257440-FRONT.jpg	/uploads/vehicles/cmqw3rlu9004w2wwo4mt9oo58/1782549257440-FRONT-prev.jpg	1000264394.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-27 08:34:17.442
cmqxjwk6q005t2wwozxr16ymw	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636766511-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636766511-BEFORE_REPAIR-prev.jpg	IMG20260627174311.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:52:46.515
cmqxjwlcr005v2wwo6sfjb15y	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636768000-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636768000-BEFORE_REPAIR-prev.jpg	IMG20260627174300.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:52:48.027
cmqxjwm3b005x2wwoe6a0v19g	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636768980-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636768980-BEFORE_REPAIR-prev.jpg	IMG20260627174251.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:52:48.983
cmqxjwmwj005z2wwor07xjeci	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636770012-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636770012-BEFORE_REPAIR-prev.jpg	IMG20260627174235.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:52:50.035
cmqxjwo5800612wwo1fzzdj7q	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636771641-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636771641-BEFORE_REPAIR-prev.jpg	IMG20260625171823.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:52:51.644
cmqxjwqb200652wwos4toi6fl	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636774444-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636774444-BEFORE_REPAIR-prev.jpg	IMG20260625171655.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:52:54.446
cmqxjwr7200672wwovqylzjk5	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636775595-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636775595-BEFORE_REPAIR-prev.jpg	IMG20260625171637.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:52:55.599
cmqxjws5s00692wwovmhq16jp	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636776837-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636776837-BEFORE_REPAIR-prev.jpg	IMG20260625171629.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:52:56.848
cmqxjwti1006b2wworokeubtl	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636778582-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636778582-BEFORE_REPAIR-prev.jpg	IMG20260625171625.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:52:58.586
cmqxjwugn006d2wwopze1zbih	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636779828-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636779828-BEFORE_REPAIR-prev.jpg	IMG20260625171617.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:52:59.831
cmqxjwv80006f2wworf9kkqjf	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636780796-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636780796-BEFORE_REPAIR-prev.jpg	IMG20260625171611.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:00.817
cmqxjwvyr006h2wwop02xq5hy	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636781775-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636781775-BEFORE_REPAIR-prev.jpg	IMG20260625171607.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:01.779
cmqxjwx0j006j2wwor87fzg42	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636783136-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636783136-BEFORE_REPAIR-prev.jpg	IMG20260625171601.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:03.14
cmqxjwxtn006l2wwokpbdeozb	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636784184-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636784184-BEFORE_REPAIR-prev.jpg	IMG20260625171554.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:04.188
cmqxjwykl006n2wwog8z8vf19	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636785154-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636785154-BEFORE_REPAIR-prev.jpg	IMG20260625171547.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:05.158
cmqxjwzae006p2wwosb24vrr1	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636786082-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636786082-BEFORE_REPAIR-prev.jpg	IMG20260625171543.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:06.087
cmqxjx002006r2wwowdf9l6st	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636787006-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636787006-BEFORE_REPAIR-prev.jpg	IMG20260625171540.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:07.011
cmqxjx0ht006t2wwo9ols7ps0	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636787645-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636787645-BEFORE_REPAIR-prev.jpg	IMG20260625171001.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:07.649
cmqxjx12h006v2wwodpawrs0b	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636788390-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636788390-BEFORE_REPAIR-prev.jpg	IMG20260625170952.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:08.393
cmqxjx1l0006x2wwod49kbxau	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636789058-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636789058-BEFORE_REPAIR-prev.jpg	IMG20260625170946.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:09.061
cmqxjx2hm006z2wwoa47td3wt	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636790231-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636790231-BEFORE_REPAIR-prev.jpg	IMG20260625170943.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:10.235
cmqxjx31700712wwof6rbg2r2	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636790936-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636790936-BEFORE_REPAIR-prev.jpg	IMG20260625170933.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:10.939
cmqxjx3ha00732wwo13zbvacs	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636791516-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636791516-BEFORE_REPAIR-prev.jpg	IMG20260625170923.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:11.519
cmqxjx43500752wwoul47j1c1	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636792302-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636792302-BEFORE_REPAIR-prev.jpg	IMG20260625170916.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:12.305
cmqxjx4rs00772wwomiseunif	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636793188-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636793188-BEFORE_REPAIR-prev.jpg	IMG20260625170908.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:13.192
cmqxjx58o00792wwozwgy9mbu	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636793779-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636793779-BEFORE_REPAIR-prev.jpg	IMG20260625170905.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:13.8
cmqxjx5s7007b2wwopsjpnjvx	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636794500-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636794500-BEFORE_REPAIR-prev.jpg	IMG20260625170806.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:14.504
cmqxjx6kq007d2wwo9k1lvt0k	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636795525-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636795525-BEFORE_REPAIR-prev.jpg	IMG20260625170757.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:15.53
cmqxjx721007f2wwogheb1hkd	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636796150-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636796150-BEFORE_REPAIR-prev.jpg	IMG20260625170750.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:16.153
cmqxjx7pi007h2wwo7bpgt9ky	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636796994-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636796994-BEFORE_REPAIR-prev.jpg	IMG20260625170741.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:16.998
cmqxjx8b6007j2wwo288c334a	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636797775-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636797775-BEFORE_REPAIR-prev.jpg	IMG20260625170735.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:17.778
cmqxjx8th007l2wwo700bmk08	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636798418-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636798418-BEFORE_REPAIR-prev.jpg	IMG20260625170724.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:18.437
cmqxjx9h1007n2wwohzs9cnpk	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636799281-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636799281-BEFORE_REPAIR-prev.jpg	IMG20260625170719.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:19.285
cmqxjxa26007p2wwo1mupe3yx	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636800034-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636800034-BEFORE_REPAIR-prev.jpg	IMG20260625170712.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:20.047
cmqxjxaoy007r2wwoes1tyzqz	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636800862-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636800862-BEFORE_REPAIR-prev.jpg	IMG20260625170705.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:20.866
cmqxjxbbk007t2wwowyan3o8d	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636801677-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782636801677-BEFORE_REPAIR-prev.jpg	IMG20260625170659.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-28 08:53:21.68
cmqytzqpn007v2wwop9jhwjfm	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782714177231-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782714177231-BEFORE_REPAIR-prev.jpg	IMG20260629100741.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-29 06:22:57.275
cmqytzugv007x2wwo73p3ghlx	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782714182130-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782714182130-BEFORE_REPAIR-prev.jpg	IMG20260629100724.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-29 06:23:02.143
cmqytzweq007z2wwou8mjznq5	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782714184653-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782714184653-BEFORE_REPAIR-prev.jpg	IMG20260629100654.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-29 06:23:04.659
cmqytzxp900812wwoj0tzmuvz	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782714186326-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782714186326-BEFORE_REPAIR-prev.jpg	IMG20260629100646.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-29 06:23:06.332
cmqytzyu400832wwo68n6yvop	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782714187799-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782714187799-BEFORE_REPAIR-prev.jpg	IMG20260629100644.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-29 06:23:07.804
cmqyu001g00852wwo6tei0uqk	cmqj19t6q00g08wpzqf0w4xlx	\N	BEFORE_REPAIR	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782714189360-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqj19t6q00g08wpzqf0w4xlx/1782714189360-BEFORE_REPAIR-prev.jpg	IMG20260629100639.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-29 06:23:09.364
cmr0o8upn0001aru8766ghp3b	cmqxju2qn005p2wwobm7dz5cn	\N	BEFORE_REPAIR	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782825457014-BEFORE_REPAIR.jpg	/uploads/vehicles/cmqxju2qn005p2wwobm7dz5cn/1782825457014-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-27 at 5.46.58 PM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 13:17:37.019
cmr0r5250000fsqsqaspz1df7	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830318863-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830318863-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.31 PM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:38.869
cmr0r536w000nsqsqlrlo9bbr	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830320230-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830320230-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.32 PM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:40.233
cmr0r53gj000psqsq6afo3vwo	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830320577-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830320577-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.32 PM (2).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:40.58
cmr0r53r1000rsqsqk77oz8om	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830320955-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830320955-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.32 PM (3).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:40.958
cmr0r5420000tsqsq5g6l5yb3	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830321351-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830321351-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.32 PM (4).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:41.353
cmr0r54at000vsqsqhk9lwbsr	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830321667-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830321667-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.32 PM (5).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:41.67
cmr0r54h3000xsqsqg2i5s01k	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830321893-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830321893-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.32 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:41.895
cmr0r54me000zsqsqbp3x1wyu	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830322084-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830322084-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.33 PM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:42.087
cmr0r54ug0011sqsqk0uiinhn	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830322374-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830322374-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.33 PM (2).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:42.376
cmr0r54zx0013sqsqhl407l56	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830322571-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830322571-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.33 PM (3).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:42.573
cmr0r556q0015sqsqdia2hwiw	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830322816-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830322816-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.33 PM (4).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:42.818
cmr0r55bz0017sqsq445otfml	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830323005-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830323005-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.33 PM (5).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:43.007
cmr0r55hb0019sqsqz5nvctj4	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830323197-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830323197-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.33 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:43.199
cmr0r55ov001bsqsqnnm1u89w	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830323469-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830323469-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.34 PM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:43.472
cmr0r55wh001dsqsqmuh9ywn7	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830323743-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830323743-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.34 PM (2).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:43.745
cmr0r5645001fsqsqo1lsmaq0	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830324019-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830324019-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.34 PM (3).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:44.021
cmr0r56o5001hsqsqbqnuq1ve	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830324668-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830324668-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.34 PM (4).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:44.741
cmr0r56vg001jsqsqonq2aze0	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830325001-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830325001-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.34 PM (5).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:45.004
cmr0r572o001lsqsqfwl1d3hp	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830325263-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830325263-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.34 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:45.265
cmr0r57bc001nsqsqhxi83dni	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830325574-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830325574-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.35 PM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:45.576
cmr0r57h5001psqsqi6dprt08	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830325783-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830325783-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.35 PM (2).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:45.785
cmr0r57p5001rsqsqu5n5byo9	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830326071-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830326071-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.35 PM (3).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:46.073
cmr0r57va001tsqsqkrcztsim	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830326292-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830326292-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.35 PM (4).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:46.295
cmr0r583y001vsqsqcvub076x	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830326604-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830326604-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.35 PM (5).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:46.606
cmr0r58a1001xsqsqpwrlt07g	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830326823-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830326823-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.35 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:46.825
cmr0r58gb001zsqsqpaq8q0ay	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830327048-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830327048-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.36 PM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:47.051
cmr0r58m60021sqsqkis3l2oi	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830327260-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830327260-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.36 PM (2).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:47.262
cmr0r58t90023sqsqhax3kk1a	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830327515-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830327515-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.36 PM (3).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:47.517
cmr0r58zx0025sqsqtihtvk47	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830327755-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830327755-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.36 PM (4).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:47.757
cmr0r597f0027sqsqlut0zf5l	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830328025-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830328025-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.36 PM (5).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:48.027
cmr0r59rf0029sqsq349oxyy8	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830328744-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830328744-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.36 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:48.747
cmr0r59xa002bsqsq5n6z4rhe	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830328956-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830328956-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.37 PM (1).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:48.958
cmr0r5a3r002dsqsqqikvl66g	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830329189-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830329189-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.37 PM (2).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:49.192
cmr0r5agv002fsqsqmjp59ftw	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830329653-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830329653-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.37 PM (3).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:49.664
cmr0r5asp002hsqsqf4vn1va1	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830330082-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830330082-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.37 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:38:50.089
cmr0r61fr002jsqsqmmhr4tym	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830364612-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830364612-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.31 PM.jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:39:24.615
cmr0r8uov002lsqsqslxgdyze	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830495837-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830495837-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.31 PM (2).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:41:35.84
cmr0r8uvs002nsqsqvr0krajj	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830496085-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830496085-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.31 PM (3).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:41:36.089
cmr0r8v0n002psqsqgvacisc2	cmr0r42zw000dsqsq88gba0lm	\N	BEFORE_REPAIR	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830496260-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr0r42zw000dsqsq88gba0lm/1782830496260-BEFORE_REPAIR-prev.jpg	WhatsApp Image 2026-06-17 at 6.22.32 PM (3).jpeg	\N	cmpin4rx8001sjvxb86fd2np5	2026-06-30 14:41:36.263
cmr1lz0k0001wqowup6dzk0mp	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882104955-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882104955-BEFORE_REPAIR-prev.jpg	IMG20260616172525.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:01:44.975
cmr1lz1x1001yqowu9yg2wbby	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882106737-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882106737-BEFORE_REPAIR-prev.jpg	IMG20260616172649.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:01:46.741
cmr1lz3120020qowu0oaninq9	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882108178-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882108178-BEFORE_REPAIR-prev.jpg	IMG20260616180811.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:01:48.182
cmr1lz45h0022qowumgsl3i5g	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882109630-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882109630-BEFORE_REPAIR-prev.jpg	IMG20260616180758.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:01:49.637
cmr1lz55c0024qowuy8sl4dbn	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882110923-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882110923-BEFORE_REPAIR-prev.jpg	IMG20260616172508.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:01:50.928
cmr1lz61e0026qowuiodxzzc5	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882112075-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882112075-BEFORE_REPAIR-prev.jpg	IMG20260616172503.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:01:52.082
cmr1lz6qa0028qowu5t0rfhe0	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882112974-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882112974-BEFORE_REPAIR-prev.jpg	IMG20260616172454.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:01:52.978
cmr1lz7pa002aqowurprf2xdk	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882114230-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882114230-BEFORE_REPAIR-prev.jpg	IMG20260616172447.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:01:54.238
cmr1lz8an002cqowubxagvvc6	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882114998-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882114998-BEFORE_REPAIR-prev.jpg	IMG20260616172435.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:01:55.007
cmr1lz9ou002eqowua1vr10sp	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882116810-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882116810-BEFORE_REPAIR-prev.jpg	IMG20260616172411.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:01:56.814
cmr1lzacz002gqowusvzwdq0n	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882117680-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882117680-BEFORE_REPAIR-prev.jpg	IMG20260616172402.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:01:57.684
cmr1lzb7y002iqowuvahfkgcx	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882118795-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882118795-BEFORE_REPAIR-prev.jpg	IMG20260616172357.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:01:58.799
cmr1lzbt5002kqowuw3xnqe4y	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882119557-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882119557-BEFORE_REPAIR-prev.jpg	IMG20260616172352.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:01:59.562
cmr1lzcke002mqowuii51lkpb	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882120539-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882120539-BEFORE_REPAIR-prev.jpg	IMG20260616172349.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:02:00.542
cmr1lzd7v002oqowuxlc953l1	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882121382-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882121382-BEFORE_REPAIR-prev.jpg	IMG20260616172322.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:02:01.387
cmr1lze9r002qqowulxrna5yr	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882122747-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882122747-BEFORE_REPAIR-prev.jpg	IMG20260616172318.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:02:02.751
cmr1lzf77002sqowu67vaunsh	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882123952-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882123952-BEFORE_REPAIR-prev.jpg	IMG20260616172308.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:02:03.955
cmr1lzg5x002uqowuwbqbxob0	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882125201-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882125201-BEFORE_REPAIR-prev.jpg	IMG20260616172300.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:02:05.205
cmr1lzgzn002wqowu04k6c571	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882126269-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882126269-BEFORE_REPAIR-prev.jpg	IMG20260616172249.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:02:06.275
cmr1lzhpn002yqowuvi0qwkqd	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882127178-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882127178-BEFORE_REPAIR-prev.jpg	IMG20260616172239.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:02:07.211
cmr1lzide0030qowuov6ju08z	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882128061-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882128061-BEFORE_REPAIR-prev.jpg	IMG20260616172230.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:02:08.067
cmr1lzj990032qowuqrrdhtzj	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882129209-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882129209-BEFORE_REPAIR-prev.jpg	IMG20260616172221.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:02:09.214
cmr1lzk1e0034qowugyps8fc2	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882130220-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882130220-BEFORE_REPAIR-prev.jpg	IMG20260616172211.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:02:10.227
cmr1lzl970036qowua81hfzez	cmr1lw25o001uqowu3xg619e3	\N	BEFORE_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882131790-BEFORE_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882131790-BEFORE_REPAIR-prev.jpg	IMG20260616172204.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:02:11.798
cmr1m2rmd0038qowuwo5xbakl	cmr1lw25o001uqowu3xg619e3	\N	AFTER_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882280015-AFTER_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882280015-AFTER_REPAIR-prev.jpg	IMG20260628084659.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:04:40.021
cmr1m2s98003aqowuwkcgdlqp	cmr1lw25o001uqowu3xg619e3	\N	AFTER_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882280820-AFTER_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882280820-AFTER_REPAIR-prev.jpg	IMG20260628084628.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:04:40.845
cmr1m2sub003cqowu6cx1okvq	cmr1lw25o001uqowu3xg619e3	\N	AFTER_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882281600-AFTER_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882281600-AFTER_REPAIR-prev.jpg	IMG20260628084621.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:04:41.604
cmr1m2tha003eqowuo48n0d82	cmr1lw25o001uqowu3xg619e3	\N	AFTER_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882282400-AFTER_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882282400-AFTER_REPAIR-prev.jpg	IMG20260628084613.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:04:42.431
cmr1m2u09003gqowudds5gwyj	cmr1lw25o001uqowu3xg619e3	\N	AFTER_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882283110-AFTER_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882283110-AFTER_REPAIR-prev.jpg	IMG20260628084603.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:04:43.113
cmr1m2ul1003iqowurgo070yf	cmr1lw25o001uqowu3xg619e3	\N	AFTER_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882283858-AFTER_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882283858-AFTER_REPAIR-prev.jpg	IMG20260628084558.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:04:43.861
cmr1m2vbe003kqowunsute304	cmr1lw25o001uqowu3xg619e3	\N	AFTER_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882284807-AFTER_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882284807-AFTER_REPAIR-prev.jpg	IMG20260628084544.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:04:44.81
cmr1m2vxu003mqowuk48zbti9	cmr1lw25o001uqowu3xg619e3	\N	AFTER_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882285615-AFTER_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882285615-AFTER_REPAIR-prev.jpg	IMG20260628084540.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:04:45.618
cmr1m2wjo003oqowuwp5dh7wq	cmr1lw25o001uqowu3xg619e3	\N	AFTER_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882286384-AFTER_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882286384-AFTER_REPAIR-prev.jpg	IMG20260628084527.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:04:46.405
cmr1m2x5j003qqowu4thz25eh	cmr1lw25o001uqowu3xg619e3	\N	AFTER_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882287186-AFTER_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882287186-AFTER_REPAIR-prev.jpg	IMG20260628084520.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:04:47.191
cmr1m2xok003sqowu4c7wq61j	cmr1lw25o001uqowu3xg619e3	\N	AFTER_REPAIR	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882287853-AFTER_REPAIR.jpg	/uploads/vehicles/cmr1lw25o001uqowu3xg619e3/1782882287853-AFTER_REPAIR-prev.jpg	IMG20260628084513.jpg	\N	cmpin4rx8001sjvxb86fd2np5	2026-07-01 05:04:47.876
\.


--
-- Data for Name: Voucher; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Voucher" (id, number, type, date, narration, "refType", "refId", "postedAt", "createdAt") FROM stdin;
cmq1ylljb0032j78ekoth3t1p	JV-2026-0037	SALES	2026-06-06 06:15:31.656	Auto-post: KHT-DHI-10002	Invoice	cmq1ylli4002pj78egmulb9dr	2026-06-06 06:15:31.654	2026-06-06 06:15:31.656
cmq1ynhvn003aj78e085zqivq	JV-2026-0038	JOURNAL	2026-06-06 06:17:00.227	Reversal of SALES voucher JV-2026-0037	Invoice	cmq1ylli4002pj78egmulb9dr	2026-06-06 06:17:00.226	2026-06-06 06:17:00.227
cmq1ynhws003qj78el7gnidgp	JV-2026-0039	SALES	2026-06-06 06:17:00.268	Auto-post: KHT-DHI-10002	Invoice	cmq1ylli4002pj78egmulb9dr	2026-06-06 06:17:00.267	2026-06-06 06:17:00.268
cmq1yoore003xj78e3vdbyogc	JV-2026-0040	JOURNAL	2026-06-06 06:17:55.802	Reversal of SALES voucher JV-2026-0039	Invoice	cmq1ylli4002pj78egmulb9dr	2026-06-06 06:17:55.801	2026-06-06 06:17:55.802
cmq1yoosb0048j78enssswbfm	JV-2026-0041	SALES	2026-06-06 06:17:55.836	Auto-post: KHT-DHI-10002	Invoice	cmq1ylli4002pj78egmulb9dr	2026-06-06 06:17:55.835	2026-06-06 06:17:55.836
cmq22g8yb005wj78elsyqdrom	JV-2026-0042	SALES	2026-06-06 08:03:20.531	Auto-post: KHT-OUIC-10001	Invoice	cmq22g8xe005lj78ezzm7vc30	2026-06-06 08:03:20.53	2026-06-06 08:03:20.531
cmq22h30d0064j78e87k8rjt9	JV-2026-0043	JOURNAL	2026-06-06 08:03:59.486	Reversal of SALES voucher JV-2026-0042	Invoice	cmq22g8xe005lj78ezzm7vc30	2026-06-06 08:03:59.485	2026-06-06 08:03:59.486
cmq22h315006fj78ekt0whg41	JV-2026-0044	SALES	2026-06-06 08:03:59.513	Auto-post: KHT-OUIC-10001	Invoice	cmq22g8xe005lj78ezzm7vc30	2026-06-06 08:03:59.512	2026-06-06 08:03:59.513
cmq2iz0fo008jj78equwr4xrz	JV-2026-0045	SALES	2026-06-06 15:45:49.812	Auto-post: KHT-DHI-10003	Invoice	cmq2iz0ed0088j78ecwwflbfx	2026-06-06 15:45:49.811	2026-06-06 15:45:49.812
cmqdx0m2h00bxj78eal3ztn1n	JV-2026-0046	SALES	2026-06-14 15:04:27.065	Auto-post: TI-2026-0022	Invoice	cmqdx0m0z00bqj78e1p4w45fr	2026-06-14 15:04:27.064	2026-06-14 15:04:27.065
cmqdx0t8j00cbj78e3timdezr	RV-2026-0034	RECEIPT	2026-06-14 15:04:36.356	Customer receipt (CASH)	Payment	cmqdx0t7v00c6j78e3dtzgr88	2026-06-14 15:04:36.355	2026-06-14 15:04:36.356
cmqf9tkkk004zs3247su9f2pm	JV-2026-0047	SALES	2026-06-15 13:50:39.716	Auto-post: KHT-DHI-10004	Invoice	cmqf9tkjc004js324u19rma0x	2026-06-15 13:50:39.715	2026-06-15 13:50:39.716
cmqf9w63b0057s324skenvupk	JV-2026-0048	JOURNAL	2026-06-15 13:52:40.919	Reversal of SALES voucher JV-2026-0047	Invoice	cmqf9tkjc004js324u19rma0x	2026-06-15 13:52:40.918	2026-06-15 13:52:40.919
cmqf9w64m005qs32490fb5g98	JV-2026-0049	SALES	2026-06-15 13:52:40.967	Auto-post: KHT-DHI-10004	Invoice	cmqf9tkjc004js324u19rma0x	2026-06-15 13:52:40.965	2026-06-15 13:52:40.967
cmqf9xw2w005xs324jhb363xm	JV-2026-0050	JOURNAL	2026-06-15 13:54:01.256	Reversal of SALES voucher JV-2026-0049	Invoice	cmqf9tkjc004js324u19rma0x	2026-06-15 13:54:01.255	2026-06-15 13:54:01.256
cmqf9xw420068s324ocd5osgb	JV-2026-0051	SALES	2026-06-15 13:54:01.298	Auto-post: KHT-DHI-10004	Invoice	cmqf9tkjc004js324u19rma0x	2026-06-15 13:54:01.297	2026-06-15 13:54:01.298
cmqgsv6zm00938wpz3dg44yqm	JV-2026-0052	SALES	2026-06-16 15:31:34.307	Auto-post: KHT-DHI-10005	Invoice	cmqgsv6ye008v8wpz2bzjoz12	2026-06-16 15:31:34.305	2026-06-16 15:31:34.307
cmr1oserr006cqowuj3qx0qki	JV-2026-0053	SALES	2026-07-01 06:20:35.655	Auto-post: KHT-DHI-10006	Invoice	cmr1osepb005xqowu36uocmaj	2026-07-01 06:20:35.652	2026-07-01 06:20:35.655
cmr1ov35w006nqowuklsk7caw	JV-2026-0054	JOURNAL	2026-07-01 06:22:40.58	Reversal of SALES voucher JV-2026-0053	Invoice	cmr1osepb005xqowu36uocmaj	2026-07-01 06:22:40.579	2026-07-01 06:22:40.58
cmr1ov36x006yqowujzniac58	JV-2026-0055	SALES	2026-07-01 06:22:40.617	Auto-post: KHT-DHI-10006	Invoice	cmr1osepb005xqowu36uocmaj	2026-07-01 06:22:40.616	2026-07-01 06:22:40.617
\.


--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
25903c05-7a68-4f21-ad89-a5bfcaa40fad	2b46884f69ba6f32f2b17a68620504ec858544483c493a8a0119190b48217711	2026-05-23 17:46:43.927583+00	20260523174544_init	\N	\N	2026-05-23 17:46:43.43248+00	1
73708423-c4f4-488e-88ed-e496f0ec806a	ae4ca5f94f2e6b57f1b85c68a31639c838e1ac64223619becac8bf5697792876	2026-05-24 17:34:22.435984+00	20260524120000_add_insured_customer_type	\N	\N	2026-05-24 17:34:22.388922+00	1
da432146-4750-482c-9a30-3e642d6e7171	3c0ce760d9788db78d64a719fdb737e174d6fa390da40f6ba2de2b6a5e348f97	2026-06-03 05:17:08.613745+00	20260525120000_add_payment_allocations_and_credits	\N	\N	2026-06-03 05:17:08.465572+00	1
5d94411b-0f33-468c-95f5-1f14233f553d	ba80b3e2439fbf03920fbe9175fc3e0c5810ac6b7203d9a41eaad16ca03c7874	2026-06-03 05:17:08.735982+00	20260525130000_payments_allocations_and_credits	\N	\N	2026-06-03 05:17:08.61512+00	1
7c56fa60-057c-4dfc-9abd-fc2d9877277d	4c08e1f6aefc07360620fe78ab4a59d8924ff88f6f381cd75d84a3f33082e1d5	2026-06-03 07:55:29.448692+00	20260603120000_jobcard_checklist_jobtype	\N	\N	2026-06-03 07:55:29.425266+00	1
80203677-35dd-446a-872c-35491066d329	ab628ede0600aff3b9c1aa6c514841eb165279f89f9e4275e766d72dd9a2dbdd	2026-06-30 15:17:22.599151+00	20260630120000_jobcard_received_date	\N	\N	2026-06-30 15:17:22.580007+00	1
\.


--
-- Name: Account Account_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Account"
    ADD CONSTRAINT "Account_pkey" PRIMARY KEY (id);


--
-- Name: AuditLog AuditLog_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AuditLog"
    ADD CONSTRAINT "AuditLog_pkey" PRIMARY KEY (id);


--
-- Name: CreditApplication CreditApplication_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."CreditApplication"
    ADD CONSTRAINT "CreditApplication_pkey" PRIMARY KEY (id);


--
-- Name: CustomerCredit CustomerCredit_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."CustomerCredit"
    ADD CONSTRAINT "CustomerCredit_pkey" PRIMARY KEY (id);


--
-- Name: CustomerDocument CustomerDocument_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."CustomerDocument"
    ADD CONSTRAINT "CustomerDocument_pkey" PRIMARY KEY (id);


--
-- Name: Customer Customer_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Customer"
    ADD CONSTRAINT "Customer_pkey" PRIMARY KEY (id);


--
-- Name: DamageCategory DamageCategory_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."DamageCategory"
    ADD CONSTRAINT "DamageCategory_pkey" PRIMARY KEY (id);


--
-- Name: DamageMark DamageMark_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."DamageMark"
    ADD CONSTRAINT "DamageMark_pkey" PRIMARY KEY (id);


--
-- Name: DamageReport DamageReport_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."DamageReport"
    ADD CONSTRAINT "DamageReport_pkey" PRIMARY KEY (id);


--
-- Name: Department Department_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Department"
    ADD CONSTRAINT "Department_pkey" PRIMARY KEY (id);


--
-- Name: DocumentNumberSeries DocumentNumberSeries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."DocumentNumberSeries"
    ADD CONSTRAINT "DocumentNumberSeries_pkey" PRIMARY KEY (id);


--
-- Name: InsuranceClaim InsuranceClaim_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."InsuranceClaim"
    ADD CONSTRAINT "InsuranceClaim_pkey" PRIMARY KEY (id);


--
-- Name: InvoiceItem InvoiceItem_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."InvoiceItem"
    ADD CONSTRAINT "InvoiceItem_pkey" PRIMARY KEY (id);


--
-- Name: Invoice Invoice_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Invoice"
    ADD CONSTRAINT "Invoice_pkey" PRIMARY KEY (id);


--
-- Name: ItemCategory ItemCategory_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ItemCategory"
    ADD CONSTRAINT "ItemCategory_pkey" PRIMARY KEY (id);


--
-- Name: Item Item_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Item"
    ADD CONSTRAINT "Item_pkey" PRIMARY KEY (id);


--
-- Name: JobCardAssignment JobCardAssignment_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."JobCardAssignment"
    ADD CONSTRAINT "JobCardAssignment_pkey" PRIMARY KEY (id);


--
-- Name: JobCardItem JobCardItem_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."JobCardItem"
    ADD CONSTRAINT "JobCardItem_pkey" PRIMARY KEY (id);


--
-- Name: JobCardTask JobCardTask_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."JobCardTask"
    ADD CONSTRAINT "JobCardTask_pkey" PRIMARY KEY (id);


--
-- Name: JobCard JobCard_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."JobCard"
    ADD CONSTRAINT "JobCard_pkey" PRIMARY KEY (id);


--
-- Name: JobPriority JobPriority_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."JobPriority"
    ADD CONSTRAINT "JobPriority_pkey" PRIMARY KEY (id);


--
-- Name: JobStatus JobStatus_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."JobStatus"
    ADD CONSTRAINT "JobStatus_pkey" PRIMARY KEY (id);


--
-- Name: LedgerEntry LedgerEntry_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."LedgerEntry"
    ADD CONSTRAINT "LedgerEntry_pkey" PRIMARY KEY (id);


--
-- Name: PaymentAllocation PaymentAllocation_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PaymentAllocation"
    ADD CONSTRAINT "PaymentAllocation_pkey" PRIMARY KEY (id);


--
-- Name: Payment Payment_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Payment"
    ADD CONSTRAINT "Payment_pkey" PRIMARY KEY (id);


--
-- Name: PurchaseBillItem PurchaseBillItem_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PurchaseBillItem"
    ADD CONSTRAINT "PurchaseBillItem_pkey" PRIMARY KEY (id);


--
-- Name: PurchaseBill PurchaseBill_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PurchaseBill"
    ADD CONSTRAINT "PurchaseBill_pkey" PRIMARY KEY (id);


--
-- Name: QuotationItem QuotationItem_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."QuotationItem"
    ADD CONSTRAINT "QuotationItem_pkey" PRIMARY KEY (id);


--
-- Name: Quotation Quotation_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Quotation"
    ADD CONSTRAINT "Quotation_pkey" PRIMARY KEY (id);


--
-- Name: Setting Setting_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Setting"
    ADD CONSTRAINT "Setting_pkey" PRIMARY KEY (key);


--
-- Name: StickerTemplate StickerTemplate_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."StickerTemplate"
    ADD CONSTRAINT "StickerTemplate_pkey" PRIMARY KEY (id);


--
-- Name: StockMovement StockMovement_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."StockMovement"
    ADD CONSTRAINT "StockMovement_pkey" PRIMARY KEY (id);


--
-- Name: User User_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."User"
    ADD CONSTRAINT "User_pkey" PRIMARY KEY (id);


--
-- Name: VehiclePhoto VehiclePhoto_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."VehiclePhoto"
    ADD CONSTRAINT "VehiclePhoto_pkey" PRIMARY KEY (id);


--
-- Name: Vehicle Vehicle_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Vehicle"
    ADD CONSTRAINT "Vehicle_pkey" PRIMARY KEY (id);


--
-- Name: Voucher Voucher_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Voucher"
    ADD CONSTRAINT "Voucher_pkey" PRIMARY KEY (id);


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: Account_code_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Account_code_key" ON public."Account" USING btree (code);


--
-- Name: AuditLog_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "AuditLog_createdAt_idx" ON public."AuditLog" USING btree ("createdAt");


--
-- Name: AuditLog_entity_entityId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "AuditLog_entity_entityId_idx" ON public."AuditLog" USING btree (entity, "entityId");


--
-- Name: CreditApplication_creditId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "CreditApplication_creditId_idx" ON public."CreditApplication" USING btree ("creditId");


--
-- Name: CreditApplication_invoiceId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "CreditApplication_invoiceId_idx" ON public."CreditApplication" USING btree ("invoiceId");


--
-- Name: CreditApplication_voucherNumber_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "CreditApplication_voucherNumber_key" ON public."CreditApplication" USING btree ("voucherNumber");


--
-- Name: CustomerCredit_customerId_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "CustomerCredit_customerId_status_idx" ON public."CustomerCredit" USING btree ("customerId", status);


--
-- Name: CustomerCredit_sourcePaymentId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "CustomerCredit_sourcePaymentId_key" ON public."CustomerCredit" USING btree ("sourcePaymentId");


--
-- Name: Customer_code_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Customer_code_key" ON public."Customer" USING btree (code);


--
-- Name: Customer_insuranceCompanyId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Customer_insuranceCompanyId_idx" ON public."Customer" USING btree ("insuranceCompanyId");


--
-- Name: Customer_mobile_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Customer_mobile_idx" ON public."Customer" USING btree (mobile);


--
-- Name: Customer_name_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Customer_name_idx" ON public."Customer" USING btree (name);


--
-- Name: Customer_type_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Customer_type_idx" ON public."Customer" USING btree (type);


--
-- Name: Customer_vatin_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Customer_vatin_idx" ON public."Customer" USING btree (vatin);


--
-- Name: DamageCategory_name_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "DamageCategory_name_key" ON public."DamageCategory" USING btree (name);


--
-- Name: Department_name_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Department_name_key" ON public."Department" USING btree (name);


--
-- Name: DocumentNumberSeries_docType_active_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "DocumentNumberSeries_docType_active_idx" ON public."DocumentNumberSeries" USING btree ("docType", active);


--
-- Name: DocumentNumberSeries_docType_customerId_financialYear_branc_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "DocumentNumberSeries_docType_customerId_financialYear_branc_key" ON public."DocumentNumberSeries" USING btree ("docType", "customerId", "financialYear", "branchCode");


--
-- Name: Invoice_customerId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Invoice_customerId_idx" ON public."Invoice" USING btree ("customerId");


--
-- Name: Invoice_number_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Invoice_number_key" ON public."Invoice" USING btree (number);


--
-- Name: Invoice_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Invoice_status_idx" ON public."Invoice" USING btree (status);


--
-- Name: Invoice_type_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Invoice_type_idx" ON public."Invoice" USING btree (type);


--
-- Name: ItemCategory_name_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "ItemCategory_name_key" ON public."ItemCategory" USING btree (name);


--
-- Name: Item_barcode_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Item_barcode_key" ON public."Item" USING btree (barcode);


--
-- Name: Item_code_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Item_code_key" ON public."Item" USING btree (code);


--
-- Name: JobCardAssignment_jobCardId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "JobCardAssignment_jobCardId_idx" ON public."JobCardAssignment" USING btree ("jobCardId");


--
-- Name: JobCardAssignment_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "JobCardAssignment_userId_idx" ON public."JobCardAssignment" USING btree ("userId");


--
-- Name: JobCard_customerId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "JobCard_customerId_idx" ON public."JobCard" USING btree ("customerId");


--
-- Name: JobCard_number_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "JobCard_number_key" ON public."JobCard" USING btree (number);


--
-- Name: JobCard_qrPayload_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "JobCard_qrPayload_key" ON public."JobCard" USING btree ("qrPayload");


--
-- Name: JobCard_statusId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "JobCard_statusId_idx" ON public."JobCard" USING btree ("statusId");


--
-- Name: JobCard_vehicleId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "JobCard_vehicleId_idx" ON public."JobCard" USING btree ("vehicleId");


--
-- Name: JobPriority_name_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "JobPriority_name_key" ON public."JobPriority" USING btree (name);


--
-- Name: JobStatus_name_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "JobStatus_name_key" ON public."JobStatus" USING btree (name);


--
-- Name: LedgerEntry_accountId_date_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "LedgerEntry_accountId_date_idx" ON public."LedgerEntry" USING btree ("accountId", date);


--
-- Name: LedgerEntry_customerId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "LedgerEntry_customerId_idx" ON public."LedgerEntry" USING btree ("customerId");


--
-- Name: PaymentAllocation_invoiceId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "PaymentAllocation_invoiceId_idx" ON public."PaymentAllocation" USING btree ("invoiceId");


--
-- Name: PaymentAllocation_paymentId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "PaymentAllocation_paymentId_idx" ON public."PaymentAllocation" USING btree ("paymentId");


--
-- Name: PaymentAllocation_paymentId_invoiceId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "PaymentAllocation_paymentId_invoiceId_key" ON public."PaymentAllocation" USING btree ("paymentId", "invoiceId");


--
-- Name: Payment_customerId_date_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Payment_customerId_date_idx" ON public."Payment" USING btree ("customerId", date);


--
-- Name: Payment_voucherNumber_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Payment_voucherNumber_key" ON public."Payment" USING btree ("voucherNumber");


--
-- Name: PurchaseBill_number_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "PurchaseBill_number_key" ON public."PurchaseBill" USING btree (number);


--
-- Name: Quotation_customerId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Quotation_customerId_idx" ON public."Quotation" USING btree ("customerId");


--
-- Name: Quotation_number_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Quotation_number_key" ON public."Quotation" USING btree (number);


--
-- Name: Quotation_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Quotation_status_idx" ON public."Quotation" USING btree (status);


--
-- Name: StickerTemplate_name_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "StickerTemplate_name_key" ON public."StickerTemplate" USING btree (name);


--
-- Name: StockMovement_itemId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "StockMovement_itemId_createdAt_idx" ON public."StockMovement" USING btree ("itemId", "createdAt");


--
-- Name: User_email_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "User_email_key" ON public."User" USING btree (email);


--
-- Name: User_role_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "User_role_idx" ON public."User" USING btree (role);


--
-- Name: VehiclePhoto_jobCardId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "VehiclePhoto_jobCardId_idx" ON public."VehiclePhoto" USING btree ("jobCardId");


--
-- Name: VehiclePhoto_vehicleId_category_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "VehiclePhoto_vehicleId_category_idx" ON public."VehiclePhoto" USING btree ("vehicleId", category);


--
-- Name: Vehicle_code_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Vehicle_code_key" ON public."Vehicle" USING btree (code);


--
-- Name: Vehicle_customerId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Vehicle_customerId_idx" ON public."Vehicle" USING btree ("customerId");


--
-- Name: Vehicle_plateNumber_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Vehicle_plateNumber_idx" ON public."Vehicle" USING btree ("plateNumber");


--
-- Name: Voucher_number_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Voucher_number_key" ON public."Voucher" USING btree (number);


--
-- Name: Account Account_parentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Account"
    ADD CONSTRAINT "Account_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES public."Account"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: AuditLog AuditLog_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AuditLog"
    ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: CreditApplication CreditApplication_creditId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."CreditApplication"
    ADD CONSTRAINT "CreditApplication_creditId_fkey" FOREIGN KEY ("creditId") REFERENCES public."CustomerCredit"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: CreditApplication CreditApplication_invoiceId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."CreditApplication"
    ADD CONSTRAINT "CreditApplication_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES public."Invoice"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: CustomerCredit CustomerCredit_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."CustomerCredit"
    ADD CONSTRAINT "CustomerCredit_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public."Customer"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: CustomerCredit CustomerCredit_sourcePaymentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."CustomerCredit"
    ADD CONSTRAINT "CustomerCredit_sourcePaymentId_fkey" FOREIGN KEY ("sourcePaymentId") REFERENCES public."Payment"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: CustomerDocument CustomerDocument_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."CustomerDocument"
    ADD CONSTRAINT "CustomerDocument_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public."Customer"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Customer Customer_insuranceCompanyId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Customer"
    ADD CONSTRAINT "Customer_insuranceCompanyId_fkey" FOREIGN KEY ("insuranceCompanyId") REFERENCES public."Customer"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: DamageMark DamageMark_categoryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."DamageMark"
    ADD CONSTRAINT "DamageMark_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES public."DamageCategory"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: DamageMark DamageMark_damageReportId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."DamageMark"
    ADD CONSTRAINT "DamageMark_damageReportId_fkey" FOREIGN KEY ("damageReportId") REFERENCES public."DamageReport"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: DamageReport DamageReport_jobCardId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."DamageReport"
    ADD CONSTRAINT "DamageReport_jobCardId_fkey" FOREIGN KEY ("jobCardId") REFERENCES public."JobCard"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: DamageReport DamageReport_quotationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."DamageReport"
    ADD CONSTRAINT "DamageReport_quotationId_fkey" FOREIGN KEY ("quotationId") REFERENCES public."Quotation"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: DamageReport DamageReport_vehicleId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."DamageReport"
    ADD CONSTRAINT "DamageReport_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES public."Vehicle"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: DocumentNumberSeries DocumentNumberSeries_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."DocumentNumberSeries"
    ADD CONSTRAINT "DocumentNumberSeries_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public."Customer"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: InsuranceClaim InsuranceClaim_insuranceCompanyId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."InsuranceClaim"
    ADD CONSTRAINT "InsuranceClaim_insuranceCompanyId_fkey" FOREIGN KEY ("insuranceCompanyId") REFERENCES public."Customer"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: InvoiceItem InvoiceItem_invoiceId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."InvoiceItem"
    ADD CONSTRAINT "InvoiceItem_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES public."Invoice"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: InvoiceItem InvoiceItem_itemId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."InvoiceItem"
    ADD CONSTRAINT "InvoiceItem_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES public."Item"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Invoice Invoice_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Invoice"
    ADD CONSTRAINT "Invoice_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public."Customer"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Invoice Invoice_insuranceClaimId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Invoice"
    ADD CONSTRAINT "Invoice_insuranceClaimId_fkey" FOREIGN KEY ("insuranceClaimId") REFERENCES public."InsuranceClaim"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Invoice Invoice_jobCardId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Invoice"
    ADD CONSTRAINT "Invoice_jobCardId_fkey" FOREIGN KEY ("jobCardId") REFERENCES public."JobCard"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Invoice Invoice_vehicleId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Invoice"
    ADD CONSTRAINT "Invoice_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES public."Vehicle"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Item Item_categoryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Item"
    ADD CONSTRAINT "Item_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES public."ItemCategory"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: JobCardAssignment JobCardAssignment_departmentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."JobCardAssignment"
    ADD CONSTRAINT "JobCardAssignment_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES public."Department"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: JobCardAssignment JobCardAssignment_jobCardId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."JobCardAssignment"
    ADD CONSTRAINT "JobCardAssignment_jobCardId_fkey" FOREIGN KEY ("jobCardId") REFERENCES public."JobCard"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: JobCardAssignment JobCardAssignment_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."JobCardAssignment"
    ADD CONSTRAINT "JobCardAssignment_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: JobCardItem JobCardItem_itemId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."JobCardItem"
    ADD CONSTRAINT "JobCardItem_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES public."Item"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: JobCardItem JobCardItem_jobCardId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."JobCardItem"
    ADD CONSTRAINT "JobCardItem_jobCardId_fkey" FOREIGN KEY ("jobCardId") REFERENCES public."JobCard"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: JobCardTask JobCardTask_jobCardId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."JobCardTask"
    ADD CONSTRAINT "JobCardTask_jobCardId_fkey" FOREIGN KEY ("jobCardId") REFERENCES public."JobCard"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: JobCard JobCard_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."JobCard"
    ADD CONSTRAINT "JobCard_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public."Customer"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: JobCard JobCard_insuranceClaimId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."JobCard"
    ADD CONSTRAINT "JobCard_insuranceClaimId_fkey" FOREIGN KEY ("insuranceClaimId") REFERENCES public."InsuranceClaim"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: JobCard JobCard_priorityId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."JobCard"
    ADD CONSTRAINT "JobCard_priorityId_fkey" FOREIGN KEY ("priorityId") REFERENCES public."JobPriority"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: JobCard JobCard_statusId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."JobCard"
    ADD CONSTRAINT "JobCard_statusId_fkey" FOREIGN KEY ("statusId") REFERENCES public."JobStatus"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: JobCard JobCard_vehicleId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."JobCard"
    ADD CONSTRAINT "JobCard_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES public."Vehicle"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: LedgerEntry LedgerEntry_accountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."LedgerEntry"
    ADD CONSTRAINT "LedgerEntry_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES public."Account"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: LedgerEntry LedgerEntry_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."LedgerEntry"
    ADD CONSTRAINT "LedgerEntry_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public."Customer"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: LedgerEntry LedgerEntry_invoiceId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."LedgerEntry"
    ADD CONSTRAINT "LedgerEntry_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES public."Invoice"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: LedgerEntry LedgerEntry_voucherId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."LedgerEntry"
    ADD CONSTRAINT "LedgerEntry_voucherId_fkey" FOREIGN KEY ("voucherId") REFERENCES public."Voucher"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: PaymentAllocation PaymentAllocation_invoiceId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PaymentAllocation"
    ADD CONSTRAINT "PaymentAllocation_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES public."Invoice"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: PaymentAllocation PaymentAllocation_paymentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PaymentAllocation"
    ADD CONSTRAINT "PaymentAllocation_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES public."Payment"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Payment Payment_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Payment"
    ADD CONSTRAINT "Payment_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public."Customer"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Payment Payment_invoiceId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Payment"
    ADD CONSTRAINT "Payment_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES public."Invoice"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: PurchaseBillItem PurchaseBillItem_itemId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PurchaseBillItem"
    ADD CONSTRAINT "PurchaseBillItem_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES public."Item"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: PurchaseBillItem PurchaseBillItem_purchaseId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PurchaseBillItem"
    ADD CONSTRAINT "PurchaseBillItem_purchaseId_fkey" FOREIGN KEY ("purchaseId") REFERENCES public."PurchaseBill"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: QuotationItem QuotationItem_itemId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."QuotationItem"
    ADD CONSTRAINT "QuotationItem_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES public."Item"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: QuotationItem QuotationItem_quotationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."QuotationItem"
    ADD CONSTRAINT "QuotationItem_quotationId_fkey" FOREIGN KEY ("quotationId") REFERENCES public."Quotation"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Quotation Quotation_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Quotation"
    ADD CONSTRAINT "Quotation_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public."Customer"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Quotation Quotation_insuranceClaimId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Quotation"
    ADD CONSTRAINT "Quotation_insuranceClaimId_fkey" FOREIGN KEY ("insuranceClaimId") REFERENCES public."InsuranceClaim"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Quotation Quotation_vehicleId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Quotation"
    ADD CONSTRAINT "Quotation_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES public."Vehicle"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: StockMovement StockMovement_itemId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."StockMovement"
    ADD CONSTRAINT "StockMovement_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES public."Item"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: User User_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."User"
    ADD CONSTRAINT "User_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public."Customer"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: VehiclePhoto VehiclePhoto_jobCardId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."VehiclePhoto"
    ADD CONSTRAINT "VehiclePhoto_jobCardId_fkey" FOREIGN KEY ("jobCardId") REFERENCES public."JobCard"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: VehiclePhoto VehiclePhoto_uploadedById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."VehiclePhoto"
    ADD CONSTRAINT "VehiclePhoto_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: VehiclePhoto VehiclePhoto_vehicleId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."VehiclePhoto"
    ADD CONSTRAINT "VehiclePhoto_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES public."Vehicle"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Vehicle Vehicle_customerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Vehicle"
    ADD CONSTRAINT "Vehicle_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public."Customer"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- PostgreSQL database dump complete
--

\unrestrict bUpvf7wijVCnKokkt92T5CmMrAtwWAic9dJhHoFRFyOlpM7CCSZWrlG4OqJPWzk

