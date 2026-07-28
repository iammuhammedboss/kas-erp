'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { api, ApiError } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { fmtOmr, fmtDate } from '@/lib/format';
import { IconPlus } from '@/components/icons';

interface CustomerCredit {
  id: string;
  balance: number | string;
  originPaymentId?: string | null;
  originVoucher?: string | null;
  createdAt?: string;
}

interface OpenInvoice {
  id: string;
  number: string;
  date: string;
  grandTotal: number | string;
  paidTotal: number | string;
}

export default function CustomerDetailPage({ params }: { params: { id: string } }) {
  const tc = useTranslations('common');
  const tCust = useTranslations('customer');
  const tv = useTranslations('vehicle');
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ['customer', params.id],
    queryFn: () => api<any>(`/customers/${params.id}`),
  });
  const { data: out } = useQuery({
    queryKey: ['customer-out', params.id],
    queryFn: () => api<{ balance: number }>(`/customers/${params.id}/outstanding`),
  });
  const { data: credits, isError: creditsError } = useQuery({
    queryKey: ['customer-credits', params.id],
    queryFn: () => api<CustomerCredit[]>(`/customers/${params.id}/credits`),
    // Backend may not expose this yet; never throw the whole page.
    retry: false,
  });

  const [applyForId, setApplyForId] = useState<string | null>(null);
  const [applyInvoiceId, setApplyInvoiceId] = useState('');
  const [applyError, setApplyError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);

  const { data: openInvoices } = useQuery({
    queryKey: ['open-invoices', params.id, 'for-credit-apply'],
    enabled: !!applyForId,
    queryFn: async () => {
      const [open, partial] = await Promise.all([
        api<{ items: OpenInvoice[] }>(
          `/invoices?customerId=${encodeURIComponent(params.id)}&status=OPEN&pageSize=100`,
        ),
        api<{ items: OpenInvoice[] }>(
          `/invoices?customerId=${encodeURIComponent(params.id)}&status=PARTIAL&pageSize=100`,
        ),
      ]);
      const merged = [...(open.items ?? []), ...(partial.items ?? [])];
      merged.sort((a, b) => +new Date(a.date) - +new Date(b.date));
      return merged;
    },
  });

  if (!data) return <div className="card text-gray-500">{tc('loading')}</div>;

  function openApply(creditId: string) {
    setApplyForId(creditId);
    setApplyInvoiceId('');
    setApplyError(null);
  }

  function closeApply() {
    setApplyForId(null);
    setApplyInvoiceId('');
    setApplyError(null);
  }

  async function submitApply() {
    if (!applyForId || !applyInvoiceId) {
      setApplyError('Choose an invoice to apply this credit to');
      return;
    }
    setApplying(true);
    setApplyError(null);
    try {
      await api(`/customers/${params.id}/credits/${applyForId}/apply`, {
        method: 'POST',
        json: { invoiceId: applyInvoiceId },
      });
      qc.invalidateQueries({ queryKey: ['customer-credits', params.id] });
      qc.invalidateQueries({ queryKey: ['customer-out', params.id] });
      qc.invalidateQueries({ queryKey: ['open-invoices', params.id, 'for-credit-apply'] });
      closeApply();
    } catch (e) {
      setApplyError(e instanceof ApiError ? e.message : (e as any)?.message ?? 'Failed');
    } finally {
      setApplying(false);
    }
  }

  return (
    <div className="space-y-3">
      <PageHeader
        title={data.name}
        subtitle={data.code}
        actions={
          <>
            <Link
              href={`/customers/${data.id}/edit`}
              className="btn-secondary btn-sm"
            >
              {tc('edit')}
            </Link>
            <Link
              href={`/customers/${data.id}/statement`}
              className="btn-secondary btn-sm"
            >
              View statement
            </Link>
            <Link
              href={`/customers/${data.id}/payments/new`}
              className="btn-secondary btn-sm"
            >
              Record payment
            </Link>
            <Link
              href={`/vehicles/new?customerId=${data.id}`}
              className="btn-primary btn-sm"
            >
              <IconPlus width={16} height={16} className="me-1" />
              {tv('newVehicle')}
            </Link>
          </>
        }
      />
      <div className="grid gap-3 md:grid-cols-2">
        <div className="card">
          <h2 className="mb-2 font-semibold">{tCust('newCustomer')}</h2>
          <dl className="space-y-1 text-sm">
            <Row k={tCust('type')} v={<span className="chip">{data.type}</span>} />
            <Row k={tCust('mobile')} v={data.mobile} />
            <Row k={tCust('email')} v={data.email} />
            <Row k={tCust('vatin')} v={data.vatin} />
            <Row k={tCust('alias')} v={data.alias} />
            <Row k={tCust('outstanding')} v={out ? fmtOmr(out.balance) : '—'} />
          </dl>
        </div>
        <div className="card">
          <h2 className="mb-2 font-semibold">{tv('history')}</h2>
          {data.vehicles?.length ? (
            <ul className="space-y-2 text-sm">
              {data.vehicles.map((v: any) => (
                <li key={v.id}>
                  <Link className="block rounded-lg border border-gray-200 p-2 active:bg-gray-50" href={`/vehicles/${v.id}`}>
                    <div className="font-semibold text-gray-900">{v.plateNumber}</div>
                    <div className="text-xs text-gray-500">
                      {v.make} {v.model} · {v.code}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500">{tc('empty')}</p>
          )}
        </div>
      </div>

      {/* Available credits panel — hidden silently if the endpoint isn't live yet */}
      {!creditsError && (
        <div className="card">
          <h2 className="mb-2 font-semibold">Available credits</h2>
          {!credits ? (
            <p className="text-sm text-gray-500">{tc('loading')}</p>
          ) : credits.length === 0 ? (
            <p className="text-sm text-gray-500">No unallocated credits.</p>
          ) : (
            <ul className="divide-y text-sm">
              {credits.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <div>
                    <div className="font-mono font-semibold">{fmtOmr(c.balance)}</div>
                    <div className="text-xs text-gray-500">
                      {c.originVoucher ? `From ${c.originVoucher}` : c.originPaymentId ? `Payment ${c.originPaymentId.slice(0, 8)}…` : 'Standalone credit'}
                      {c.createdAt && <> · {fmtDate(c.createdAt)}</>}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => openApply(c.id)}
                  >
                    Apply to invoice…
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {applyForId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          onClick={closeApply}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="mb-2 font-semibold">Apply credit to invoice</h3>
            <label className="label">Invoice</label>
            <select
              className="input"
              value={applyInvoiceId}
              onChange={(e) => setApplyInvoiceId(e.target.value)}
            >
              <option value="">— pick an open invoice —</option>
              {(openInvoices ?? []).map((inv) => {
                const o = Number(inv.grandTotal) - Number(inv.paidTotal);
                return (
                  <option key={inv.id} value={inv.id}>
                    {inv.number} · {fmtDate(inv.date)} · outstanding {fmtOmr(o)}
                  </option>
                );
              })}
            </select>
            {applyError && (
              <p className="mt-2 rounded bg-rose-50 p-2 text-sm text-rose-700">{applyError}</p>
            )}
            <div className="mt-3 flex justify-end gap-2">
              <button type="button" className="btn-secondary" onClick={closeApply}>
                {tc('cancel')}
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={submitApply}
                disabled={applying || !applyInvoiceId}
              >
                {applying ? <span className="spinner" /> : 'Apply'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ k, v }: { k: string; v: any }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-gray-500">{k}</dt>
      <dd className="text-end">{v ?? '—'}</dd>
    </div>
  );
}
