'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { fmtOmr } from '@/lib/format';
import { StatTile } from '@/components/tile';

export default function AccountingPage() {
  const tNav = useTranslations('nav');
  const t = useTranslations('accounting');
  const { data: vat } = useQuery({
    queryKey: ['vat'],
    queryFn: () => api<any>('/accounting/vat-report'),
  });
  const { data: accounts } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => api<any[]>('/accounting/accounts'),
  });

  return (
    <div className="space-y-3">
      <PageHeader title={tNav('accounting')} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatTile
          tone="brand"
          label={t('subTotalYtd')}
          value={vat ? fmtOmr(vat.totalSub) : '…'}
          hint={vat ? t('invoicesCount', { count: vat.count }) : undefined}
        />
        <StatTile tone="green" label={t('vatCollected')} value={vat ? fmtOmr(vat.totalVat) : '…'} />
        <StatTile
          tone="amber"
          label={t('grand')}
          value={vat ? fmtOmr((vat.totalSub ?? 0) + (vat.totalVat ?? 0)) : '…'}
        />
      </div>

      <div className="card overflow-x-auto">
        <h2 className="mb-2 font-semibold">{t('chartOfAccounts')}</h2>
        <table className="table">
          <thead>
            <tr>
              <th>{t('code')}</th>
              <th>{t('name')}</th>
              <th>{t('type')}</th>
            </tr>
          </thead>
          <tbody>
            {accounts?.map((a) => (
              <tr key={a.id}>
                <td className="font-mono">{a.code}</td>
                <td>{a.name}</td>
                <td>
                  <span className="chip">{a.type}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
