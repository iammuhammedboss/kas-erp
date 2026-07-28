'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api, openAuthedFile } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { DataTable } from '@/components/data-table';
import { fmtOmr, fmtDate } from '@/lib/format';

interface Payment {
  id: string;
  voucherNumber?: string | null;
  date: string;
  method: string;
  reference?: string | null;
  amount: string | number;
  customer?: { id: string; name: string; code?: string } | null;
  allocations?: { invoice?: { number?: string } | null; amount: string | number }[];
}

export default function ReceiptsPage() {
  const tr = useTranslations('receipts');
  const { data, isLoading } = useQuery({
    queryKey: ['payments'],
    queryFn: () => api<{ items: Payment[] }>('/payments?pageSize=100'),
  });
  const items = data?.items ?? [];

  return (
    <div className="space-y-3">
      <PageHeader title={tr('title')} subtitle={tr('subtitle')} />
      <DataTable
        loading={isLoading}
        rows={items}
        empty={tr('empty')}
        columns={[
          {
            key: 'number',
            header: tr('number'),
            mobile: 'primary',
            render: (p: Payment) => (
              <span className="font-mono">{p.voucherNumber ?? p.id.slice(-8).toUpperCase()}</span>
            ),
          },
          {
            key: 'date',
            header: tr('date'),
            mobile: 'meta',
            render: (p: Payment) => fmtDate(p.date),
          },
          {
            key: 'customer',
            header: tr('customer'),
            mobile: 'secondary',
            render: (p: Payment) => p.customer?.name ?? '—',
          },
          {
            key: 'method',
            header: tr('method'),
            mobile: 'secondary',
            render: (p: Payment) => p.method,
          },
          {
            key: 'amount',
            header: tr('amount'),
            className: 'text-end',
            mobile: 'meta',
            render: (p: Payment) => <span className="font-semibold">{fmtOmr(p.amount)}</span>,
          },
          {
            key: 'actions',
            header: '',
            className: 'text-end',
            render: (p: Payment) => (
              <button
                className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-1 text-xs hover:bg-gray-100"
                onClick={() => openAuthedFile(`/payments/${p.id}/receipt`).catch(() => {})}
              >
                {tr('receipt')}
              </button>
            ),
          },
        ]}
      />
    </div>
  );
}
