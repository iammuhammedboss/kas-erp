'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api, openAuthedFile } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { fmtOmr, fmtDate } from '@/lib/format';

interface StatementEntry {
  date: string;
  voucherNumber?: string | null;
  reference?: string | null;
  narration?: string | null;
  debit: number | string;
  credit: number | string;
  balance: number | string;
}

interface StatementResponse {
  customer?: { id: string; name: string; vatin?: string | null; code?: string | null };
  openingBalance: number | string;
  closingBalance: number | string;
  entries: StatementEntry[];
  from?: string;
  to?: string;
}

function fiscalYearStartIso() {
  const now = new Date();
  return `${now.getFullYear()}-01-01`;
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function CustomerStatementPage({ params }: { params: { id: string } }) {
  const tc = useTranslations('common');
  const ts = useTranslations('statement');
  const [from, setFrom] = useState<string>(fiscalYearStartIso());
  const [to, setTo] = useState<string>(todayIso());
  const [toast, setToast] = useState<string | null>(null);

  const query = useMemo(
    () => `?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
    [from, to],
  );

  const { data, isLoading, error } = useQuery({
    queryKey: ['customer-statement', params.id, from, to],
    queryFn: () => api<StatementResponse>(`/customers/${params.id}/statement${query}`),
  });

  function doPrint() {
    if (typeof window !== 'undefined') window.print();
  }

  async function doDownload() {
    try {
      await openAuthedFile(`/customers/${params.id}/statement.pdf${query}`);
    } catch (e: any) {
      setToast(`${ts('downloadFailed')}: ${e?.message ?? 'unknown error'}`);
      setTimeout(() => setToast(null), 5000);
    }
  }

  function doEmail() {
    // Backend email endpoint is not yet wired up — surface a placeholder for now.
    setToast(ts('emailSoon'));
    setTimeout(() => setToast(null), 4000);
  }

  return (
    <div className="space-y-3">
      <style jsx global>{`
        @media print {
          .no-print, header, nav, aside, .app-shell-nav { display: none !important; }
          .card { border: 0 !important; box-shadow: none !important; }
          body { background: white; }
        }
      `}</style>

      <div className="no-print">
        <PageHeader
          title={ts('title')}
          subtitle={data?.customer?.name}
          actions={
            <>
              <button onClick={doPrint} className="btn-secondary btn-sm">{ts('print')}</button>
              <button onClick={doDownload} className="btn-secondary btn-sm">{ts('downloadPdf')}</button>
              <button onClick={doEmail} className="btn-secondary btn-sm">{ts('email')}</button>
            </>
          }
        />
      </div>

      <div className="no-print card grid grid-cols-1 gap-3 md:grid-cols-3">
        <div>
          <label className="label">{ts('from')}</label>
          <input
            type="date"
            className="input"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <div>
          <label className="label">{ts('to')}</label>
          <input
            type="date"
            className="input"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
        <div className="flex items-end text-xs text-gray-500">
          {ts('defaultRange')}
        </div>
      </div>

      {toast && (
        <div className="no-print rounded-lg border border-sky-200 bg-sky-50 p-2 text-sm text-sky-800">
          {toast}
        </div>
      )}

      <div className="card">
        {/* Printable header: hidden on screen, visible when printing */}
        <div className="hidden print:block mb-4">
          <h1 className="text-xl font-bold">{ts('printTitle')}</h1>
          {data?.customer && (
            <div className="text-sm">
              <div><strong>{data.customer.name}</strong></div>
              {data.customer.vatin && <div>{ts('vatin')}: {data.customer.vatin}</div>}
              {data.customer.code && <div>{ts('code')}: {data.customer.code}</div>}
            </div>
          )}
          <div className="text-sm mt-1">
            {ts('period')}: {fmtDate(from)} → {fmtDate(to)}
          </div>
        </div>

        {/* On-screen meta row */}
        <div className="no-print mb-2 flex flex-wrap items-center justify-between gap-2 text-sm text-gray-600">
          <div>
            {data?.customer?.vatin && <>{ts('vatin')}: <span className="font-mono">{data.customer.vatin}</span> · </>}
            {ts('period')}: {fmtDate(from)} → {fmtDate(to)}
          </div>
          {data && (
            <div>
              {ts('closingBalance')}:{' '}
              <span className={Number(data.closingBalance) > 0 ? 'text-rose-700 font-semibold' : 'text-emerald-700 font-semibold'}>
                {fmtOmr(data.closingBalance)}
              </span>
            </div>
          )}
        </div>

        {isLoading ? (
          <p className="text-sm text-gray-500">{tc('loading')}</p>
        ) : error ? (
          <p className="text-sm text-rose-700">{ts('loadFailed')}</p>
        ) : !data ? (
          <p className="text-sm text-gray-500">{tc('empty')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>{ts('date')}</th>
                  <th>{ts('voucher')}</th>
                  <th>{ts('ref')}</th>
                  <th>{ts('narration')}</th>
                  <th className="text-end">{ts('debit')}</th>
                  <th className="text-end">{ts('credit')}</th>
                  <th className="text-end">{ts('balance')}</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b">
                  <td colSpan={6} className="text-end font-semibold">{ts('openingBalance')}</td>
                  <td className="text-end font-mono font-semibold">{fmtOmr(data.openingBalance)}</td>
                </tr>
                {data.entries.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center text-gray-500">{ts('noTransactions')}</td>
                  </tr>
                ) : (
                  data.entries.map((e, i) => (
                    <tr key={i}>
                      <td>{fmtDate(e.date)}</td>
                      <td className="font-mono">{e.voucherNumber ?? '—'}</td>
                      <td>{e.reference ?? '—'}</td>
                      <td>{e.narration ?? '—'}</td>
                      <td className="text-end font-mono">
                        {Number(e.debit) ? fmtOmr(e.debit) : '—'}
                      </td>
                      <td className="text-end font-mono">
                        {Number(e.credit) ? fmtOmr(e.credit) : '—'}
                      </td>
                      <td className="text-end font-mono">{fmtOmr(e.balance)}</td>
                    </tr>
                  ))
                )}
                <tr className="border-t-2">
                  <td colSpan={6} className="text-end font-bold">{ts('closingBalance')}</td>
                  <td className="text-end font-mono font-bold">{fmtOmr(data.closingBalance)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
