'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';

interface Form {
  name: string;
  alias: string;
  prefix: string;
  startNumber: string;
  padding: string;
  mobile: string;
  email: string;
  vatin: string;
  contactPerson: string;
  address: string;
  notes: string;
}

const EMPTY: Form = {
  name: '',
  alias: '',
  prefix: 'INV',
  startNumber: '10001',
  padding: '5',
  mobile: '',
  email: '',
  vatin: '',
  contactPerson: '',
  address: '',
  notes: '',
};

export default function NewInsuranceCompanyPage() {
  const router = useRouter();
  const search = useSearchParams();
  const tIns = useTranslations('insurance');
  const tc = useTranslations('common');
  const [form, setForm] = useState<Form>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // When launched from a "+" picker on another form, send the user back so they
  // can finish what they were doing — with the new insurer pre-selected.
  const returnTo = sanitiseReturnTo(search.get('returnTo'));

  const set = (k: keyof Form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  // Always show what the next invoice number will look like — the API normalises
  // the alias the same way (uppercase, A-Z0-9 only).
  const aliasNorm = form.alias.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const padded = useMemo(() => {
    const pad = Math.max(1, parseInt(form.padding || '5', 10) || 5);
    const start = parseInt(form.startNumber || '1', 10) || 1;
    return String(start).padStart(pad, '0');
  }, [form.padding, form.startNumber]);
  const sample = [form.prefix.toUpperCase() || 'INV', aliasNorm || 'ALIAS', padded].join('-');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const body: Record<string, unknown> = {
        name: form.name.trim(),
        alias: aliasNorm,
        prefix: form.prefix.trim().toUpperCase() || 'INV',
        startNumber: parseInt(form.startNumber, 10) || 10001,
        padding: parseInt(form.padding, 10) || 5,
      };
      for (const k of ['mobile', 'email', 'vatin', 'contactPerson', 'address', 'notes'] as const) {
        const v = form[k].trim();
        if (v) body[k] = v;
      }
      const res = await api<{ id: string }>('/insurance/companies', { method: 'POST', json: body });
      if (returnTo) {
        router.replace(appendQuery(returnTo, 'insurerId', res.id));
      } else {
        router.replace(`/insurance/companies/${res.id}`);
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  const canSubmit = !!form.name.trim() && !!aliasNorm;

  return (
    <div>
      <PageHeader title={tIns('newCompany')} subtitle={tIns('newCompanyHint')} />
      <form onSubmit={submit} className="card grid grid-cols-1 gap-3 md:grid-cols-2">
        <Field label={`${tIns('companyName')} *`}>
          <input
            required
            className="input"
            placeholder="Dhofar Insurance"
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
          />
        </Field>

        <Field label={`${tIns('alias')} *`} hint={tIns('aliasHint')}>
          <input
            required
            className="input font-mono uppercase"
            placeholder="DHI"
            value={form.alias}
            onChange={(e) => set('alias', e.target.value)}
          />
        </Field>

        <fieldset className="md:col-span-2 rounded-xl border border-gray-200 p-3">
          <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
            {tIns('numberingTitle')}
          </legend>
          <p className="mb-2 text-xs text-gray-500">{tIns('numberingHint')}</p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <Field label={tIns('prefix')}>
              <input
                className="input font-mono uppercase"
                value={form.prefix}
                onChange={(e) => set('prefix', e.target.value)}
              />
            </Field>
            <Field label={tIns('startNumber')}>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                className="input"
                value={form.startNumber}
                onChange={(e) => set('startNumber', e.target.value)}
              />
            </Field>
            <Field label={tIns('padding')}>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={10}
                className="input"
                value={form.padding}
                onChange={(e) => set('padding', e.target.value)}
              />
            </Field>
          </div>
          <p className="mt-2 text-xs text-gray-600">
            {tIns('preview')}: <span className="font-mono font-semibold text-brand-700">{sample}</span>
          </p>
        </fieldset>

        <Field label={tIns('contactPerson')}>
          <input
            className="input"
            value={form.contactPerson}
            onChange={(e) => set('contactPerson', e.target.value)}
          />
        </Field>
        <Field label={tIns('mobile')}>
          <input
            type="tel"
            inputMode="tel"
            className="input"
            value={form.mobile}
            onChange={(e) => set('mobile', e.target.value)}
          />
        </Field>
        <Field label={tIns('email')}>
          <input
            type="email"
            inputMode="email"
            className="input"
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
          />
        </Field>
        <Field label={tIns('vatin')}>
          <input
            className="input"
            value={form.vatin}
            onChange={(e) => set('vatin', e.target.value)}
          />
        </Field>
        <Field label={tIns('address')} full>
          <textarea
            className="input"
            rows={2}
            value={form.address}
            onChange={(e) => set('address', e.target.value)}
          />
        </Field>
        <Field label={tIns('notes')} full>
          <textarea
            className="input"
            rows={2}
            value={form.notes}
            onChange={(e) => set('notes', e.target.value)}
          />
        </Field>

        {error && (
          <p className="rounded-lg bg-rose-50 p-2 text-sm text-rose-700 md:col-span-2" role="alert">
            {error}
          </p>
        )}
        <div className="md:col-span-2 flex gap-2">
          <button className="btn-primary flex-1" disabled={saving || !canSubmit}>
            {saving ? <span className="spinner" /> : tc('save')}
          </button>
          <button type="button" className="btn-secondary" onClick={() => history.back()}>
            {tc('cancel')}
          </button>
        </div>
      </form>
    </div>
  );
}

// Only honour same-origin relative paths so a crafted returnTo cannot redirect
// the user off-site after creating the insurer.
function sanitiseReturnTo(raw: string | null): string | null {
  if (!raw) return null;
  if (!raw.startsWith('/') || raw.startsWith('//')) return null;
  return raw;
}

function appendQuery(url: string, key: string, value: string): string {
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
}

function Field({
  label,
  children,
  full,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  full?: boolean;
  hint?: string;
}) {
  return (
    <div className={full ? 'md:col-span-2' : ''}>
      <label className="label">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}
