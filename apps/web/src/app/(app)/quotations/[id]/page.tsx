'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { api, openAuthedFile, printAuthedFile } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { useConfirm } from '@/lib/confirm';
import { PageHeader } from '@/components/page-header';
import { fmtOmr, fmtDate } from '@/lib/format';
import { IconCopy, IconEdit, IconTrash } from '@/components/icons';

const STATUSES = ['DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'REVISED'] as const;

const STATUS_TONE: Record<string, string> = {
  DRAFT: 'bg-gray-100 text-gray-700',
  PENDING: 'bg-amber-100 text-amber-700',
  APPROVED: 'bg-emerald-100 text-emerald-700',
  REJECTED: 'bg-rose-100 text-rose-700',
  REVISED: 'bg-sky-100 text-sky-700',
};

export default function QuotationDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const qc = useQueryClient();
  const tDoc = useTranslations('doc');
  const tc = useTranslations('common');
  const { showError } = useToast();
  const confirm = useConfirm();
  const { data } = useQuery({
    queryKey: ['quotation', params.id],
    queryFn: () => api<any>(`/quotations/${params.id}`),
  });
  if (!data) return <div className="card text-gray-500">{tc('loading')}</div>;

  async function setStatus(status: typeof STATUSES[number]) {
    await api(`/quotations/${params.id}/status`, { method: 'POST', json: { status } });
    qc.invalidateQueries({ queryKey: ['quotation', params.id] });
  }
  async function convertToJob() {
    if (!(await confirm(tc('confirm')))) return;
    const job = await api<{ id: string }>(`/job-cards/from-quotation/${params.id}`, {
      method: 'POST',
    });
    router.push(`/job-cards/${job.id}`);
  }
  async function duplicate() {
    const copy = await api<{ id: string }>(`/quotations/${params.id}/duplicate`, { method: 'POST' });
    router.push(`/quotations/${copy.id}`);
  }
  async function remove() {
    if (!(await confirm(tc('confirmDelete')))) return;
    try {
      await api(`/quotations/${params.id}`, { method: 'DELETE' });
      router.replace('/quotations');
    } catch (e: any) {
      showError(e.message);
    }
  }

  const insurer = data.insuranceClaim?.insuranceCompany;
  const ownerName = data.insuranceClaim?.vehicleOwnerName ?? data.vehicle?.ownerName;
  const canDelete = !data.convertedJobCardId;

  return (
    <div className="space-y-3">
      <PageHeader
        title={data.number}
        subtitle={insurer ? `${insurer.name} · ${ownerName ?? ''}` : data.customer?.name}
        actions={
          <>
            <Link href={`/quotations/${params.id}/edit`} className="btn-secondary btn-sm">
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
                !canDelete ? 'Quotation already converted to a job card' : undefined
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
              onClick={() => printAuthedFile(`/quotations/${params.id}/pdf`).catch(() => showError(tc('error')))}
              className="btn-secondary btn-sm"
            >
              {tDoc('print')}
            </button>
            <button
              onClick={() => openAuthedFile(`/quotations/${params.id}/pdf`).catch(() => showError(tc('error')))}
              className="btn-secondary btn-sm"
            >
              {tDoc('downloadPdf')}
            </button>
            <span className={`badge ${STATUS_TONE[data.status]}`}>{data.status}</span>
          </>
        }
      />

      <div className="card">
        <div className="mb-2 text-sm font-semibold text-gray-700">{tDoc('status')}</div>
        <div className="flex flex-wrap gap-1">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              disabled={data.status === s}
              className={
                'rounded-full border px-3 py-1.5 text-xs ' +
                (data.status === s
                  ? 'border-brand-600 bg-brand-50 text-brand-700'
                  : 'border-gray-200 bg-white text-gray-700 active:bg-gray-50')
              }
            >
              {s}
            </button>
          ))}
        </div>
        {data.status === 'APPROVED' && !data.convertedJobCardId && (
          <button className="btn-primary mt-3 w-full sm:w-auto" onClick={convertToJob}>
            {tDoc('createJobCard')}
          </button>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="card">
          <Row k={tDoc('customer')} v={data.customer?.name} />
          {insurer && (
            <>
              <Row k={tDoc('insuranceCompany')} v={insurer.name} />
              {ownerName && <Row k={tDoc('vehicleOwner')} v={ownerName} />}
              {data.insuranceClaim?.claimNumber && (
                <Row k={tDoc('claimNumber')} v={data.insuranceClaim.claimNumber} />
              )}
              {data.insuranceClaim?.policyNumber && (
                <Row k={tDoc('policyNumber')} v={data.insuranceClaim.policyNumber} />
              )}
            </>
          )}
          <Row
            k={tDoc('vehicle')}
            v={
              data.vehicle
                ? `${data.vehicle.plateNumber} · ${data.vehicle.make} ${data.vehicle.model}`
                : '—'
            }
          />
          <Row k={tDoc('date')} v={fmtDate(data.date)} />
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
