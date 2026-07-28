'use client';

/** Reception checklist keys — must match the labels rendered in the Job Card PDF
 *  (apps/api/src/modules/job-cards/job-card.pdf.ts). */
export const CHECKLIST_ITEMS: ReadonlyArray<readonly [string, string]> = [
  ['jack', 'Jack'],
  ['toolBox', 'Tool Box'],
  ['spareWheel', 'Sp. Wheel'],
  ['wipers', 'Wipers'],
  ['lighter', 'Cig. Lighter'],
  ['radio', 'Radio/Cass'],
  ['wheelCaps', 'Wheel Caps'],
  ['matting', 'Matting'],
  ['antenna', 'Antenna'],
];

export type Checklist = Record<string, boolean>;

export function ReceptionChecklist({
  value,
  onChange,
  jobType,
  onJobTypeChange,
}: {
  value: Checklist;
  onChange: (next: Checklist) => void;
  jobType: string;
  onJobTypeChange: (v: string) => void;
}) {
  const toggle = (k: string) => onChange({ ...value, [k]: !value[k] });
  return (
    <div className="card">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-gray-700">Reception checklist</h2>
        <div className="flex items-center gap-2">
          <label className="label mb-0">Job Type</label>
          <input
            className="input w-44"
            placeholder="WORKSHOP / DHOFAR INS"
            value={jobType}
            onChange={(e) => onJobTypeChange(e.target.value)}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {CHECKLIST_ITEMS.map(([k, label]) => (
          <label
            key={k}
            className="flex items-center gap-2 rounded-lg border border-gray-200 p-2 text-sm"
          >
            <input type="checkbox" checked={!!value[k]} onChange={() => toggle(k)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
      <p className="mt-1 text-xs text-gray-500">
        Checked = present (Y) on the printed Job Card. Job Type overrides the auto label
        (defaults to the insurer alias, or WORKSHOP).
      </p>
    </div>
  );
}
