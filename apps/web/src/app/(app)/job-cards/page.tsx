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
import { fmtDate } from '@/lib/format';
import { IconPlus, IconSearch } from '@/components/icons';

export default function JobCardsPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const tNav = useTranslations('nav');
  const tCommon = useTranslations('common');
  const tDoc = useTranslations('doc');
  const { showError } = useToast();
  const confirm = useConfirm();
  const [q, setQ] = useState('');
  const { data, isLoading } = useQuery({
    queryKey: ['jobcards', q],
    queryFn: () => api<any>(`/job-cards?q=${encodeURIComponent(q)}`),
  });

  async function duplicate(id: string) {
    const copy = await api<{ id: string }>(`/job-cards/${id}/duplicate`, { method: 'POST' });
    router.push(`/job-cards/${copy.id}`);
  }
  async function remove(id: string) {
    if (!(await confirm(tCommon('confirmDelete')))) return;
    try {
      await api(`/job-cards/${id}`, { method: 'DELETE' });
      qc.invalidateQueries({ queryKey: ['jobcards'] });
    } catch (e: any) {
      showError(e.message);
    }
  }

  return (
    <div className="space-y-3">
      <PageHeader
        title={tNav('jobCards')}
        actions={
          <Link href="/job-cards/new" className="btn-primary btn-sm">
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
      <DataTable
        loading={isLoading}
        rows={data?.items ?? []}
        columns={[
          {
            key: 'no',
            header: tDoc('number'),
            mobile: 'primary',
            render: (r: any) => (
              <Link href={`/job-cards/${r.id}`} className="font-mono text-brand-700">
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
            key: 'veh',
            header: tDoc('vehicle'),
            mobile: 'secondary',
            render: (r: any) => (r.vehicle ? `${r.vehicle.plateNumber} ${r.vehicle.make}` : '—'),
          },
          {
            key: 'date',
            header: tDoc('date'),
            render: (r: any) => fmtDate(r.date),
          },
          {
            key: 'status',
            header: tDoc('status'),
            mobile: 'meta',
            render: (r: any) => (
              <span
                className="badge"
                style={{
                  background: (r.status?.color ?? '#e5e7eb') + '33',
                  color: r.status?.color ?? '#374151',
                }}
              >
                {r.status?.name ?? '—'}
              </span>
            ),
          },
          {
            key: 'priority',
            header: tDoc('priority'),
            render: (r: any) => r.priority?.name ?? '—',
          },
          {
            key: 'actions',
            header: '',
            className: 'text-end',
            render: (r: any) => (
              <RowActions
                actions={makeRowActions({
                  onEdit: () => router.push(`/job-cards/${r.id}/edit`),
                  onDuplicate: () => duplicate(r.id),
                  onDelete: () => remove(r.id),
                  deleteDisabled: !!r.closedAt,
                  deleteHint: r.closedAt ? 'Closed job cards cannot be deleted' : undefined,
                  labels: {
                    edit: tCommon('edit'),
                    duplicate: tCommon('duplicate'),
                    delete: tCommon('delete'),
                  },
                })}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
