'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { useConfirm } from '@/lib/confirm';
import { PageHeader } from '@/components/page-header';
import { DataTable } from '@/components/data-table';
import { RowActions, makeRowActions } from '@/components/row-actions';
import { fmtOmr, fmtDate } from '@/lib/format';
import { IconPlus, IconSearch } from '@/components/icons';

const STATUS_TONE: Record<string, string> = {
  OPEN: 'bg-amber-100 text-amber-700',
  PARTIAL: 'bg-sky-100 text-sky-700',
  PAID: 'bg-emerald-100 text-emerald-700',
  CANCELLED: 'bg-gray-100 text-gray-700',
};

export default function InvoicesPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const tNav = useTranslations('nav');
  const tCommon = useTranslations('common');
  const tDoc = useTranslations('doc');
  const { showError } = useToast();
  const confirm = useConfirm();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const { data, isLoading } = useQuery({
    queryKey: ['invoices', q, status],
    queryFn: () =>
      api<any>(`/invoices?q=${encodeURIComponent(q)}${status ? `&status=${status}` : ''}`),
  });
  const STATUSES = ['', 'OPEN', 'PARTIAL', 'PAID', 'CANCELLED'];

  async function duplicate(id: string) {
    const copy = await api<{ id: string }>(`/invoices/${id}/duplicate`, { method: 'POST' });
    router.push(`/invoices/${copy.id}`);
  }
  async function remove(id: string) {
    if (!(await confirm(tCommon('confirmDelete')))) return;
    try {
      await api(`/invoices/${id}`, { method: 'DELETE' });
      qc.invalidateQueries({ queryKey: ['invoices'] });
    } catch (e: any) {
      showError(e.message);
    }
  }

  return (
    <div className="space-y-3">
      <PageHeader
        title={tNav('invoices')}
        actions={
          <Link href="/invoices/new" className="btn-primary btn-sm">
            <IconPlus width={16} height={16} className="me-1" />
            {tCommon('create')}
          </Link>
        }
      />
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 start-0 grid w-10 place-items-center text-gray-400">
          <IconSearch width={18} height={18} />
        </span>
        <input
          className="input ps-10"
          placeholder={tCommon('search')}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {STATUSES.map((s) => (
          <button
            key={s || 'all'}
            onClick={() => setStatus(s)}
            className={
              'whitespace-nowrap rounded-full border px-3 py-1.5 text-xs ' +
              (status === s
                ? 'border-brand-600 bg-brand-600 text-white'
                : 'border-gray-200 bg-white text-gray-700')
            }
          >
            {s || tCommon('all')}
          </button>
        ))}
      </div>
      <DataTable
        loading={isLoading}
        rows={data?.items ?? []}
        columns={[
          {
            key: 'no',
            header: tDoc('number'),
            mobile: 'primary',
            render: (r: any) => (
              <Link href={`/invoices/${r.id}`} className="font-mono text-brand-700">
                {r.number}
              </Link>
            ),
          },
          {
            key: 'cust',
            header: tDoc('customer'),
            mobile: 'secondary',
            render: (r: any) => {
              if (r.customer?.type === 'INSURANCE') {
                const owner = r.insuranceClaim?.vehicleOwnerName ?? r.vehicle?.ownerName;
                return (
                  <div className="leading-tight">
                    <div className="text-violet-700">{r.customer.name}</div>
                    {owner && <div className="text-xs text-gray-500">{owner}</div>}
                  </div>
                );
              }
              return r.customer?.name;
            },
          },
          {
            key: 'type',
            header: tDoc('type'),
            mobile: 'secondary',
            render: (r: any) => <span className="chip">{r.type.replace(/_/g, ' ')}</span>,
          },
          {
            key: 'date',
            header: tDoc('date'),
            render: (r: any) => fmtDate(r.date),
          },
          {
            key: 'total',
            header: tDoc('total'),
            mobile: 'meta',
            render: (r: any) => <span className="font-semibold">{fmtOmr(r.grandTotal)}</span>,
          },
          {
            key: 'status',
            header: tDoc('status'),
            mobile: 'meta',
            render: (r: any) => (
              <span className={`badge ${STATUS_TONE[r.status] || 'bg-gray-100 text-gray-700'}`}>
                {r.status}
              </span>
            ),
          },
          {
            key: 'actions',
            header: '',
            className: 'text-end',
            render: (r: any) => {
              const canDelete =
                Number(r.paidTotal) === 0 &&
                (r.type === 'PROFORMA_INVOICE' || r.status === 'CANCELLED');
              return (
                <RowActions
                  actions={makeRowActions({
                    onEdit: () => router.push(`/invoices/${r.id}/edit`),
                    onDuplicate: () => duplicate(r.id),
                    onDelete: () => remove(r.id),
                    deleteDisabled: !canDelete,
                    deleteHint: !canDelete
                      ? 'Cancel posted invoice or remove payments before deleting'
                      : undefined,
                    labels: {
                      edit: tCommon('edit'),
                      duplicate: tCommon('duplicate'),
                      delete: tCommon('delete'),
                    },
                  })}
                />
              );
            },
          },
        ]}
      />
    </div>
  );
}
