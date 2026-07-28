'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { useConfirmLeave, useDirtyOnChange } from '@/lib/unsaved-changes';

const CUSTOMER_TYPES = ['WALK_IN', 'CORPORATE', 'INSURED', 'SALVAGE', 'SUPPLIER'] as const;

interface InsurerOption {
  id: string;
  name: string;
  alias: string;
}

// Fields the API's CustomerDto accepts on PUT. The global ValidationPipe runs
// with forbidNonWhitelisted, so the payload must contain ONLY these keys.
const EDITABLE_KEYS = [
  'name',
  'type',
  'mobile',
  'email',
  'vatin',
  'alias',
  'contactPerson',
  'address',
  'notes',
  'insuranceCompanyId',
] as const;

export default function EditCustomerPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const t = useTranslations('customer');
  const tc = useTranslations('common');

  const { data, isError } = useQuery({
    queryKey: ['customer', params.id],
    queryFn: () => api<any>(`/customers/${params.id}`),
  });

  const [form, setForm] = useState<Record<string, string>>({});
  const [insurers, setInsurers] = useState<InsurerOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const confirmLeave = useConfirmLeave();
  // Only track once the form has been prefilled, so the empty→loaded transition
  // isn't mistaken for a user edit.
  const { reset: resetDirty } = useDirtyOnChange(ready ? form : null);

  // Prefill once the customer loads.
  useEffect(() => {
    if (!data || ready) return;
    setForm({
      name: data.name ?? '',
      type: data.type ?? 'WALK_IN',
      mobile: data.mobile ?? '',
      email: data.email ?? '',
      vatin: data.vatin ?? '',
      alias: data.alias ?? '',
      contactPerson: data.contactPerson ?? '',
      address: data.address ?? '',
      notes: data.notes ?? '',
      insuranceCompanyId: data.insuranceCompanyId ?? '',
    });
    setReady(true);
  }, [data, ready]);

  useEffect(() => {
    api<InsurerOption[]>('/insurance/companies').then(setInsurers).catch(() => setInsurers([]));
  }, []);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (form.type === 'INSURED' && !form.insuranceCompanyId) {
        throw new Error(t('pickInsurer'));
      }
      // Build a whitelist-only payload. Omit empty optional strings so the
      // strict ValidationPipe (and @IsEmail) doesn't reject them; Prisma leaves
      // any omitted column unchanged.
      const payload: Record<string, string> = {};
      for (const k of EDITABLE_KEYS) {
        const v = (form[k] ?? '').trim();
        if (k === 'name' || k === 'type') payload[k] = v; // always sent
        else if (v) payload[k] = v;
      }
      if (payload.type !== 'INSURED') delete payload.insuranceCompanyId;
      await api(`/customers/${params.id}`, { method: 'PUT', json: payload });
      resetDirty();
      router.replace(`/customers/${params.id}`);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  if (isError) return <div className="card text-rose-700">{tc('error')}</div>;
  if (!ready) return <div className="card text-gray-500">{tc('loading')}</div>;

  const isInsured = form.type === 'INSURED';

  return (
    <div>
      <PageHeader title={`${tc('edit')} · ${data.name}`} subtitle={data.code} />
      <form onSubmit={submit} className="card grid grid-cols-1 gap-3 md:grid-cols-2">
        <Field label={`${t('name')} *`}>
          <input required className="input" value={form.name} onChange={(e) => set('name', e.target.value)} />
        </Field>
        <Field label={`${t('type')} *`}>
          <select className="input" value={form.type} onChange={(e) => set('type', e.target.value)}>
            {CUSTOMER_TYPES.map((x) => (
              <option key={x} value={x}>
                {x === 'INSURED' ? t('typeInsured') : x}
              </option>
            ))}
          </select>
        </Field>
        {isInsured && (
          <Field label={`${t('insuranceCompany')} *`} full>
            <select
              required
              className="input"
              value={form.insuranceCompanyId ?? ''}
              onChange={(e) => set('insuranceCompanyId', e.target.value)}
            >
              <option value="">{t('pickInsurer')}</option>
              {insurers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}{c.alias ? ` (${c.alias})` : ''}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label={t('mobile')}>
          <input type="tel" inputMode="tel" className="input" value={form.mobile ?? ''} onChange={(e) => set('mobile', e.target.value)} />
        </Field>
        <Field label={t('email')}>
          <input type="email" inputMode="email" className="input" value={form.email ?? ''} onChange={(e) => set('email', e.target.value)} />
        </Field>
        <Field label={t('vatin')}>
          <input className="input" value={form.vatin ?? ''} onChange={(e) => set('vatin', e.target.value)} />
        </Field>
        <Field label={t('contactPerson')}>
          <input className="input" value={form.contactPerson ?? ''} onChange={(e) => set('contactPerson', e.target.value)} />
        </Field>
        <Field label={t('address')} full>
          <textarea className="input" rows={2} value={form.address ?? ''} onChange={(e) => set('address', e.target.value)} />
        </Field>
        <Field label={t('notes')} full>
          <textarea className="input" rows={2} value={form.notes ?? ''} onChange={(e) => set('notes', e.target.value)} />
        </Field>
        {error && (
          <p className="rounded-lg bg-rose-50 p-2 text-sm text-rose-700 md:col-span-2" role="alert">
            {error}
          </p>
        )}
        <div className="md:col-span-2 flex gap-2">
          <button className="btn-primary flex-1" disabled={saving || !form.name?.trim()}>
            {saving ? <span className="spinner" /> : tc('save')}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => confirmLeave(() => history.back())}
          >
            {tc('cancel')}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div className={full ? 'md:col-span-2' : ''}>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}
