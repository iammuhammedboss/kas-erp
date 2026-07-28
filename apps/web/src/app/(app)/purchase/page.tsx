'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { DataTable } from '@/components/data-table';
import { fmtOmr, fmtDate } from '@/lib/format';
import { IconPlus } from '@/components/icons';

export default function PurchasePage() {
  const tNav = useTranslations('nav');
  const tc = useTranslations('common');
  const tDoc = useTranslations('doc');
  const { data, isLoading } = useQuery({
    queryKey: ['purchase-bills'],
    queryFn: () => api<{ items: any[]; total: number }>('/purchase-bills'),
  });

  return (
    <div className="space-y-3">
      <PageHeader
        title={tNav('purchase')}
        actions={
          <Link className="btn-primary btn-sm" href="/purchase/new">
            <IconPlus width={16} height={16} className="me-1" />
            {tc('create')}
          </Link>
        }
      />
      <DataTable
        loading={isLoading}
        rows={data?.items ?? []}
        columns={[
          {
            key: 'no',
            header: tDoc('number'),
            mobile: 'primary',
            render: (r: any) => <span className="font-mono">{r.number}</span>,
          },
          {
            key: 'supplier',
            header: tDoc('supplier'),
            mobile: 'secondary',
            render: (r: any) => r.supplier?.name ?? '—',
          },
          { key: 'date', header: tDoc('date'), render: (r: any) => fmtDate(r.date) },
          {
            key: 'total',
            header: tDoc('total'),
            mobile: 'meta',
            render: (r: any) => <span className="font-semibold">{fmtOmr(r.grandTotal)}</span>,
          },
          {
            key: 'paid',
            header: tDoc('paid'),
            mobile: 'meta',
            render: (r: any) => fmtOmr(r.paidTotal),
          },
        ]}
      />
    </div>
  );
}
