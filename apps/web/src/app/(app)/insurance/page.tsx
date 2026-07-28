'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { Tile } from '@/components/tile';
import { IconPlus, IconShield, IconClipboard } from '@/components/icons';

interface Company {
  id: string;
  name: string;
  alias?: string | null;
  code: string;
}

interface Claim {
  id: string;
  claimNumber?: string | null;
  approvalStatus: string;
  vehiclePlate?: string | null;
  insuranceCompany: { id: string; name: string; alias?: string | null };
  createdAt: string;
}

export default function InsuranceHubPage() {
  const tNav = useTranslations('nav');
  const tIns = useTranslations('insurance');
  const tc = useTranslations('common');

  const companies = useQuery({
    queryKey: ['insurance-companies'],
    queryFn: () => api<Company[]>('/insurance/companies'),
  });
  const claims = useQuery({
    queryKey: ['insurance-claims-pending'],
    queryFn: () => api<Claim[]>('/insurance/claims?status=PENDING'),
  });

  return (
    <div className="space-y-4">
      <PageHeader title={tNav('insurance')} subtitle={tIns('hubSubtitle')} />

      <div className="grid grid-cols-2 gap-3 sm:max-w-md">
        <Tile
          href="/insurance/companies"
          label={tIns('companies')}
          hint={tIns('companiesHint')}
          icon={<IconShield />}
          tone="violet"
          badge={companies.data?.length ?? null}
        />
        <Tile
          href="/insurance/companies/new"
          label={tIns('newCompany')}
          hint={tIns('newCompanyHint')}
          icon={<IconPlus />}
          tone="brand"
        />
      </div>

      <section className="card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-700">{tIns('pendingClaims')}</h2>
          <span className="chip">{claims.data?.length ?? 0}</span>
        </div>
        {claims.isLoading ? (
          <p className="text-sm text-gray-500">{tc('loading')}</p>
        ) : !claims.data?.length ? (
          <p className="text-sm text-gray-500">{tc('empty')}</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {claims.data.slice(0, 8).map((c) => (
              <li key={c.id}>
                <div className="flex items-center justify-between gap-2 rounded-lg border border-gray-200 p-2">
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-gray-900">
                      {c.insuranceCompany.name}
                    </div>
                    <div className="truncate text-xs text-gray-500">
                      {c.claimNumber ?? '—'} · {c.vehiclePlate ?? '—'}
                    </div>
                  </div>
                  <span className="chip">{c.approvalStatus}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
