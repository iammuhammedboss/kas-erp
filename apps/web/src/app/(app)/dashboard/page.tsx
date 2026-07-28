'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { fmtOmr } from '@/lib/format';
import { Tile, StatTile } from '@/components/tile';
import {
  IconUsers,
  IconCar,
  IconQuote,
  IconWrench,
  IconReceipt,
  IconBox,
  IconCart,
  IconBank,
  IconChart,
  IconCog,
  IconScan,
  IconShield,
} from '@/components/icons';

interface Dashboard {
  todayVehicles: number;
  openJobs: number;
  pendingQuotes: number;
  waitingApproval?: number;
  readyForDelivery: number;
  lowStock: number;
  todaySales: number;
  monthSales: number;
  outstanding: number;
  pendingInsurance: number;
}

export default function DashboardPage() {
  const t = useTranslations('dashboard');
  const tNav = useTranslations('nav');
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api<Dashboard>('/reports/dashboard'),
  });

  return (
    <div className="space-y-5">
      <section>
        <h1 className="mb-3 px-1 text-lg font-semibold text-gray-800">{t('title')}</h1>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          <StatTile
            tone="brand"
            label={t('todaySales')}
            value={isLoading ? '…' : fmtOmr(data?.todaySales ?? 0)}
            hint={t('monthSales') + ': ' + fmtOmr(data?.monthSales ?? 0)}
          />
          <StatTile
            tone="green"
            label={t('outstanding')}
            value={isLoading ? '…' : fmtOmr(data?.outstanding ?? 0)}
          />
          <StatTile
            tone="sky"
            label={t('todayVehicles')}
            value={isLoading ? '…' : data?.todayVehicles ?? 0}
            hint={t('openJobs') + ': ' + (data?.openJobs ?? 0)}
          />
          <StatTile
            tone="amber"
            label={t('readyForDelivery')}
            value={isLoading ? '…' : data?.readyForDelivery ?? 0}
            hint={t('pendingQuotes') + ': ' + (data?.pendingQuotes ?? 0)}
          />
        </div>
      </section>

      <section>
        <h2 className="mb-3 px-1 text-sm font-semibold uppercase tracking-wide text-gray-500">
          {t('modules')}
        </h2>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          <Tile href="/customers" label={tNav('customers')} icon={<IconUsers />} tone="brand" />
          <Tile href="/vehicles" label={tNav('vehicles')} icon={<IconCar />} tone="sky" />
          <Tile
            href="/quotations"
            label={tNav('quotations')}
            icon={<IconQuote />}
            tone="violet"
            badge={isLoading ? '…' : data?.pendingQuotes || null}
          />
          <Tile
            href="/job-cards"
            label={tNav('jobCards')}
            icon={<IconWrench />}
            tone="amber"
            badge={isLoading ? '…' : data?.openJobs || null}
          />
          <Tile href="/invoices" label={tNav('invoices')} icon={<IconReceipt />} tone="green" />
          <Tile
            href="/inventory"
            label={tNav('inventory')}
            icon={<IconBox />}
            tone="teal"
            badge={isLoading ? '…' : data?.lowStock || null}
            hint={data?.lowStock ? t('lowStock') : undefined}
          />
          <Tile href="/purchase" label={tNav('purchase')} icon={<IconCart />} tone="pink" />
          <Tile href="/accounting" label={tNav('accounting')} icon={<IconBank />} tone="slate" />
          <Tile href="/statements" label="Statements" icon={<IconChart />} tone="teal" />
          <Tile href="/receipts" label="Receipts" icon={<IconReceipt />} tone="amber" />
          <Tile href="/reports" label={tNav('reports')} icon={<IconChart />} tone="red" />
          <Tile
            href="/insurance"
            label={tNav('insurance')}
            icon={<IconShield />}
            tone="violet"
            badge={isLoading ? '…' : data?.pendingInsurance || null}
          />
          <Tile href="/track" label={tNav('track')} icon={<IconScan />} tone="green" />
          <Tile href="/settings" label={tNav('settings')} icon={<IconCog />} tone="slate" />
        </div>
      </section>
    </div>
  );
}
