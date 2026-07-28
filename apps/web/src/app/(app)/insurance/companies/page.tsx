'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { DataTable } from '@/components/data-table';
import { IconPlus, IconSearch } from '@/components/icons';

interface Company {
  id: string;
  code: string;
  name: string;
  alias?: string | null;
  mobile?: string | null;
  email?: string | null;
  vatin?: string | null;
}

export default function InsuranceCompaniesPage() {
  const tCommon = useTranslations('common');
  const tIns = useTranslations('insurance');
  const [q, setQ] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['insurance-companies', q],
    queryFn: () =>
      api<Company[]>(`/insurance/companies${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  });

  return (
    <div className="space-y-3">
      <PageHeader
        title={tIns('companies')}
        subtitle={tIns('companiesHint')}
        actions={
          <Link href="/insurance/companies/new" className="btn-primary btn-sm">
            <IconPlus width={16} height={16} className="me-1" />
            {tIns('newCompany')}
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
        rows={data ?? []}
        columns={[
          {
            key: 'name',
            header: tIns('companyName'),
            mobile: 'primary',
            render: (r) => (
              <Link href={`/insurance/companies/${r.id}`} className="text-brand-700">
                {r.name}
              </Link>
            ),
          },
          {
            key: 'alias',
            header: tIns('alias'),
            mobile: 'secondary',
            render: (r) =>
              r.alias ? (
                <span className="font-mono text-xs text-gray-700">{r.alias}</span>
              ) : (
                <span className="text-amber-600">{tIns('aliasMissing')}</span>
              ),
          },
          {
            key: 'code',
            header: tIns('code'),
            mobile: 'meta',
            render: (r) => <span className="font-mono text-xs text-gray-500">{r.code}</span>,
          },
          { key: 'mobile', header: tIns('mobile'), render: (r) => r.mobile ?? '—' },
          { key: 'vatin', header: tIns('vatin'), render: (r) => r.vatin ?? '—' },
        ]}
      />
    </div>
  );
}
