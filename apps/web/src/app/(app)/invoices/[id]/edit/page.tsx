'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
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

export default function EditInvoicePage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const tc = useTranslations('common');
  const tDoc = useTranslations('doc');
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [vat, setVat] = useState(5);
  const [mode, setMode] = useState<'CUSTOMER' | 'INSURANCE'>('CUSTOMER');
  const [customerId, setCustomerId] = useState('');
  const [insurance, setInsurance] = useState<InsuranceForm>(emptyInsurance());
  const [vehicleId, setVehicleId] = useState('');
  const [vehicleReceivedAt, setVehicleReceivedAt] = useState('');
  const [vehicleDeliveredAt, setVehicleDeliveredAt] = useState('');
  const [discount, setDiscount] = useState(0);
  const [roundOff, setRoundOff] = useState(0);
  const [notes, setNotes] = useState('');
  const [terms, setTerms] = useState('');
  const [items, setItems] = useState<Line[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['invoice', params.id],
    queryFn: () => api<any>(`/invoices/${params.id}`),
  });

  useEffect(() => {
    api<any>('/vehicles?pageSize=200').then((r) => setVehicles(r.items));
    api<number>('/settings/vatPercent').then((v) => setVat(Number(v ?? 5))).catch(() => {});
  }, []);

  useEffect(() => {
    if (!data) return;
    const claim = data.insuranceClaim;
    if (claim) {
      setMode('INSURANCE');
      setInsurance({
        insuranceCompanyId: claim.insuranceCompanyId,
        vehicleOwnerName: claim.vehicleOwnerName ?? '',
        vehiclePlate: claim.vehiclePlate ?? '',
        claimNumber: claim.claimNumber ?? '',
        policyNumber: claim.policyNumber ?? '',
        surveyorName: claim.surveyorName ?? '',
        lpoNumber: claim.lpoNumber ?? '',
        approvalNumber: claim.approvalNumber ?? '',
        accidentDate: claim.accidentDate ? String(claim.accidentDate).slice(0, 10) : '',
        notes: claim.notes ?? '',
      });
    } else {
      setMode('CUSTOMER');
      setCustomerId(data.customerId ?? '');
    }
    setVehicleId(data.vehicleId ?? '');
    setVehicleReceivedAt(
      data.vehicleReceivedAt ? String(data.vehicleReceivedAt).slice(0, 10) : '',
    );
    setVehicleDeliveredAt(
      data.vehicleDeliveredAt ? String(data.vehicleDeliveredAt).slice(0, 10) : '',
    );
    setDiscount(Number(data.discount ?? 0));
    setRoundOff(Number(data.roundOff ?? 0));
    setNotes(data.notes ?? '');
    setTerms(data.terms ?? '');
    setItems(
      (data.items ?? []).map((l: any) => ({
        type: l.type,
        name: l.name,
        description: l.description ?? '',
        unit: l.unit ?? '',
        quantity: Number(l.quantity),
        rate: Number(l.rate),
        discount: Number(l.discount),
        vatPercent: Number(l.vatPercent),
      })),
    );
  }, [data]);

  if (isLoading || !data) return <div className="card text-gray-500">{tc('loading')}</div>;

  const t = totals(items, discount, roundOff);
  const effectiveCustomerId =
    mode === 'INSURANCE' ? insurance.insuranceCompanyId : customerId;
  const canSave = !!effectiveCustomerId && !!vehicleReceivedAt;
  const isCancelled = data.status === 'CANCELLED';
  // Lines are editable on any non-cancelled invoice — when payments exist we
  // warn the user that the balance will be recomputed and any overpayment
  // becomes a customer credit.
  const linesEditable = !isCancelled;
  const paidTotal = Number(data.paidTotal ?? 0);
  const hasPayments = paidTotal > 0;

  async function submit() {
    setSaving(true);
    setError(null);
    try {
      const updated = await api<any>(`/invoices/${params.id}`, {
        method: 'PUT',
        json: {
          customerId: effectiveCustomerId,
          vehicleId: vehicleId || undefined,
          vehicleReceivedAt,
          vehicleDeliveredAt: vehicleDeliveredAt || undefined,
          insurance: insurancePayload(mode, insurance),
          notes,
          terms,
          ...(linesEditable
            ? { discount, roundOff, items }
            : {}),
        },
      });
      const newGrand = Number(updated?.grandTotal ?? t.grand);
      const newPaid = Number(updated?.paidTotal ?? paidTotal);
      const newStatus = updated?.status as string | undefined;
      const newBalance = newGrand - newPaid;
      if (hasPayments && newStatus) {
        // Pass a short summary back to the detail page via sessionStorage
        // so the toast survives the navigation.
        try {
          sessionStorage.setItem(
            'invoiceEditResult',
            JSON.stringify({
              id: params.id,
              status: newStatus,
              balance: newBalance,
              grandTotal: newGrand,
              paidTotal: newPaid,
            }),
          );
        } catch {
          /* sessionStorage may be unavailable */
        }
      }
      router.replace(`/invoices/${params.id}`);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <PageHeader title={tDoc('editInvoice')} subtitle={data.number} />
      {isCancelled && (
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">
          This invoice is cancelled and read-only.
        </div>
      )}
      {!isCancelled && hasPayments && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <strong>⚠ {fmtOmr(paidTotal)} already received.</strong>{' '}
          Editing this invoice will recompute the balance: amounts paid above the new total
          become a customer credit and are auto-applied to the oldest open invoice.
        </div>
      )}
      <div className="card space-y-3">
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
              {vehicles.map((v) => (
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
              disabled={isCancelled}
            />
          </div>
          <div>
            <label className="label">Vehicle delivered date</label>
            <input
              type="date"
              className="input"
              value={vehicleDeliveredAt}
              onChange={(e) => setVehicleDeliveredAt(e.target.value)}
              disabled={isCancelled}
            />
          </div>
          <div>
            <label className="label">Notes</label>
            <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>
      </div>

      {linesEditable && (
        <>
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
        </>
      )}

      {error && <p className="rounded bg-rose-50 p-2 text-sm text-rose-700">{error}</p>}

      <div className="flex gap-2">
        <button onClick={submit} disabled={saving || !canSave} className="btn-primary flex-1">
          {saving ? <span className="spinner" /> : tc('save')}
        </button>
        <button onClick={() => history.back()} className="btn-secondary">
          {tc('cancel')}
        </button>
      </div>
    </div>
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
