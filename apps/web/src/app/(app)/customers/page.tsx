'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { DataTable } from '@/components/data-table';
import { IconPlus, IconSearch } from '@/components/icons';

interface Customer {
  id: string;
  code: string;
  name: string;
  type: string;
  mobile?: string;
  email?: string;
  vatin?: string;
  alias?: string;
}

export default function CustomersPage() {
  const tCommon = useTranslations('common');
  const tNav = useTranslations('nav');
  const tTable = useTranslations('table');
  const [q, setQ] = useState('');
  const { data, isLoading } = useQuery({
    queryKey: ['customers', q],
    queryFn: () => api<{ items: Customer[]; total: number }>(`/customers?q=${encodeURIComponent(q)}`),
  });

  return (
    <div className="space-y-3">
      <PageHeader
        title={tNav('customers')}
        actions={
          <Link href="/customers/new" className="btn-primary btn-sm">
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
            key: 'name',
            header: tTable('name'),
            mobile: 'primary',
            render: (r) => (
              <Link href={`/customers/${r.id}`} className="text-brand-700">
                {r.name}
              </Link>
            ),
          },
          {
            key: 'code',
            header: tTable('code'),
            mobile: 'secondary',
            render: (r) => <span className="font-mono text-xs text-gray-500">{r.code}</span>,
          },
          {
            key: 'mobile',
            header: tTable('mobile'),
            mobile: 'secondary',
            render: (r) => r.mobile ?? '—',
          },
          {
            key: 'type',
            header: tTable('type'),
            mobile: 'meta',
            render: (r) => <span className="chip">{r.type}</span>,
          },
          {
            key: 'vatin',
            header: tTable('vatin'),
            render: (r) => r.vatin ?? '—',
          },
          {
            key: 'alias',
            header: tTable('alias'),
            render: (r) => r.alias ?? '—',
          },
        ]}
      />
    </div>
  );
}
