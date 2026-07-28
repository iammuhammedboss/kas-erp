'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { VEHICLE_MAKES, VEHICLE_COLORS } from '@/lib/vehicle-makes';
import { useConfirmLeave, useDirtyOnChange } from '@/lib/unsaved-changes';

const CUSTOM = '__custom__';
const NON_INSURANCE_TYPES = ['WALK_IN', 'CORPORATE', 'SALVAGE', 'SUPPLIER'] as const;

interface CustomerOption {
  id: string;
  code: string;
  name: string;
  type: string;
}

export default function NewVehiclePage() {
  const router = useRouter();
  const search = useSearchParams();
  const t = useTranslations('vehicle');
  const tc = useTranslations('common');
  const tcust = useTranslations('customer');
  const tIns = useTranslations('insurance');

  const initialCustomerId = search.get('customerId') ?? '';
  const [form, setForm] = useState<any>({
    customerId: initialCustomerId,
    plateNumber: '',
    make: '',
    model: '',
    ownerName: '',
    ownerMobile: '',
  });
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [companies, setCompanies] = useState<CustomerOption[]>([]);
  const [mode, setMode] = useState<'CUSTOMER' | 'INSURANCE'>('CUSTOMER');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showQuickCustomer, setShowQuickCustomer] = useState(false);
  const confirmLeave = useConfirmLeave();
  const { reset: resetDirty } = useDirtyOnChange([form, mode]);

  const [makeMode, setMakeMode] = useState<'list' | 'custom'>('list');
  const [modelMode, setModelMode] = useState<'list' | 'custom'>('list');
  const [colorMode, setColorMode] = useState<'list' | 'custom'>('list');

  const makeOptions = useMemo(() => Object.keys(VEHICLE_MAKES).sort(), []);
  const modelOptions = useMemo(
    () => (form.make && VEHICLE_MAKES[form.make] ? VEHICLE_MAKES[form.make] : []),
    [form.make],
  );

  async function loadCustomers() {
    try {
      const r = await api<{ items: CustomerOption[] }>('/customers?pageSize=200');
      setCustomers(r.items);
    } catch {
      /* ignore */
    }
  }
  async function loadCompanies() {
    try {
      const list = await api<CustomerOption[]>('/insurance/companies');
      setCompanies(list);
    } catch {
      /* ignore */
    }
  }
  useEffect(() => {
    loadCustomers();
    loadCompanies();
  }, []);

  // If pre-selected customer is an insurance company, switch to insurance mode.
  useEffect(() => {
    if (!initialCustomerId || !customers.length) return;
    const c = customers.find((x) => x.id === initialCustomerId);
    if (c?.type === 'INSURANCE') setMode('INSURANCE');
  }, [initialCustomerId, customers]);

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  function onMakeChange(v: string) {
    if (v === CUSTOM) {
      setMakeMode('custom');
      set('make', '');
      set('model', '');
      setModelMode('custom');
      return;
    }
    set('make', v);
    set('model', '');
    setModelMode('list');
  }

  function onModelChange(v: string) {
    if (v === CUSTOM) {
      setModelMode('custom');
      set('model', '');
      return;
    }
    set('model', v);
  }

  function onColorChange(v: string) {
    if (v === CUSTOM) {
      setColorMode('custom');
      set('color', '');
      return;
    }
    set('color', v);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = { ...form };
      // Strip empty owner fields
      if (!payload.ownerName?.trim()) delete payload.ownerName;
      if (!payload.ownerMobile?.trim()) delete payload.ownerMobile;
      const res = await api<{ id: string }>('/vehicles', { method: 'POST', json: payload });
      resetDirty();
      router.replace(`/vehicles/${res.id}`);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function onQuickCustomerCreated(newId: string) {
    setShowQuickCustomer(false);
    await loadCustomers();
    set('customerId', newId);
  }

  const regular = customers.filter((c) => c.type !== 'INSURANCE');

  return (
    <div>
      <PageHeader title={t('newVehicle')} />
      <div className="card mb-3">
        <div className="inline-flex rounded-full border border-gray-200 bg-gray-50 p-0.5 text-sm">
          <button
            type="button"
            onClick={() => setMode('CUSTOMER')}
            className={
              'rounded-full px-3 py-1.5 ' +
              (mode === 'CUSTOMER'
                ? 'bg-white font-semibold text-brand-700 shadow-sm'
                : 'text-gray-600')
            }
          >
            {tcust('tileCustomer')}
          </button>
          <button
            type="button"
            onClick={() => setMode('INSURANCE')}
            className={
              'rounded-full px-3 py-1.5 ' +
              (mode === 'INSURANCE'
                ? 'bg-white font-semibold text-violet-700 shadow-sm'
                : 'text-gray-600')
            }
          >
            {tcust('tileInsurance')}
          </button>
        </div>
      </div>

      <form onSubmit={submit} className="card grid grid-cols-1 gap-3 md:grid-cols-2">
        {mode === 'CUSTOMER' ? (
          <div className="md:col-span-2">
            <label className="label">{t('owner')} *</label>
            <div className="flex gap-2">
              <select
                required
                className="input flex-1"
                value={form.customerId}
                onChange={(e) => set('customerId', e.target.value)}
              >
                <option value="">—</option>
                {regular.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowQuickCustomer(true)}
                className="btn-secondary shrink-0 px-3"
                aria-label={tcust('newCustomer')}
                title={tcust('newCustomer')}
              >
                +
              </button>
            </div>
          </div>
        ) : (
          <>
            <div>
              <label className="label">{tIns('companies')} *</label>
              <select
                required
                className="input"
                value={form.customerId}
                onChange={(e) => set('customerId', e.target.value)}
              >
                <option value="">—</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label={`${t('ownerName')} *`}
              required
              value={form.ownerName}
              onChange={(v) => set('ownerName', v)}
            />
            <Input
              label={t('ownerMobile')}
              type="tel"
              value={form.ownerMobile ?? ''}
              onChange={(v) => set('ownerMobile', v)}
            />
          </>
        )}

        <Input label={`${t('plate')} *`} value={form.plateNumber} onChange={(v) => set('plateNumber', v)} required />

        <div>
          <label className="label">{t('make')} *</label>
          {makeMode === 'list' ? (
            <select
              required
              className="input"
              value={form.make}
              onChange={(e) => onMakeChange(e.target.value)}
            >
              <option value="">—</option>
              {makeOptions.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
              <option value={CUSTOM}>{t('customOption')}</option>
            </select>
          ) : (
            <div className="flex gap-2">
              <input
                required
                className="input flex-1"
                placeholder={t('makeCustomPlaceholder')}
                value={form.make ?? ''}
                onChange={(e) => set('make', e.target.value)}
              />
              <button type="button" className="btn-secondary shrink-0 px-3" onClick={() => { setMakeMode('list'); set('make', ''); set('model', ''); setModelMode('list'); }}>
                ↺
              </button>
            </div>
          )}
        </div>

        <div>
          <label className="label">{t('model')} *</label>
          {modelMode === 'list' && form.make && modelOptions.length > 0 ? (
            <select
              required
              className="input"
              value={form.model}
              onChange={(e) => onModelChange(e.target.value)}
            >
              <option value="">—</option>
              {modelOptions.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
              <option value={CUSTOM}>{t('customOption')}</option>
            </select>
          ) : (
            <div className="flex gap-2">
              <input
                required
                className="input flex-1"
                placeholder={t('modelCustomPlaceholder')}
                value={form.model ?? ''}
                onChange={(e) => set('model', e.target.value)}
              />
              {form.make && modelOptions.length > 0 && (
                <button type="button" className="btn-secondary shrink-0 px-3" onClick={() => { setModelMode('list'); set('model', ''); }}>
                  ↺
                </button>
              )}
            </div>
          )}
        </div>

        <Input
          label={t('year')}
          type="number"
          value={form.year ?? ''}
          onChange={(v) => set('year', v ? +v : undefined)}
        />

        <div>
          <label className="label">{t('color')}</label>
          {colorMode === 'list' ? (
            <select
              className="input"
              value={form.color ?? ''}
              onChange={(e) => onColorChange(e.target.value)}
            >
              <option value="">—</option>
              {VEHICLE_COLORS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
              <option value={CUSTOM}>{t('customOption')}</option>
            </select>
          ) : (
            <div className="flex gap-2">
              <input
                className="input flex-1"
                placeholder={t('colorCustomPlaceholder')}
                value={form.color ?? ''}
                onChange={(e) => set('color', e.target.value)}
              />
              <button type="button" className="btn-secondary shrink-0 px-3" onClick={() => { setColorMode('list'); set('color', ''); }}>
                ↺
              </button>
            </div>
          )}
        </div>

        <Input label={t('chassis')} value={form.chassisNumber ?? ''} onChange={(v) => set('chassisNumber', v)} />
        <Input label={t('engine')} value={form.engineNumber ?? ''} onChange={(v) => set('engineNumber', v)} />
        <Input
          label={t('odometer')}
          type="number"
          value={form.odometer ?? ''}
          onChange={(v) => set('odometer', v ? +v : undefined)}
        />
        <div>
          <label className="label">{t('fuel')}</label>
          <select
            className="input"
            value={form.fuelLevel ?? ''}
            onChange={(e) => set('fuelLevel', e.target.value)}
          >
            <option value="">—</option>
            <option>EMPTY</option>
            <option>QUARTER</option>
            <option>HALF</option>
            <option>THREE_QUARTER</option>
            <option>FULL</option>
          </select>
        </div>
        {error && (
          <p className="md:col-span-2 rounded-lg bg-rose-50 p-2 text-sm text-rose-700">{error}</p>
        )}
        <div className="md:col-span-2 flex gap-2">
          <button
            className="btn-primary flex-1"
            disabled={
              saving ||
              !form.customerId ||
              !form.plateNumber ||
              !form.make ||
              !form.model ||
              (mode === 'INSURANCE' && !form.ownerName?.trim())
            }
          >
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

      {showQuickCustomer && (
        <QuickCustomerModal
          onClose={() => setShowQuickCustomer(false)}
          onCreated={onQuickCustomerCreated}
        />
      )}
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  type = 'text',
  required,
}: {
  label: string;
  value: string | number | undefined;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <input
        type={type}
        inputMode={type === 'number' ? 'numeric' : type === 'tel' ? 'tel' : undefined}
        required={required}
        className="input"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function QuickCustomerModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (id: string) => void | Promise<void>;
}) {
  const t = useTranslations('customer');
  const tc = useTranslations('common');
  const [form, setForm] = useState<Record<string, string>>({ name: '', type: 'WALK_IN', mobile: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const body: Record<string, string> = { name: form.name.trim(), type: form.type };
      if (form.mobile.trim()) body.mobile = form.mobile.trim();
      const res = await api<{ id: string }>('/customers', { method: 'POST', json: body });
      await onCreated(res.id);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div className="card w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t('newCustomer')}</h2>
          <button type="button" onClick={onClose} className="text-gray-500 hover:text-gray-700" aria-label={tc('cancel')}>✕</button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="label">{t('name')} *</label>
            <input
              required
              autoFocus
              className="input"
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
            />
          </div>
          <div>
            <label className="label">{t('type')} *</label>
            <select className="input" value={form.type} onChange={(e) => set('type', e.target.value)}>
              {NON_INSURANCE_TYPES.map((x) => (
                <option key={x} value={x}>{x}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">{t('mobile')}</label>
            <input
              type="tel"
              inputMode="tel"
              className="input"
              value={form.mobile}
              onChange={(e) => set('mobile', e.target.value)}
            />
          </div>
          {error && (
            <p className="rounded-lg bg-rose-50 p-2 text-sm text-rose-700" role="alert">{error}</p>
          )}
          <div className="flex gap-2 pt-1">
            <button className="btn-primary flex-1" disabled={saving || !form.name.trim()}>
              {saving ? <span className="spinner" /> : tc('save')}
            </button>
            <button type="button" className="btn-secondary" onClick={onClose}>
              {tc('cancel')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
