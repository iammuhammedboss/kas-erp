'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { IconCheck } from '@/components/icons';

interface Series {
  id: string;
  docType: string;
  prefix: string;
  customerAlias?: string | null;
  separator: string;
  padding: number;
  startNumber: number;
  nextNumber: number;
  financialYear?: string | null;
  active: boolean;
}

interface Company {
  id: string;
  code: string;
  name: string;
  alias?: string | null;
  mobile?: string | null;
  email?: string | null;
  vatin?: string | null;
  address?: string | null;
  contactPerson?: string | null;
  notes?: string | null;
  numberSeries: Series[];
  vehicles: { id: string; plateNumber: string; make: string; model: string; code: string }[];
}

type EditForm = {
  name: string;
  alias: string;
  contactPerson: string;
  mobile: string;
  email: string;
  vatin: string;
  address: string;
  notes: string;
};

const EMPTY_FORM: EditForm = {
  name: '', alias: '', contactPerson: '', mobile: '', email: '', vatin: '', address: '', notes: '',
};

export default function InsuranceCompanyDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const tIns = useTranslations('insurance');
  const tc = useTranslations('common');
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['insurance-company', params.id],
    queryFn: () => api<Company>(`/insurance/companies/${params.id}`),
  });

  const [form, setForm] = useState<EditForm>(EMPTY_FORM);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (data) {
      setForm({
        name: data.name ?? '',
        alias: data.alias ?? '',
        contactPerson: data.contactPerson ?? '',
        mobile: data.mobile ?? '',
        email: data.email ?? '',
        vatin: data.vatin ?? '',
        address: data.address ?? '',
        notes: data.notes ?? '',
      });
    }
  }, [data]);

  const set = (k: keyof EditForm, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    setError(null);
    setSaving(true);
    try {
      await api(`/insurance/companies/${params.id}`, {
        method: 'PUT',
        json: {
          name: form.name.trim(),
          alias: form.alias.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''),
          contactPerson: form.contactPerson.trim() || undefined,
          mobile: form.mobile.trim() || undefined,
          email: form.email.trim() || undefined,
          vatin: form.vatin.trim() || undefined,
          address: form.address.trim() || undefined,
          notes: form.notes.trim() || undefined,
        },
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      qc.invalidateQueries({ queryKey: ['insurance-company', params.id] });
    } catch (e: any) {
      setError(Array.isArray(e?.message) ? e.message.join(', ') : e?.message ?? 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  if (isLoading) return <div className="card text-gray-500">{tc('loading')}</div>;
  if (!data) return <div className="card text-gray-500">{tc('empty')}</div>;

  return (
    <div className="space-y-3">
      <PageHeader title={data.name} subtitle={data.code} />

      <div className="grid gap-3 md:grid-cols-2">
        <section className="card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">{tIns('details')}</h2>
            {saved && (
              <span className="flex items-center gap-1 text-xs text-emerald-700">
                <IconCheck width={14} height={14} />
                {tc('saved')}
              </span>
            )}
          </div>

          <div className="mb-2">
            <label className="label">{tIns('companyName')}</label>
            <input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} />
          </div>
          <div className="mb-2">
            <label className="label">{tIns('alias')}</label>
            <input
              className="input font-mono"
              value={form.alias}
              onChange={(e) => set('alias', e.target.value.toUpperCase())}
            />
          </div>
          <div className="mb-2">
            <label className="label">{tIns('contactPerson')}</label>
            <input className="input" value={form.contactPerson} onChange={(e) => set('contactPerson', e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="mb-2">
              <label className="label">{tIns('mobile')}</label>
              <input className="input" value={form.mobile} onChange={(e) => set('mobile', e.target.value)} />
            </div>
            <div className="mb-2">
              <label className="label">{tIns('email')}</label>
              <input className="input" value={form.email} onChange={(e) => set('email', e.target.value)} />
            </div>
          </div>
          <div className="mb-2">
            <label className="label">{tIns('vatin')}</label>
            <input className="input" value={form.vatin} onChange={(e) => set('vatin', e.target.value)} />
          </div>
          <div className="mb-2">
            <label className="label">{tIns('address')}</label>
            <textarea
              className="input min-h-[80px]"
              value={form.address}
              onChange={(e) => set('address', e.target.value)}
              placeholder="One line per row — each line prints on the document."
            />
          </div>
          <div className="mb-2">
            <label className="label">{tIns('notes')}</label>
            <textarea className="input" value={form.notes} onChange={(e) => set('notes', e.target.value)} />
          </div>
          {error && <p className="mb-2 rounded-lg bg-rose-50 p-2 text-sm text-rose-700">{error}</p>}
          <button className="btn-primary w-full" onClick={save} disabled={saving}>
            {saving ? <span className="spinner" /> : tc('save')}
          </button>
        </section>

        <section className="card">
          <h2 className="mb-2 font-semibold">{tIns('numberSeries')}</h2>
          {data.numberSeries.length === 0 ? (
            <p className="text-sm text-amber-700">{tIns('noSeries')}</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {data.numberSeries.map((s) => (
                <li
                  key={s.id}
                  className="rounded-lg border border-gray-200 p-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-gray-800">{s.docType}</span>
                    <span className="chip">{s.active ? tc('yes') : tc('no')}</span>
                  </div>
                  <div className="mt-1 font-mono text-sm text-brand-700">
                    {previewNumber(s)}
                  </div>
                  <div className="mt-1 text-xs text-gray-500">
                    {tIns('nextNumber')}: {s.nextNumber} · {tIns('padding')}: {s.padding}
                    {s.financialYear ? ` · FY ${s.financialYear}` : ''}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card">
        <h2 className="mb-2 font-semibold">{tIns('recentVehicles')}</h2>
        {data.vehicles.length === 0 ? (
          <p className="text-sm text-gray-500">{tc('empty')}</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {data.vehicles.map((v) => (
              <li key={v.id}>
                <Link
                  className="block rounded-lg border border-gray-200 p-2 active:bg-gray-50"
                  href={`/vehicles/${v.id}`}
                >
                  <div className="font-semibold text-gray-900">{v.plateNumber}</div>
                  <div className="text-xs text-gray-500">
                    {v.make} {v.model} · {v.code}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function previewNumber(s: Series): string {
  const padded = String(s.nextNumber).padStart(s.padding, '0');
  const parts = [s.prefix];
  if (s.customerAlias) parts.push(s.customerAlias);
  else if (s.financialYear) parts.push(s.financialYear);
  parts.push(padded);
  return parts.join(s.separator || '-');
}
