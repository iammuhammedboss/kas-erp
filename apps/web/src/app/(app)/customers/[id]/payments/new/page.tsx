'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { fmtOmr, fmtDate } from '@/lib/format';

interface OpenInvoice {
  id: string;
  number: string;
  date: string;
  grandTotal: number | string;
  paidTotal: number | string;
  status: string;
}

interface OpenInvoiceListResponse {
  items: OpenInvoice[];
}

const METHODS = ['CASH', 'BANK', 'CARD', 'TRANSFER'] as const;
type Method = (typeof METHODS)[number];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function outstandingOf(inv: OpenInvoice) {
  return Number(inv.grandTotal) - Number(inv.paidTotal);
}

export default function NewCustomerPaymentPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const tc = useTranslations('common');
  const tp = useTranslations('payment');

  const [amount, setAmount] = useState<number>(0);
  const [method, setMethod] = useState<Method>('CASH');
  const [date, setDate] = useState<string>(todayIso());
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [allocations, setAllocations] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: customer } = useQuery({
    queryKey: ['customer', params.id],
    queryFn: () => api<any>(`/customers/${params.id}`),
  });

  // The list endpoint only accepts a single status, so fan out two calls.
  const { data: openInvoices, isLoading: loadingInvoices } = useQuery({
    queryKey: ['open-invoices', params.id],
    queryFn: async () => {
      const [open, partial] = await Promise.all([
        api<OpenInvoiceListResponse>(
          `/invoices?customerId=${encodeURIComponent(params.id)}&status=OPEN&pageSize=100`,
        ),
        api<OpenInvoiceListResponse>(
          `/invoices?customerId=${encodeURIComponent(params.id)}&status=PARTIAL&pageSize=100`,
        ),
      ]);
      const merged: OpenInvoice[] = [...(open.items ?? []), ...(partial.items ?? [])];
      // Oldest first — auto-distribute walks this order.
      merged.sort((a, b) => +new Date(a.date) - +new Date(b.date));
      return merged;
    },
  });

  const totalAllocated = useMemo(() => {
    let sum = 0;
    for (const v of Object.values(allocations)) sum += Number(v) || 0;
    return sum;
  }, [allocations]);

  const remainder = useMemo(() => {
    return Math.max(0, Number(amount) - totalAllocated);
  }, [amount, totalAllocated]);

  const overAllocated = totalAllocated > Number(amount) + 0.0005;

  function setAllocationFor(id: string, value: number) {
    setAllocations((a) => ({ ...a, [id]: Number.isFinite(value) && value > 0 ? value : 0 }));
  }

  function autoDistribute() {
    if (!openInvoices?.length || !(amount > 0)) return;
    let remaining = Number(amount);
    const next: Record<string, number> = {};
    for (const inv of openInvoices) {
      if (remaining <= 0) break;
      const out = outstandingOf(inv);
      if (out <= 0) continue;
      const take = Math.min(out, remaining);
      next[inv.id] = Number(take.toFixed(3));
      remaining = Number((remaining - take).toFixed(3));
    }
    setAllocations(next);
  }

  function clearAllocations() {
    setAllocations({});
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!(amount > 0)) {
      setError(tp('errAmount'));
      return;
    }
    if (overAllocated) {
      setError(tp('errOverAllocated'));
      return;
    }
    // Per-line cap: each allocation ≤ that invoice's outstanding.
    for (const inv of openInvoices ?? []) {
      const a = Number(allocations[inv.id] ?? 0);
      if (a > outstandingOf(inv) + 0.0005) {
        setError(tp('errAllocationExceeds', { number: inv.number, amount: fmtOmr(outstandingOf(inv)) }));
        return;
      }
    }
    const payload = {
      customerId: params.id,
      amount: Number(amount),
      method,
      date,
      reference: reference || undefined,
      notes: notes || undefined,
      allocations: Object.entries(allocations)
        .filter(([, v]) => Number(v) > 0)
        .map(([invoiceId, amt]) => ({ invoiceId, amount: Number(amt) })),
    };
    setSaving(true);
    try {
      await api(`/customers/${params.id}/payments`, { method: 'POST', json: payload });
      router.replace(`/customers/${params.id}/statement`);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <PageHeader
        title={tp('title')}
        subtitle={customer?.name}
      />
      <form onSubmit={submit} className="card grid grid-cols-1 gap-3 md:grid-cols-4">
        <div>
          <label className="label">{tp('amount')} *</label>
          <input
            type="number"
            step="any"
            inputMode="decimal"
            className="input"
            required
            value={amount || ''}
            onChange={(e) => setAmount(+e.target.value)}
            placeholder="0.000"
          />
        </div>
        <div>
          <label className="label">{tp('method')} *</label>
          <select className="input" value={method} onChange={(e) => setMethod(e.target.value as Method)}>
            {METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label className="label">{tp('date')} *</label>
          <input
            type="date"
            className="input"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div>
          <label className="label">{tp('reference')}</label>
          <input
            className="input"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder={tp('referencePlaceholder')}
          />
        </div>
        <div className="md:col-span-4">
          <label className="label">{tp('notes')}</label>
          <textarea
            className="input"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </form>

      <div className="card space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">{tp('allocateTitle')}</h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={autoDistribute}
              disabled={!(amount > 0) || !openInvoices?.length}
              className="btn-secondary btn-sm"
            >
              {tp('autoDistribute')}
            </button>
            <button
              type="button"
              onClick={clearAllocations}
              className="btn-secondary btn-sm"
              disabled={!Object.keys(allocations).length}
            >
              {tp('clear')}
            </button>
          </div>
        </div>
        {loadingInvoices ? (
          <p className="text-sm text-gray-500">{tc('loading')}</p>
        ) : !openInvoices?.length ? (
          <p className="text-sm text-gray-500">
            {tp('noOpenInvoices')}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>{tp('invoiceNumber')}</th>
                  <th>{tp('date')}</th>
                  <th className="text-end">{tp('grandTotal')}</th>
                  <th className="text-end">{tp('outstanding')}</th>
                  <th className="text-end">{tp('allocation')}</th>
                </tr>
              </thead>
              <tbody>
                {openInvoices.map((inv) => {
                  const out = outstandingOf(inv);
                  const a = allocations[inv.id] ?? '';
                  return (
                    <tr key={inv.id}>
                      <td className="font-mono">{inv.number}</td>
                      <td>{fmtDate(inv.date)}</td>
                      <td className="text-end font-mono">{fmtOmr(inv.grandTotal)}</td>
                      <td className="text-end font-mono">{fmtOmr(out)}</td>
                      <td className="text-end">
                        <input
                          type="number"
                          step="any"
                          inputMode="decimal"
                          className="input w-32 text-end"
                          value={a}
                          max={out}
                          min={0}
                          onChange={(e) => setAllocationFor(inv.id, +e.target.value)}
                          placeholder="0.000"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t font-semibold">
                  <td colSpan={3} className="text-end">{tp('totalAllocated')}</td>
                  <td className="text-end font-mono">{fmtOmr(totalAllocated)}</td>
                  <td className="text-end font-mono">
                    {overAllocated ? <span className="text-rose-600">{fmtOmr(totalAllocated)}</span> : fmtOmr(totalAllocated)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-sm">
          <span className="text-gray-600">
            {tp('paymentAmount')}: <span className="font-mono font-semibold">{fmtOmr(amount)}</span>
          </span>
          <span className="text-gray-600">
            {tp('allocated')}: <span className="font-mono font-semibold">{fmtOmr(totalAllocated)}</span>
          </span>
          <span className={overAllocated ? 'text-rose-700' : remainder > 0 ? 'text-amber-700' : 'text-emerald-700'}>
            {overAllocated ? (
              <>{tp('overAllocatedBy')} <span className="font-mono font-semibold">{fmtOmr(totalAllocated - Number(amount))}</span></>
            ) : remainder > 0 ? (
              <>{tp('remainder')} <span className="font-mono font-semibold">{fmtOmr(remainder)}</span> {tp('remainderCredit')}</>
            ) : (
              <>{tp('fullyAllocated')}</>
            )}
          </span>
        </div>
      </div>

      {error && <p className="rounded-lg bg-rose-50 p-2 text-sm text-rose-700">{error}</p>}

      <div className="flex gap-2">
        <button
          onClick={submit}
          disabled={saving || !(amount > 0) || overAllocated}
          className="btn-primary flex-1"
        >
          {saving ? <span className="spinner" /> : `${tp('record')} ${amount ? fmtOmr(amount) : ''}`}
        </button>
        <button type="button" onClick={() => history.back()} className="btn-secondary">
          {tc('cancel')}
        </button>
      </div>
    </div>
  );
}
