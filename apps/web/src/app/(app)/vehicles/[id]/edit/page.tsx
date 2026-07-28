'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { VEHICLE_COLORS } from '@/lib/vehicle-makes';

interface CustomerOption {
  id: string;
  code: string;
  name: string;
  type: string;
}

// Keys the API's VehicleDto accepts on PUT. The global ValidationPipe runs with
// forbidNonWhitelisted, so the payload must contain ONLY these keys.
const STRING_KEYS = [
  'customerId',
  'plateNumber',
  'make',
  'model',
  'color',
  'chassisNumber',
  'engineNumber',
  'fuelLevel',
  'notes',
  'ownerName',
  'ownerMobile',
] as const;
const NUMBER_KEYS = ['year', 'odometer'] as const;

export default function EditVehiclePage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const t = useTranslations('vehicle');
  const tc = useTranslations('common');

  const { data, isError } = useQuery({
    queryKey: ['vehicle', params.id],
    queryFn: () => api<any>(`/vehicles/${params.id}`),
  });

  const [form, setForm] = useState<Record<string, string>>({});
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!data || ready) return;
    setForm({
      customerId: data.customerId ?? '',
      plateNumber: data.plateNumber ?? '',
      make: data.make ?? '',
      model: data.model ?? '',
      year: data.year != null ? String(data.year) : '',
      color: data.color ?? '',
      chassisNumber: data.chassisNumber ?? '',
      engineNumber: data.engineNumber ?? '',
      odometer: data.odometer != null ? String(data.odometer) : '',
      fuelLevel: data.fuelLevel ?? '',
      notes: data.notes ?? '',
      ownerName: data.ownerName ?? '',
      ownerMobile: data.ownerMobile ?? '',
    });
    setReady(true);
  }, [data, ready]);

  useEffect(() => {
    api<{ items: CustomerOption[] }>('/customers?pageSize=200')
      .then((r) => setCustomers(r.items))
      .catch(() => setCustomers([]));
  }, []);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload: Record<string, string | number> = {};
      for (const k of STRING_KEYS) {
        const v = (form[k] ?? '').trim();
        const required = k === 'customerId' || k === 'plateNumber' || k === 'make' || k === 'model';
        if (required) payload[k] = v;
        else if (v) payload[k] = v;
      }
      for (const k of NUMBER_KEYS) {
        const v = (form[k] ?? '').trim();
        if (v) payload[k] = Number(v);
      }
      await api(`/vehicles/${params.id}`, { method: 'PUT', json: payload });
      router.replace(`/vehicles/${params.id}`);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  if (isError) return <div className="card text-rose-700">{tc('error')}</div>;
  if (!ready) return <div className="card text-gray-500">{tc('loading')}</div>;

  const owner = customers.find((c) => c.id === form.customerId);

  return (
    <div>
      <PageHeader title={`${tc('edit')} · ${data.plateNumber}`} subtitle={data.code} />
      <form onSubmit={submit} className="card grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="md:col-span-2">
          <label className="label">{t('owner')} *</label>
          <select required className="input" value={form.customerId} onChange={(e) => set('customerId', e.target.value)}>
            {/* Keep the current owner selectable even if the 200-row list didn't include it. */}
            {owner ? null : <option value={form.customerId}>{data.customer?.name ?? '—'}</option>}
            <option value="">—</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>
        </div>

        <Input label={`${t('plate')} *`} value={form.plateNumber} onChange={(v) => set('plateNumber', v)} required />
        <Input label={`${t('make')} *`} value={form.make} onChange={(v) => set('make', v)} required />
        <Input label={`${t('model')} *`} value={form.model} onChange={(v) => set('model', v)} required />
        <Input label={t('year')} type="number" value={form.year} onChange={(v) => set('year', v)} />

        <div>
          <label className="label">{t('color')}</label>
          <input
            className="input"
            list="vehicle-colors"
            value={form.color ?? ''}
            onChange={(e) => set('color', e.target.value)}
          />
          <datalist id="vehicle-colors">
            {VEHICLE_COLORS.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>

        <Input label={t('chassis')} value={form.chassisNumber} onChange={(v) => set('chassisNumber', v)} />
        <Input label={t('engine')} value={form.engineNumber} onChange={(v) => set('engineNumber', v)} />
        <Input label={t('odometer')} type="number" value={form.odometer} onChange={(v) => set('odometer', v)} />

        <div>
          <label className="label">{t('fuel')}</label>
          <select className="input" value={form.fuelLevel ?? ''} onChange={(e) => set('fuelLevel', e.target.value)}>
            <option value="">—</option>
            <option>EMPTY</option>
            <option>QUARTER</option>
            <option>HALF</option>
            <option>THREE_QUARTER</option>
            <option>FULL</option>
          </select>
        </div>

        <Input label={t('ownerName')} value={form.ownerName} onChange={(v) => set('ownerName', v)} />
        <Input label={t('ownerMobile')} type="tel" value={form.ownerMobile} onChange={(v) => set('ownerMobile', v)} />

        {error && (
          <p className="md:col-span-2 rounded-lg bg-rose-50 p-2 text-sm text-rose-700" role="alert">
            {error}
          </p>
        )}
        <div className="md:col-span-2 flex gap-2">
          <button
            className="btn-primary flex-1"
            disabled={saving || !form.customerId || !form.plateNumber?.trim() || !form.make?.trim() || !form.model?.trim()}
          >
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

function Input({
  label,
  value,
  onChange,
  type = 'text',
  required,
}: {
  label: string;
  value: string | undefined;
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
