'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { Line, LineItemsEditor, totals } from '@/components/line-items-editor';
import {
  CustomerOrInsurance,
  emptyInsurance,
  insurancePayload,
  type InsuranceForm,
} from '@/components/customer-or-insurance';
import { fmtOmr } from '@/lib/format';
import { useConfirmLeave, useDirtyOnChange } from '@/lib/unsaved-changes';

const TYPES = [
  'PROFORMA_INVOICE',
  'TAX_INVOICE',
  'SALES_INVOICE',
  'INSURANCE_INVOICE',
  'WALK_IN_INVOICE',
  'SALVAGE_INVOICE',
] as const;

export default function NewInvoicePage() {
  const router = useRouter();
  const search = useSearchParams();
  const tc = useTranslations('common');
  const tDoc = useTranslations('doc');
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [vat, setVat] = useState(5);
  const [type, setType] = useState<typeof TYPES[number]>('TAX_INVOICE');
  const [mode, setMode] = useState<'CUSTOMER' | 'INSURANCE'>('CUSTOMER');
  const [customerId, setCustomerId] = useState(search.get('customerId') ?? '');
  const [insurance, setInsurance] = useState<InsuranceForm>(emptyInsurance());
  const [vehicleId, setVehicleId] = useState(search.get('vehicleId') ?? '');
  const [vehicleReceivedAt, setVehicleReceivedAt] = useState('');
  const [vehicleDeliveredAt, setVehicleDeliveredAt] = useState('');
  const [discount, setDiscount] = useState(0);
  const [roundOff, setRoundOff] = useState(0);
  const [notes, setNotes] = useState('');
  const [terms, setTerms] = useState('');
  const [items, setItems] = useState<Line[]>([
    { type: 'LABOUR', name: '', quantity: 1, rate: 0, vatPercent: 5 },
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const confirmLeave = useConfirmLeave();
  const { reset: resetDirty } = useDirtyOnChange([
    type,
    mode,
    customerId,
    insurance,
    vehicleId,
    vehicleReceivedAt,
    vehicleDeliveredAt,
    discount,
    roundOff,
    notes,
    terms,
    items,
  ]);

  useEffect(() => {
    api<any>('/vehicles?pageSize=200').then((r) => setVehicles(r.items));
    api<number>('/settings/vatPercent').then((v) => setVat(Number(v ?? 5))).catch(() => {});
  }, []);

  // Auto-pick INSURANCE_INVOICE when toggled to insurance mode.
  useEffect(() => {
    if (mode === 'INSURANCE' && type !== 'INSURANCE_INVOICE') {
      setType('INSURANCE_INVOICE');
    }
  }, [mode, type]);

  useEffect(() => {
    if (mode !== 'CUSTOMER' || !vehicleId) return;
    const v = vehicles.find((x) => x.id === vehicleId);
    if (v?.customerId) setCustomerId(v.customerId);
  }, [vehicleId, vehicles, mode]);

  const t = totals(items, discount, roundOff);
  const effectiveCustomerId =
    mode === 'INSURANCE' ? insurance.insuranceCompanyId : customerId;
  const canSave =
    !!effectiveCustomerId &&
    !!vehicleReceivedAt &&
    items.some((i) => i.name.trim()) &&
    (mode !== 'INSURANCE' || !!insurance.insuranceCompanyId);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await api<{ id: string }>('/invoices', {
        method: 'POST',
        json: {
          type,
          customerId: effectiveCustomerId,
          vehicleId: vehicleId || undefined,
          vehicleReceivedAt,
          vehicleDeliveredAt: vehicleDeliveredAt || undefined,
          insurance: insurancePayload(mode, insurance),
          discount,
          roundOff,
          notes,
          terms,
          items,
        },
      });
      resetDirty();
      router.replace(`/invoices/${res.id}`);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="space-y-3" onSubmit={submit}>
      <PageHeader title={tDoc('newInvoice')} />
      <div className="card space-y-3">
        <div>
          <label className="label">Type *</label>
          <select className="input" value={type} onChange={(e) => setType(e.target.value as any)}>
            {TYPES.map((x) => (
              <option key={x} value={x}>
                {x.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </div>
        <CustomerOrInsurance
          mode={mode}
          onModeChange={(m) => {
            setMode(m);
            if (m === 'CUSTOMER') setInsurance(emptyInsurance());
            else setCustomerId('');
          }}
          customerId={customerId}
          onCustomerChange={setCustomerId}
          insurance={insurance}
          onInsuranceChange={setInsurance}
          required
        />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <label className="label">{tDoc('vehicle')}</label>
            <select
              className="input"
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
            >
              <option value="">—</option>
              {vehicles
                .filter((v) =>
                  mode === 'CUSTOMER'
                    ? !customerId || v.customerId === customerId
                    : true,
                )
                .map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.code} · {v.plateNumber} {v.make}
                    {v.ownerName ? ` (${v.ownerName})` : ''}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="label">Vehicle received date *</label>
            <input
              type="date"
              className="input"
              value={vehicleReceivedAt}
              onChange={(e) => setVehicleReceivedAt(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label">Vehicle delivered date</label>
            <input
              type="date"
              className="input"
              value={vehicleDeliveredAt}
              onChange={(e) => setVehicleDeliveredAt(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Notes</label>
            <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>
      </div>

      <h2 className="px-1 text-sm font-semibold text-gray-700">{tDoc('items')}</h2>
      <LineItemsEditor value={items} onChange={setItems} defaultVat={vat} />

      <div className="grid gap-3 md:grid-cols-3">
        <div className="card md:col-span-2">
          <label className="label">Terms</label>
          <textarea
            className="input"
            rows={3}
            value={terms}
            onChange={(e) => setTerms(e.target.value)}
          />
        </div>
        <div className="card">
          <Row k={tDoc('subTotal')} v={fmtOmr(t.sub)} />
          <Row k={tDoc('vat')} v={fmtOmr(t.vat)} />
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-sm text-gray-500">{tDoc('discount')}</span>
            <input
              type="number"
              step="any"
              inputMode="decimal"
              className="input w-28 text-end"
              value={discount}
              onChange={(e) => setDiscount(+e.target.value)}
            />
          </div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="text-sm text-gray-500">{tDoc('roundOff')}</span>
            <input
              type="number"
              step="any"
              inputMode="decimal"
              className="input w-28 text-end"
              value={roundOff}
              onChange={(e) => setRoundOff(+e.target.value)}
            />
          </div>
          <div className="mt-1 flex justify-between border-t pt-2 text-base font-bold">
            <span>{tDoc('grandTotal')}</span>
            <span>{fmtOmr(t.grand)}</span>
          </div>
        </div>
      </div>

      {error && <p className="rounded bg-rose-50 p-2 text-sm text-rose-700">{error}</p>}

      <div className="flex gap-2">
        <button type="submit" disabled={saving || !canSave} className="btn-primary flex-1">
          {saving ? <span className="spinner" /> : tc('save')}
        </button>
        <button type="button" onClick={() => confirmLeave(() => history.back())} className="btn-secondary">
          {tc('cancel')}
        </button>
      </div>
    </form>
  );
}

function Row({ k, v }: { k: string; v: any }) {
  return (
    <div className="flex justify-between py-1 text-sm">
      <span className="text-gray-500">{k}</span>
      <span className="font-medium">{v}</span>
    </div>
  );
}
