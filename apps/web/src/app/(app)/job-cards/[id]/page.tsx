'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { api, openAuthedFile, printAuthedFile } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { useConfirm } from '@/lib/confirm';
import { PageHeader } from '@/components/page-header';
import { fmtDate, fmtOmr, withApi } from '@/lib/format';
import { IconPlus, IconCheck, IconCopy, IconEdit, IconTrash } from '@/components/icons';

export default function JobCardDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const qc = useQueryClient();
  const tc = useTranslations('common');
  const tDoc = useTranslations('doc');
  const { showError } = useToast();
  const confirm = useConfirm();
  const { data } = useQuery({
    queryKey: ['jobcard', params.id],
    queryFn: () => api<any>(`/job-cards/${params.id}`),
  });
  const { data: statuses } = useQuery({
    queryKey: ['job-statuses'],
    queryFn: () => api<any[]>('/job-cards/statuses').catch(() => []),
  });
  const [newTask, setNewTask] = useState('');

  if (!data) return <div className="card text-gray-500">{tc('loading')}</div>;

  async function setStatusId(statusId: string) {
    await api(`/job-cards/${params.id}/status`, { method: 'POST', json: { statusId } });
    qc.invalidateQueries({ queryKey: ['jobcard', params.id] });
  }
  async function toggleTask(taskId: string, done: boolean) {
    await api(`/job-cards/${params.id}/tasks/${taskId}`, { method: 'PUT', json: { done } });
    qc.invalidateQueries({ queryKey: ['jobcard', params.id] });
  }
  async function addTask() {
    if (!newTask.trim()) return;
    await api(`/job-cards/${params.id}/tasks`, {
      method: 'POST',
      json: { tasks: [{ name: newTask.trim() }] },
    });
    setNewTask('');
    qc.invalidateQueries({ queryKey: ['jobcard', params.id] });
  }
  async function convertToInvoice() {
    if (!(await confirm(tc('confirm')))) return;
    const inv = await api<{ id: string }>(`/invoices/from-job-card/${params.id}`, {
      method: 'POST',
      json: { type: 'TAX_INVOICE' },
    });
    router.push(`/invoices/${inv.id}`);
  }
  function printSticker(size: 'default' | 'small') {
    openAuthedFile(`/stickers/job-card/${params.id}/pdf?size=${size}`).catch(() => showError(tc('error')));
  }
  async function close() {
    if (!(await confirm(tc('confirm')))) return;
    await api(`/job-cards/${params.id}/close`, { method: 'POST' });
    qc.invalidateQueries({ queryKey: ['jobcard', params.id] });
  }
  async function duplicate() {
    const copy = await api<{ id: string }>(`/job-cards/${params.id}/duplicate`, { method: 'POST' });
    router.push(`/job-cards/${copy.id}`);
  }
  async function remove() {
    if (!(await confirm(tc('confirmDelete')))) return;
    try {
      await api(`/job-cards/${params.id}`, { method: 'DELETE' });
      router.replace('/job-cards');
    } catch (e: any) {
      showError(e.message);
    }
  }

  const closed = !!data.closedAt;
  const hasInvoices = (data.invoices?.length ?? 0) > 0;
  const canDelete = !closed && !hasInvoices;
  const insurer = data.insuranceClaim?.insuranceCompany;
  const ownerName = data.insuranceClaim?.vehicleOwnerName ?? data.vehicle?.ownerName;

  return (
    <div className="space-y-3">
      <PageHeader
        title={`${data.number}`}
        subtitle={`${data.vehicle.plateNumber} · ${data.vehicle.make} ${data.vehicle.model}`}
        actions={
          <>
            <Link href={`/job-cards/${params.id}/edit`} className="btn-secondary btn-sm">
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
                  ? closed
                    ? 'Closed job cards cannot be deleted'
                    : 'Job card has invoices; delete those first'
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
              className="btn-secondary btn-sm"
              onClick={() => printAuthedFile(`/job-cards/${params.id}/pdf`).catch(() => showError(tc('error')))}
            >
              {tDoc('print')}
            </button>
            <button
              className="btn-secondary btn-sm"
              onClick={() => openAuthedFile(`/job-cards/${params.id}/pdf`).catch(() => showError(tc('error')))}
            >
              {tDoc('downloadPdf')}
            </button>
            <button className="btn-secondary btn-sm" onClick={() => printSticker('default')}>
              {tDoc('printSticker')}
            </button>
            <button className="btn-secondary btn-sm" onClick={() => printSticker('small')}>
              {tDoc('smallLabel')}
            </button>
            {!closed && (
              <button className="btn-primary btn-sm" onClick={convertToInvoice}>
                {tDoc('createInvoice')}
              </button>
            )}
          </>
        }
      />

      <div className="grid gap-3 md:grid-cols-3">
        <div className="card md:col-span-2">
          <h2 className="mb-2 font-semibold">{tDoc('customer')} / {tDoc('vehicle')}</h2>
          <dl className="grid grid-cols-2 gap-y-1 text-sm">
            <dt className="text-gray-500">{tDoc('customer')}</dt>
            <dd>
              <Link href={`/customers/${data.customer.id}`} className="text-brand-700">
                {data.customer.name}
              </Link>
            </dd>
            {insurer && (
              <>
                <dt className="text-gray-500">{tDoc('insuranceCompany')}</dt>
                <dd className="text-violet-700">{insurer.name}</dd>
                {ownerName && (
                  <>
                    <dt className="text-gray-500">{tDoc('vehicleOwner')}</dt>
                    <dd>{ownerName}</dd>
                  </>
                )}
                {data.insuranceClaim?.claimNumber && (
                  <>
                    <dt className="text-gray-500">{tDoc('claimNumber')}</dt>
                    <dd>{data.insuranceClaim.claimNumber}</dd>
                  </>
                )}
              </>
            )}
            <dt className="text-gray-500">{tDoc('vehicle')}</dt>
            <dd>
              <Link href={`/vehicles/${data.vehicle.id}`} className="text-brand-700">
                {data.vehicle.plateNumber} · {data.vehicle.make} {data.vehicle.model}
              </Link>
            </dd>
            <dt className="text-gray-500">Received</dt>
            <dd>{fmtDate(data.date)}</dd>
            <dt className="text-gray-500">Expected</dt>
            <dd>{fmtDate(data.expectedDelivery)}</dd>
            <dt className="text-gray-500">Priority</dt>
            <dd>{data.priority?.name ?? '—'}</dd>
            {closed && (
              <>
                <dt className="text-gray-500">Closed</dt>
                <dd>{fmtDate(data.closedAt)}</dd>
              </>
            )}
          </dl>
        </div>
        <div className="card">
          <h2 className="mb-2 font-semibold">{tDoc('status')}</h2>
          {data.status ? (
            <span
              className="badge mb-3"
              style={{
                background: (data.status.color ?? '#e5e7eb') + '33',
                color: data.status.color ?? '#374151',
              }}
            >
              {data.status.name}
            </span>
          ) : (
            <p className="text-sm text-gray-500">Not set</p>
          )}
          <div className="mt-2 flex flex-wrap gap-1">
            {(statuses ?? []).map((s: any) => (
              <button
                key={s.id}
                onClick={() => setStatusId(s.id)}
                disabled={s.id === data.statusId}
                className={
                  'rounded-full border px-2.5 py-1 text-xs ' +
                  (s.id === data.statusId
                    ? 'border-brand-600 bg-brand-50 text-brand-700'
                    : 'border-gray-200 bg-white text-gray-700 active:bg-gray-50')
                }
                style={s.color ? { borderColor: s.color, color: s.id === data.statusId ? s.color : undefined } : undefined}
              >
                {s.name}
              </button>
            ))}
          </div>
          {!closed && (
            <button className="btn-secondary btn-sm mt-3 w-full" onClick={close}>
              <IconCheck width={16} height={16} className="me-1" />
              Close job
            </button>
          )}
        </div>
      </div>

      <div className="card">
        <h2 className="mb-2 font-semibold">{tDoc('tasks')}</h2>
        {data.tasks?.length ? (
          <ul className="space-y-1">
            {data.tasks.map((t: any) => (
              <li key={t.id} className="flex items-center gap-3 rounded-lg p-2 active:bg-gray-50">
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-brand-600"
                  checked={t.done}
                  onChange={(e) => toggleTask(t.id, e.target.checked)}
                />
                <span className={t.done ? 'flex-1 text-gray-500 line-through' : 'flex-1 text-gray-900'}>
                  {t.name}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-gray-500">No tasks</p>
        )}
        <div className="mt-3 flex gap-2">
          <input
            className="input flex-1"
            placeholder="Add task…"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') addTask();
            }}
          />
          <button className="btn-primary btn-sm" onClick={addTask} disabled={!newTask.trim()}>
            <IconPlus width={16} height={16} />
          </button>
        </div>
      </div>

      <div className="card">
        <h2 className="mb-2 font-semibold">{tDoc('items')}</h2>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>{tDoc('type')}</th>
                <th>{tDoc('name')}</th>
                <th>{tDoc('qty')}</th>
                <th>{tDoc('rate')}</th>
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
                  <td className="text-end font-mono">{fmtOmr(i.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {data.photos?.length > 0 && (
        <div className="card">
          <h2 className="mb-2 font-semibold">Photos</h2>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {data.photos.map((p: any) => (
              <a
                key={p.id}
                href={withApi(p.fileUrl)}
                target="_blank"
                rel="noreferrer"
              >
                <img
                  src={withApi(p.previewUrl ?? p.fileUrl)}
                  alt={p.category}
                  loading="lazy"
                  className="h-24 w-full rounded-lg border object-cover"
                />
                <div className="text-[10px] text-gray-500">{p.category}</div>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
