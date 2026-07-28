'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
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

export default function EditJobCardPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const tc = useTranslations('common');
  const tDoc = useTranslations('doc');
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [statuses, setStatuses] = useState<any[]>([]);
  const [priorities, setPriorities] = useState<any[]>([]);
  const [vat, setVat] = useState(5);
  const [mode, setMode] = useState<'CUSTOMER' | 'INSURANCE'>('CUSTOMER');
  const [customerId, setCustomerId] = useState('');
  const [insurance, setInsurance] = useState<InsuranceForm>(emptyInsurance());
  const [vehicleId, setVehicleId] = useState('');
  const [statusId, setStatusId] = useState('');
  const [priorityId, setPriorityId] = useState('');
  const [complaint, setComplaint] = useState('');
  const [serviceNotes, setServiceNotes] = useState('');
  const [received, setReceived] = useState('');
  const [expected, setExpected] = useState('');
  const [checklist, setChecklist] = useState<Checklist>({});
  const [jobType, setJobType] = useState('');
  const [items, setItems] = useState<Line[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const confirmLeave = useConfirmLeave();

  const { data, isLoading } = useQuery({
    queryKey: ['jobcard', params.id],
    queryFn: () => api<any>(`/job-cards/${params.id}`),
  });

  useEffect(() => {
    api<any>('/vehicles?pageSize=200').then((r) => setVehicles(r.items));
    api<any[]>('/job-cards/statuses').then(setStatuses).catch(() => {});
    api<any[]>('/job-cards/priorities').then(setPriorities).catch(() => {});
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
    setStatusId(data.statusId ?? '');
    setPriorityId(data.priorityId ?? '');
    setComplaint(data.customerComplaint ?? '');
    setServiceNotes(data.serviceAdvisorNotes ?? '');
    setReceived(data.receivedDate ? String(data.receivedDate).slice(0, 10) : '');
    setExpected(data.expectedDelivery ? String(data.expectedDelivery).slice(0, 10) : '');
    setChecklist((data.receptionChecklist ?? {}) as Checklist);
    setJobType(data.jobType ?? '');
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
    setReady(true);
  }, [data]);

  // Track edits only once the form has been prefilled from the loaded job card.
  const { reset: resetDirty } = useDirtyOnChange(
    ready
      ? [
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
          checklist,
          jobType,
          items,
        ]
      : null,
  );

  if (isLoading || !data) {
    return <div className="card text-gray-500">{tc('loading')}</div>;
  }

  const effectiveCustomerId =
    mode === 'INSURANCE' ? insurance.insuranceCompanyId : customerId;
  const canSave = !!effectiveCustomerId && !!vehicleId;

  async function submit() {
    setSaving(true);
    setError(null);
    try {
      await api(`/job-cards/${params.id}`, {
        method: 'PUT',
        json: {
          customerId: effectiveCustomerId,
          vehicleId,
          insurance: insurancePayload(mode, insurance),
          customerComplaint: complaint,
          serviceAdvisorNotes: serviceNotes,
          receptionChecklist: checklist,
          jobType: jobType || null,
          receivedDate: received || null,
          expectedDelivery: expected || null,
          statusId: statusId || null,
          priorityId: priorityId || null,
          items: items.length ? items : undefined,
        },
      });
      resetDirty();
      router.replace(`/job-cards/${params.id}`);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <PageHeader title={tDoc('editJobCard')} subtitle={data.number} />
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
              {vehicles.map((v) => (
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
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Priority</label>
            <select className="input" value={priorityId} onChange={(e) => setPriorityId(e.target.value)}>
              <option value="">—</option>
              {priorities.map((p: any) => (
                <option key={p.id} value={p.id}>{p.name}</option>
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
        <button onClick={submit} disabled={saving || !canSave} className="btn-primary flex-1">
          {saving ? <span className="spinner" /> : tc('save')}
        </button>
        <button onClick={() => confirmLeave(() => history.back())} className="btn-secondary">
          {tc('cancel')}
        </button>
      </div>
    </div>
  );
}
