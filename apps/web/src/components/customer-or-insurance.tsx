'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';

export type InsuranceForm = {
  insuranceCompanyId: string;
  vehicleOwnerName: string;
  vehiclePlate: string;
  claimNumber: string;
  policyNumber: string;
  surveyorName: string;
  lpoNumber: string;
  approvalNumber: string;
  accidentDate: string;
  notes: string;
};

export const emptyInsurance = (): InsuranceForm => ({
  insuranceCompanyId: '',
  vehicleOwnerName: '',
  vehiclePlate: '',
  claimNumber: '',
  policyNumber: '',
  surveyorName: '',
  lpoNumber: '',
  approvalNumber: '',
  accidentDate: '',
  notes: '',
});

interface CustomerOption {
  id: string;
  code: string;
  name: string;
  type: string;
}

interface InsuredOption {
  id: string;
  code: string;
  name: string;
  mobile?: string | null;
}

interface Props {
  /** Selected non-insurance customerId. Empty when in insurance mode. */
  customerId: string;
  /** Setter for the regular-customer mode selection. */
  onCustomerChange: (id: string) => void;
  mode: 'CUSTOMER' | 'INSURANCE';
  onModeChange: (mode: 'CUSTOMER' | 'INSURANCE') => void;
  insurance: InsuranceForm;
  onInsuranceChange: (next: InsuranceForm) => void;
  /** Hide the toggle (used on edit pages where the choice is already made). */
  lockMode?: boolean;
  required?: boolean;
}

/**
 * Reusable toggle that lets the user pick a regular customer OR an insurance
 * company (with vehicle owner name and optional claim metadata) for a doc.
 */
export function CustomerOrInsurance(props: Props) {
  const tDoc = useTranslations('doc');
  const tCust = useTranslations('customer');
  const tIns = useTranslations('insurance');

  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [companies, setCompanies] = useState<CustomerOption[]>([]);
  const [insured, setInsured] = useState<InsuredOption[]>([]);
  const [showMore, setShowMore] = useState(false);

  useEffect(() => {
    api<{ items: CustomerOption[] }>('/customers?pageSize=200').then((r) => setCustomers(r.items));
    api<CustomerOption[]>('/insurance/companies').then((r) => setCompanies(r));
  }, []);

  const selectedInsurerId = props.insurance.insuranceCompanyId;
  useEffect(() => {
    if (!selectedInsurerId) {
      setInsured([]);
      return;
    }
    api<InsuredOption[]>(`/insurance/companies/${selectedInsurerId}/insured`)
      .then(setInsured)
      .catch(() => setInsured([]));
  }, [selectedInsurerId]);

  const regularCustomers = useMemo(
    // Insurance companies are picked via the INSURANCE mode toggle; INSURED
    // customers are picked under their insurer, so neither belongs in the
    // plain "customer" dropdown.
    () => customers.filter((c) => c.type !== 'INSURANCE' && c.type !== 'INSURED'),
    [customers],
  );

  const setIns = (patch: Partial<InsuranceForm>) =>
    props.onInsuranceChange({ ...props.insurance, ...patch });

  const isInsurance = props.mode === 'INSURANCE';

  return (
    <div className="space-y-3">
      {!props.lockMode && (
        <div className="inline-flex rounded-full border border-gray-200 bg-gray-50 p-0.5 text-sm">
          <button
            type="button"
            onClick={() => props.onModeChange('CUSTOMER')}
            className={
              'rounded-full px-3 py-1.5 ' +
              (!isInsurance
                ? 'bg-white font-semibold text-brand-700 shadow-sm'
                : 'text-gray-600')
            }
          >
            {tCust('tileCustomer')}
          </button>
          <button
            type="button"
            onClick={() => props.onModeChange('INSURANCE')}
            className={
              'rounded-full px-3 py-1.5 ' +
              (isInsurance
                ? 'bg-white font-semibold text-violet-700 shadow-sm'
                : 'text-gray-600')
            }
          >
            {tCust('tileInsurance')}
          </button>
        </div>
      )}

      {!isInsurance ? (
        <div>
          <label className="label">
            {tDoc('customer')} {props.required ? '*' : ''}
          </label>
          <select
            required={props.required}
            className="input"
            value={props.customerId}
            onChange={(e) => props.onCustomerChange(e.target.value)}
          >
            <option value="">—</option>
            {regularCustomers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <label className="label">
              {tIns('companies')} {props.required ? '*' : ''}
            </label>
            <select
              required={props.required}
              className="input"
              value={props.insurance.insuranceCompanyId}
              onChange={(e) => setIns({ insuranceCompanyId: e.target.value })}
            >
              <option value="">—</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">{tCust('insuredOwner')}</label>
            {insured.length > 0 ? (
              <select
                className="input"
                value={insured.find((i) => i.name === props.insurance.vehicleOwnerName)?.id ?? ''}
                onChange={(e) => {
                  const picked = insured.find((i) => i.id === e.target.value);
                  setIns({ vehicleOwnerName: picked?.name ?? '' });
                }}
              >
                <option value="">— {tCust('pickInsurer')}</option>
                {insured.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.code} — {i.name}
                    {i.mobile ? ` (${i.mobile})` : ''}
                  </option>
                ))}
              </select>
            ) : (
              <input
                className="input"
                value={props.insurance.vehicleOwnerName}
                onChange={(e) => setIns({ vehicleOwnerName: e.target.value })}
                placeholder="Vehicle owner name"
              />
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowMore((s) => !s)}
            className="md:col-span-2 self-start text-xs text-violet-700 underline"
          >
            {showMore ? '▾ Hide claim details' : '▸ Add claim details (optional)'}
          </button>
          {showMore && (
            <>
              <div>
                <label className="label">Claim #</label>
                <input
                  className="input"
                  value={props.insurance.claimNumber}
                  onChange={(e) => setIns({ claimNumber: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Policy #</label>
                <input
                  className="input"
                  value={props.insurance.policyNumber}
                  onChange={(e) => setIns({ policyNumber: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Surveyor</label>
                <input
                  className="input"
                  value={props.insurance.surveyorName}
                  onChange={(e) => setIns({ surveyorName: e.target.value })}
                />
              </div>
              <div>
                <label className="label">LPO #</label>
                <input
                  className="input"
                  value={props.insurance.lpoNumber}
                  onChange={(e) => setIns({ lpoNumber: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Approval #</label>
                <input
                  className="input"
                  value={props.insurance.approvalNumber}
                  onChange={(e) => setIns({ approvalNumber: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Accident date</label>
                <input
                  type="date"
                  className="input"
                  value={props.insurance.accidentDate}
                  onChange={(e) => setIns({ accidentDate: e.target.value })}
                />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** Build the API payload from the form state. Returns undefined when not in insurance mode. */
export function insurancePayload(
  mode: 'CUSTOMER' | 'INSURANCE',
  ins: InsuranceForm,
): Record<string, string> | undefined {
  if (mode !== 'INSURANCE') return undefined;
  if (!ins.insuranceCompanyId) return undefined;
  const out: Record<string, string> = { insuranceCompanyId: ins.insuranceCompanyId };
  const keys: (keyof InsuranceForm)[] = [
    'vehicleOwnerName',
    'vehiclePlate',
    'claimNumber',
    'policyNumber',
    'surveyorName',
    'lpoNumber',
    'approvalNumber',
    'accidentDate',
    'notes',
  ];
  for (const k of keys) {
    const v = (ins[k] ?? '').trim();
    if (v) out[k] = v;
  }
  return out;
}
