'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { Tile } from '@/components/tile';
import { IconUser, IconShield } from '@/components/icons';
import { useConfirmLeave, useDirtyOnChange } from '@/lib/unsaved-changes';

const CUSTOMER_TYPES = ['WALK_IN', 'CORPORATE', 'INSURED', 'SALVAGE', 'SUPPLIER'] as const;

// Survives navigation to /insurance/companies/new and back without losing the
// half-filled customer form.
const DRAFT_KEY = 'newCustomerDraft';

interface InsurerOption {
  id: string;
  name: string;
  alias: string;
}

export default function NewCustomerPage() {
  const search = useSearchParams();
  const kind = search.get('type'); // 'customer' | 'insurance' | null
  const t = useTranslations('customer');

  if (kind !== 'customer' && kind !== 'insurance') {
    return (
      <div className="space-y-3">
        <PageHeader title={t('chooseType')} />
        <div className="grid grid-cols-2 gap-3 sm:max-w-md">
          <Tile
            href="/customers/new?type=customer"
            label={t('tileCustomer')}
            hint={t('tileCustomerHint')}
            icon={<IconUser />}
            tone="brand"
          />
          <Tile
            href="/insurance/companies/new"
            label={t('tileInsurance')}
            hint={t('tileInsuranceHint')}
            icon={<IconShield />}
            tone="violet"
          />
        </div>
      </div>
    );
  }

  // Legacy ?type=insurance entry point — keep working but route to the
  // dedicated insurer flow so the number series is bootstrapped.
  if (kind === 'insurance') {
    if (typeof window !== 'undefined') {
      window.location.replace('/insurance/companies/new');
    }
    return null;
  }

  return <CreateForm kind={kind} />;
}

function CreateForm(_props: { kind: 'customer' | 'insurance' }) {
  const router = useRouter();
  const search = useSearchParams();
  const t = useTranslations('customer');
  const tc = useTranslations('common');
  const tIns = useTranslations('insurance');

  const [form, setForm] = useState<Record<string, string>>({
    name: '',
    type: 'WALK_IN',
  });
  const [insurers, setInsurers] = useState<InsurerOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const confirmLeave = useConfirmLeave();
  const { reset: resetDirty } = useDirtyOnChange(form);

  // Only restore the draft if we're returning from the insurer-create flow —
  // otherwise a stale draft from a previous abandoned session would silently
  // pre-fill a brand new form.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const newId = search.get('insurerId');
    if (newId) {
      try {
        const raw = sessionStorage.getItem(DRAFT_KEY);
        if (raw) {
          const draft = JSON.parse(raw) as Record<string, string>;
          if (draft && typeof draft === 'object') {
            setForm((f) => ({ ...f, ...draft, insuranceCompanyId: newId, type: 'INSURED' }));
          } else {
            setForm((f) => ({ ...f, insuranceCompanyId: newId, type: 'INSURED' }));
          }
        } else {
          setForm((f) => ({ ...f, insuranceCompanyId: newId, type: 'INSURED' }));
        }
      } catch {
        setForm((f) => ({ ...f, insuranceCompanyId: newId, type: 'INSURED' }));
      }
    }
    sessionStorage.removeItem(DRAFT_KEY);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    api<InsurerOption[]>('/insurance/companies').then(setInsurers).catch(() => setInsurers([]));
  }, []);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const goCreateInsurer = () => {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ ...form, type: 'INSURED' }));
    } catch {
      /* sessionStorage may be unavailable in private mode */
    }
    // Draft is preserved in sessionStorage, so this navigation is intentional —
    // don't trip the unsaved-changes guard.
    resetDirty();
    const returnTo = encodeURIComponent('/customers/new?type=customer');
    router.push(`/insurance/companies/new?returnTo=${returnTo}`);
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload: Record<string, string> = { ...form };
      // Strip insurer link unless this is actually an INSURED customer.
      if (payload.type !== 'INSURED') delete payload.insuranceCompanyId;
      if (payload.type === 'INSURED' && !payload.insuranceCompanyId) {
        throw new Error(t('pickInsurer'));
      }
      const res = await api<{ id: string }>('/customers', { method: 'POST', json: payload });
      resetDirty();
      router.replace(`/customers/${res.id}`);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  const isInsured = form.type === 'INSURED';

  return (
    <div>
      <PageHeader title={t('newCustomer')} />
      <form onSubmit={submit} className="card grid grid-cols-1 gap-3 md:grid-cols-2">
        <Field label={`${t('name')} *`}>
          <input
            required
            className="input"
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
          />
        </Field>
        <Field label={`${t('type')} *`}>
          <select
            className="input"
            value={form.type}
            onChange={(e) => set('type', e.target.value)}
          >
            {CUSTOMER_TYPES.map((x) => (
              <option key={x} value={x}>
                {x === 'INSURED' ? t('typeInsured') : x}
              </option>
            ))}
          </select>
        </Field>
        {isInsured && (
          <Field label={`${t('insuranceCompany')} *`} full>
            <div className="flex gap-2">
              <select
                required
                className="input flex-1"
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
              <button
                type="button"
                onClick={goCreateInsurer}
                className="btn-secondary whitespace-nowrap"
                title={tIns('newCompany')}
                aria-label={tIns('newCompany')}
              >
                + {tIns('newCompany')}
              </button>
            </div>
          </Field>
        )}
        <Field label={t('mobile')}>
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            className="input"
            value={form.mobile ?? ''}
            onChange={(e) => set('mobile', e.target.value)}
          />
        </Field>
        <Field label={t('email')}>
          <input
            type="email"
            inputMode="email"
            autoComplete="email"
            className="input"
            value={form.email ?? ''}
            onChange={(e) => set('email', e.target.value)}
          />
        </Field>
        <Field label={t('vatin')}>
          <input
            className="input"
            value={form.vatin ?? ''}
            onChange={(e) => set('vatin', e.target.value)}
          />
        </Field>
        <Field label={t('contactPerson')}>
          <input
            className="input"
            value={form.contactPerson ?? ''}
            onChange={(e) => set('contactPerson', e.target.value)}
          />
        </Field>
        <Field label={t('address')} full>
          <textarea
            className="input"
            rows={2}
            value={form.address ?? ''}
            onChange={(e) => set('address', e.target.value)}
          />
        </Field>
        <Field label={t('notes')} full>
          <textarea
            className="input"
            rows={2}
            value={form.notes ?? ''}
            onChange={(e) => set('notes', e.target.value)}
          />
        </Field>
        {error && (
          <p className="rounded-lg bg-rose-50 p-2 text-sm text-rose-700 md:col-span-2" role="alert">
            {error}
          </p>
        )}
        <div className="md:col-span-2 flex gap-2">
          <button className="btn-primary flex-1" disabled={saving || !form.name}>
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

function Field({
  label,
  children,
  full,
}: {
  label: string;
  children: React.ReactNode;
  full?: boolean;
}) {
  return (
    <div className={full ? 'md:col-span-2' : ''}>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}
