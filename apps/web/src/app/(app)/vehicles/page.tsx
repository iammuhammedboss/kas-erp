'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { DataTable } from '@/components/data-table';
import { IconPlus, IconSearch } from '@/components/icons';

export default function VehiclesPage() {
  const tCommon = useTranslations('common');
  const tNav = useTranslations('nav');
  const tTable = useTranslations('table');
  const [q, setQ] = useState('');
  const { data, isLoading } = useQuery({
    queryKey: ['vehicles', q],
    queryFn: () => api<any>(`/vehicles?q=${encodeURIComponent(q)}`),
  });

  return (
    <div className="space-y-3">
      <PageHeader
        title={tNav('vehicles')}
        actions={
          <Link href="/vehicles/new" className="btn-primary btn-sm">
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
            key: 'plate',
            header: tTable('plate'),
            mobile: 'primary',
            render: (r: any) => (
              <Link href={`/vehicles/${r.id}`} className="text-brand-700">
                {r.plateNumber}
              </Link>
            ),
          },
          {
            key: 'make',
            header: tTable('vehicle'),
            mobile: 'secondary',
            render: (r: any) => `${r.make} ${r.model}${r.year ? ' · ' + r.year : ''}`,
          },
          {
            key: 'cust',
            header: tTable('customer'),
            mobile: 'secondary',
            render: (r: any) => {
              if (r.customer?.type === 'INSURANCE') {
                return (
                  <div className="leading-tight">
                    <div className="text-violet-700">{r.customer.name}</div>
                    {r.ownerName && (
                      <div className="text-xs text-gray-500">{r.ownerName}</div>
                    )}
                  </div>
                );
              }
              return r.customer?.name ?? r.ownerName ?? '—';
            },
          },
          {
            key: 'code',
            header: tTable('code'),
            mobile: 'meta',
            render: (r: any) => <span className="font-mono text-xs text-gray-500">{r.code}</span>,
          },
        ]}
      />
    </div>
  );
}
