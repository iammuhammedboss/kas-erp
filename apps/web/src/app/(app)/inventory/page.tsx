'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { DataTable } from '@/components/data-table';
import { fmtOmr } from '@/lib/format';
import { IconPlus, IconSearch } from '@/components/icons';

export default function InventoryPage() {
  const tNav = useTranslations('nav');
  const tCommon = useTranslations('common');
  const tTable = useTranslations('table');
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [low, setLow] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: ['items', q, low],
    queryFn: () => api<any>(`/inventory/items?q=${encodeURIComponent(q)}&lowStock=${low}`),
  });
  const [show, setShow] = useState(false);
  const [form, setForm] = useState<any>({
    name: '',
    unit: 'PCS',
    sellingRate: 0,
    vatPercent: 5,
    minStock: 0,
  });

  async function save() {
    await api('/inventory/items', { method: 'POST', json: form });
    setShow(false);
    setForm({ name: '', unit: 'PCS', sellingRate: 0, vatPercent: 5, minStock: 0 });
    qc.invalidateQueries({ queryKey: ['items'] });
  }

  return (
    <div className="space-y-3">
      <PageHeader
        title={tNav('inventory')}
        actions={
          <button className="btn-primary btn-sm" onClick={() => setShow(!show)}>
            {show ? '×' : (
              <>
                <IconPlus width={16} height={16} className="me-1" />
                {tCommon('create')}
              </>
            )}
          </button>
        }
      />
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1">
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
        <button
          onClick={() => setLow((v) => !v)}
          className={
            'whitespace-nowrap rounded-full border px-3 py-2 text-xs ' +
            (low ? 'border-rose-500 bg-rose-500 text-white' : 'border-gray-200 bg-white text-gray-700')
          }
        >
          {tCommon('lowStock')}
        </button>
      </div>
      {show && (
        <div className="card grid grid-cols-1 gap-2 sm:grid-cols-4">
          <input
            className="input sm:col-span-2"
            placeholder={tTable('name')}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <input
            className="input"
            placeholder={tTable('unit')}
            value={form.unit}
            onChange={(e) => setForm({ ...form, unit: e.target.value })}
          />
          <input
            className="input"
            placeholder={tTable('sellingRate')}
            type="number"
            step="any"
            inputMode="decimal"
            value={form.sellingRate}
            onChange={(e) => setForm({ ...form, sellingRate: +e.target.value })}
          />
          <input
            className="input"
            placeholder={tTable('minStock')}
            type="number"
            step="any"
            inputMode="decimal"
            value={form.minStock}
            onChange={(e) => setForm({ ...form, minStock: +e.target.value })}
          />
          <button className="btn-primary sm:col-span-4" onClick={save} disabled={!form.name}>
            {tCommon('save')}
          </button>
        </div>
      )}
      <DataTable
        loading={isLoading}
        rows={data?.items ?? []}
        columns={[
          {
            key: 'name',
            header: tTable('name'),
            mobile: 'primary',
            render: (r: any) => r.name,
          },
          {
            key: 'code',
            header: tTable('code'),
            mobile: 'secondary',
            render: (r: any) => <span className="font-mono text-xs text-gray-500">{r.code}</span>,
          },
          {
            key: 'cat',
            header: tTable('category'),
            render: (r: any) => r.category?.name ?? '—',
          },
          {
            key: 'unit',
            header: tTable('unit'),
            render: (r: any) => r.unit,
          },
          {
            key: 'rate',
            header: tTable('selling'),
            mobile: 'meta',
            render: (r: any) => fmtOmr(r.sellingRate),
          },
          {
            key: 'stock',
            header: tTable('stock'),
            mobile: 'meta',
            render: (r: any) => (
              <span
                className={
                  Number(r.currentStock) <= Number(r.minStock)
                    ? 'font-semibold text-rose-600'
                    : 'font-semibold'
                }
              >
                {r.currentStock}
              </span>
            ),
          },
        ]}
      />
    </div>
  );
}
