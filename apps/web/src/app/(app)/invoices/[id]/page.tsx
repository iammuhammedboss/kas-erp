'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { api, openAuthedFile, printAuthedFile } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { useConfirm } from '@/lib/confirm';
import { PageHeader } from '@/components/page-header';
import { fmtOmr, fmtDate } from '@/lib/format';
import { IconCopy, IconEdit, IconTrash } from '@/components/icons';

interface EditResult {
  id: string;
  status: string;
  balance: number;
  grandTotal: number;
  paidTotal: number;
}

const STATUS_TONE: Record<string, string> = {
  OPEN: 'bg-amber-100 text-amber-700',
  PARTIAL: 'bg-sky-100 text-sky-700',
  PAID: 'bg-emerald-100 text-emerald-700',
  CANCELLED: 'bg-gray-100 text-gray-700',
};

export default function InvoiceDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const qc = useQueryClient();
  const tDoc = useTranslations('doc');
  const tc = useTranslations('common');
  const { showError } = useToast();
  const confirm = useConfirm();
  const { data } = useQuery({
    queryKey: ['invoice', params.id],
    queryFn: () => api<any>(`/invoices/${params.id}`),
  });
  const [pay, setPay] = useState({ amount: 0, method: 'CASH', reference: '' });
  const [error, setError] = useState<string | null>(null);
  const [editToast, setEditToast] = useState<EditResult | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = sessionStorage.getItem('invoiceEditResult');
      if (!raw) return;
      const parsed = JSON.parse(raw) as EditResult;
      if (parsed && parsed.id === params.id) {
        setEditToast(parsed);
        sessionStorage.removeItem('invoiceEditResult');
        const timer = setTimeout(() => setEditToast(null), 10_000);
        return () => clearTimeout(timer);
      }
    } catch {
      /* ignore */
    }
  }, [params.id]);

  if (!data) return <div className="card text-gray-500">{tc('loading')}</div>;

  async function duplicate() {
    const copy = await api<{ id: string }>(`/invoices/${params.id}/duplicate`, { method: 'POST' });
    router.push(`/invoices/${copy.id}`);
  }
  async function remove() {
    if (!(await confirm(tc('confirmDelete')))) return;
    try {
      await api(`/invoices/${params.id}`, { method: 'DELETE' });
      router.replace('/invoices');
    } catch (e: any) {
      showError(e.message);
    }
  }
  const canDelete =
    Number(data.paidTotal) === 0 &&
    (data.type === 'PROFORMA_INVOICE' || data.status === 'CANCELLED');
  const insurer = data.insuranceClaim?.insuranceCompany;
  const ownerName = data.insuranceClaim?.vehicleOwnerName ?? data.vehicle?.ownerName;

  async function record() {
    setError(null);
    if (!(pay.amount > 0)) {
      setError('Amount must be positive');
      return;
    }
    try {
      await api(`/invoices/${params.id}/payments`, { method: 'POST', json: pay });
      qc.invalidateQueries({ queryKey: ['invoice', params.id] });
      setPay({ amount: 0, method: 'CASH', reference: '' });
    } catch (e: any) {
      setError(e.message);
    }
  }

  const outstanding = Number(data.grandTotal) - Number(data.paidTotal);

  return (
    <div className="space-y-3">
      <PageHeader
        title={data.number}
        subtitle={insurer ? `${insurer.name} · ${ownerName ?? ''}` : data.customer?.name}
        actions={
          <>
            <Link href={`/invoices/${params.id}/edit`} className="btn-secondary btn-sm">
              <IconEdit width={16} height={16} className="me-1" />
              {tc('edit')}
            </Link>
            <button onClick={duplicate} className="btn-secondary btn-sm">
              <IconCopy width={16} height={16} className="me-1" />
              {tc('duplicate')}
            </button>
            <button
              onClick={remove}
              disabled={!canDelete}
              title={
                !canDelete
                  ? 'Cancel posted invoice or remove payments before deleting'
                  : undefined
              }
              className={
                'btn-sm ' +
                (canDelete
                  ? 'rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-rose-700 hover:bg-rose-100'
                  : 'rounded-xl border border-gray-200 bg-gray-50 px-3 py-1.5 text-gray-400 cursor-not-allowed')
              }
            >
              <IconTrash width={16} height={16} className="me-1" />
              {tc('delete')}
            </button>
            <button
              onClick={() => printAuthedFile(`/invoices/${params.id}/pdf`).catch(() => showError(tc('error')))}
              className="btn-secondary btn-sm"
            >
              {tDoc('print')}
            </button>
            <button
              onClick={() => openAuthedFile(`/invoices/${params.id}/pdf`).catch(() => showError(tc('error')))}
              className="btn-secondary btn-sm"
            >
              {tDoc('downloadPdf')}
            </button>
          </>
        }
      />
      {editToast && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">
          <strong>Invoice updated.</strong> New status: <strong>{editToast.status}</strong> ·
          New balance: <strong>{fmtOmr(editToast.balance)}</strong>
          {editToast.balance < 0 && (
            <> · Overpayment of <strong>{fmtOmr(-editToast.balance)}</strong> moved to customer credits and auto-applied to the oldest open invoice.</>
          )}
        </div>
      )}
      {insurer && (
        <div className="card">
          <Row k={tDoc('insuranceCompany')} v={insurer.name} />
          {ownerName && <Row k={tDoc('vehicleOwner')} v={ownerName} />}
          {data.insuranceClaim?.claimNumber && (
            <Row k={tDoc('claimNumber')} v={data.insuranceClaim.claimNumber} />
          )}
          {data.insuranceClaim?.policyNumber && (
            <Row k={tDoc('policyNumber')} v={data.insuranceClaim.policyNumber} />
          )}
        </div>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="card">
          <Row k={tDoc('status')} v={<span className={`badge ${STATUS_TONE[data.status]}`}>{data.status}</span>} />
          <Row k={tDoc('type')} v={data.type} />
          <Row k={tDoc('date')} v={fmtDate(data.date)} />
          <Row
            k={tDoc('vehicle')}
            v={
              data.vehicle
                ? `${data.vehicle.plateNumber} · ${data.vehicle.make} ${data.vehicle.model}`
                : '—'
            }
          />
        </div>
        <div className="card">
          <Row k={tDoc('subTotal')} v={fmtOmr(data.subTotal)} />
          <Row k={tDoc('vat')} v={fmtOmr(data.vatTotal)} />
          <Row k={tDoc('discount')} v={fmtOmr(data.discount)} />
          <Row k={tDoc('roundOff')} v={fmtOmr(data.roundOff)} />
          <div className="mt-1 flex justify-between border-t pt-1 text-base font-bold">
            <span>{tDoc('grandTotal')}</span>
            <span>{fmtOmr(data.grandTotal)}</span>
          </div>
          <Row k={tDoc('paid')} v={fmtOmr(data.paidTotal)} />
          <div
            className={
              'mt-1 flex justify-between border-t pt-1 text-sm font-semibold ' +
              (outstanding > 0 ? 'text-rose-600' : 'text-emerald-700')
            }
          >
            <span>{tDoc('balance')}</span>
            <span>{fmtOmr(outstanding)}</span>
          </div>
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>{tDoc('type')}</th>
              <th>{tDoc('name')}</th>
              <th>{tDoc('qty')}</th>
              <th>{tDoc('rate')}</th>
              <th>{tDoc('vatPercent')}</th>
              <th className="text-end">{tDoc('amount')}</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((i: any) => (
              <tr key={i.id}>
                <td>{i.type}</td>
                <td>{i.name}</td>
                <td>{i.quantity}</td>
                <td>{i.rate}</td>
                <td>{i.vatPercent}</td>
                <td className="text-end font-mono">{fmtOmr(i.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.status !== 'PAID' && data.status !== 'CANCELLED' && (
        <div className="card">
          <h2 className="mb-2 font-semibold">{tDoc('recordPayment')}</h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
            <div>
              <label className="label">{tDoc('amount')}</label>
              <input
                type="number"
                step="any"
                inputMode="decimal"
                className="input"
                value={pay.amount || ''}
                onChange={(e) => setPay({ ...pay, amount: +e.target.value })}
                placeholder="0.000"
              />
            </div>
            <div>
              <label className="label">{tDoc('method')}</label>
              <select
                className="input"
                value={pay.method}
                onChange={(e) => setPay({ ...pay, method: e.target.value })}
              >
                <option value="CASH">{tDoc('methodCash')}</option>
                <option value="BANK">{tDoc('methodBank')}</option>
                <option value="CARD">{tDoc('methodCard')}</option>
                <option value="TRANSFER">{tDoc('methodTransfer')}</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="label">{tDoc('reference')}</label>
              <input
                className="input"
                value={pay.reference}
                onChange={(e) => setPay({ ...pay, reference: e.target.value })}
              />
            </div>
          </div>
          {error && <p className="mt-2 rounded bg-rose-50 p-2 text-sm text-rose-700">{error}</p>}
          <button
            className="btn-primary mt-3 w-full sm:w-auto"
            onClick={record}
            disabled={!(pay.amount > 0)}
          >
            Record {pay.amount ? fmtOmr(pay.amount) : ''}
          </button>
        </div>
      )}

      <div className="card overflow-x-auto">
        <h2 className="mb-2 font-semibold">{tDoc('payments')}</h2>
        <table className="table">
          <thead>
            <tr>
              <th>{tDoc('voucher')}</th>
              <th>{tDoc('date')}</th>
              <th>{tDoc('method')}</th>
              <th>{tDoc('reference')}</th>
              <th className="text-end">{tDoc('amount')}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.payments?.length ? (
              data.payments.map((p: any) => (
                <tr key={p.id}>
                  <td className="font-mono">{p.voucherNumber}</td>
                  <td>{fmtDate(p.date)}</td>
                  <td>{p.method}</td>
                  <td>{p.reference ?? '—'}</td>
                  <td className="text-end font-mono">{fmtOmr(p.amount)}</td>
                  <td className="text-end">
                    <button
                      className="rounded-lg border border-gray-200 bg-gray-50 px-2 py-1 text-xs hover:bg-gray-100"
                      onClick={() => openAuthedFile(`/payments/${p.id}/receipt`).catch(() => showError(tc('error')))}
                    >
                      {tDoc('receipt')}
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="text-center text-gray-500">
                  {tDoc('noPayments')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: any }) {
  return (
    <div className="flex justify-between gap-4 py-1 text-sm">
      <span className="text-gray-500">{k}</span>
      <span className="text-end font-medium">{v}</span>
    </div>
  );
}
