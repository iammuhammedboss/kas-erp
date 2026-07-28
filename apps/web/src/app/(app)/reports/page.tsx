'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';

export default function ReportsPage() {
  const tNav = useTranslations('nav');
  const tc = useTranslations('common');
  const t = useTranslations('reports');
  const { data, isLoading } = useQuery({
    queryKey: ['workload'],
    queryFn: () => api<any[]>('/reports/mechanic-workload'),
  });
  return (
    <div className="space-y-3">
      <PageHeader title={tNav('reports')} />
      <div className="card">
        <h2 className="mb-2 font-semibold">{t('mechanicWorkload')}</h2>
        {isLoading ? (
          <p className="text-sm text-gray-500">{tc('loading')}</p>
        ) : data?.length ? (
          <ul className="divide-y divide-gray-100">
            {data.map((r: any) => (
              <li key={r.user?.id} className="flex items-center justify-between py-3">
                <div>
                  <div className="text-sm font-medium">{r.user?.fullName ?? '—'}</div>
                  <div className="text-xs text-gray-500">{r.user?.role}</div>
                </div>
                <span className="rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-700">
                  {t('jobsCount', { count: r.activeJobs })}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-gray-500">{tc('empty')}</p>
        )}
      </div>
    </div>
  );
}
