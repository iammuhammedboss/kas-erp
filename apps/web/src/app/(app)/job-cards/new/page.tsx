'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { Line, LineItemsEditor } from '@/components/line-items-editor';
import {
  CustomerOrInsurance,
  emptyInsurance,
  insurancePayload,
  type InsuranceForm,
} from '@/components/customer-or-insurance';
import { ReceptionChecklist, type Checklist } from '@/components/reception-checklist';
import { useConfirmLeave, useDirtyOnChange } from '@/lib/unsaved-changes';

export default function NewJobCardPage() {
  const router = useRouter();
  const search = useSearchParams();
  const tc = useTranslations('common');
  const tDoc = useTranslations('doc');
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [statuses, setStatuses] = useState<any[]>([]);
  const [priorities, setPriorities] = useState<any[]>([]);
  const [vat, setVat] = useState(5);
  const [mode, setMode] = useState<'CUSTOMER' | 'INSURANCE'>('CUSTOMER');
  const [customerId, setCustomerId] = useState(search.get('customerId') ?? '');
  const [insurance, setInsurance] = useState<InsuranceForm>(emptyInsurance());
  const [vehicleId, setVehicleId] = useState(search.get('vehicleId') ?? '');
  const [statusId, setStatusId] = useState('');
  const [priorityId, setPriorityId] = useState('');
  const [complaint, setComplaint] = useState('');
  const [serviceNotes, setServiceNotes] = useState('');
  const [received, setReceived] = useState('');
  const [expected, setExpected] = useState('');
  const [tasks, setTasks] = useState<{ name: string }[]>([]);
  const [checklist, setChecklist] = useState<Checklist>({});
  const [jobType, setJobType] = useState('');
  const [items, setItems] = useState<Line[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const confirmLeave = useConfirmLeave();
  const { reset: resetDirty } = useDirtyOnChange([
    mode,
    customerId,
    insurance,
    vehicleId,
    statusId,
    priorityId,
    complaint,
    serviceNotes,
    received,
    expected,
    tasks,
    checklist,
    jobType,
    items,
  ]);

  useEffect(() => {
    api<any>('/vehicles?pageSize=200').then((r) => setVehicles(r.items));
    api<any[]>('/job-cards/statuses').then(setStatuses).catch(() => {});
    api<any[]>('/job-cards/priorities').then(setPriorities).catch(() => {});
    api<number>('/settings/vatPercent').then((v) => setVat(Number(v ?? 5))).catch(() => {});
  }, []);

  useEffect(() => {
    if (mode !== 'CUSTOMER' || !vehicleId) return;
    const v = vehicles.find((x) => x.id === vehicleId);
    if (v?.customerId) setCustomerId(v.customerId);
  }, [vehicleId, vehicles, mode]);

  const effectiveCustomerId =
    mode === 'INSURANCE' ? insurance.insuranceCompanyId : customerId;
  const canSave =
    !!effectiveCustomerId &&
    !!vehicleId &&
    (mode !== 'INSURANCE' || !!insurance.insuranceCompanyId);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await api<{ id: string }>('/job-cards', {
        method: 'POST',
        json: {
          customerId: effectiveCustomerId,
          vehicleId,
          insurance: insurancePayload(mode, insurance),
          customerComplaint: complaint || undefined,
          serviceAdvisorNotes: serviceNotes || undefined,
          receptionChecklist: checklist,
          jobType: jobType || undefined,
          receivedDate: received || undefined,
          expectedDelivery: expected || undefined,
          statusId: statusId || undefined,
          priorityId: priorityId || undefined,
          items: items.length ? items : undefined,
          tasks: tasks.filter((t) => t.name.trim()).length
            ? tasks.filter((t) => t.name.trim())
            : undefined,
        },
      });
      resetDirty();
      router.replace(`/job-cards/${res.id}`);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  function addTask() {
    setTasks((t) => [...t, { name: '' }]);
  }

  return (
    <form className="space-y-3" onSubmit={submit}>
      <PageHeader title={tDoc('newJobCard')} />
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
            <label className="label">{tDoc('vehicle')} *</label>
            <select
              required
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
            <label className="label">Received date</label>
            <input
              type="date"
              className="input"
              value={received}
              onChange={(e) => setReceived(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Expected delivery</label>
            <input
              type="date"
              className="input"
              value={expected}
              onChange={(e) => setExpected(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input" value={statusId} onChange={(e) => setStatusId(e.target.value)}>
              <option value="">—</option>
              {statuses.map((s: any) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Priority</label>
            <select className="input" value={priorityId} onChange={(e) => setPriorityId(e.target.value)}>
              <option value="">—</option>
              {priorities.map((p: any) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="label">Customer complaint</label>
            <textarea
              className="input"
              rows={2}
              value={complaint}
              onChange={(e) => setComplaint(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <label className="label">Service advisor notes</label>
            <textarea
              className="input"
              rows={2}
              value={serviceNotes}
              onChange={(e) => setServiceNotes(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-700">{tDoc('tasks')}</h2>
          <button type="button" className="btn-secondary btn-sm" onClick={addTask}>
            + Add task
          </button>
        </div>
        {tasks.length === 0 && <p className="text-sm text-gray-500">No tasks</p>}
        <ul className="space-y-2">
          {tasks.map((t, i) => (
            <li key={i} className="flex items-center gap-2">
              <input
                className="input flex-1"
                placeholder="Task name"
                value={t.name}
                onChange={(e) => {
                  const next = tasks.slice();
                  next[i] = { name: e.target.value };
                  setTasks(next);
                }}
              />
              <button
                type="button"
                onClick={() => setTasks(tasks.filter((_, idx) => idx !== i))}
                className="text-rose-600"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      </div>

      <ReceptionChecklist
        value={checklist}
        onChange={setChecklist}
        jobType={jobType}
        onJobTypeChange={setJobType}
      />

      <h2 className="px-1 text-sm font-semibold text-gray-700">{tDoc('items')}</h2>
      <LineItemsEditor value={items} onChange={setItems} defaultVat={vat} />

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
