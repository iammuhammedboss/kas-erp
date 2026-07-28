'use client';

import { fmtOmr } from '@/lib/format';
import { IconPlus } from '@/components/icons';

const TYPES = ['LABOUR', 'SPARE_PART', 'PAINT_MATERIAL', 'CONSUMABLE', 'SERVICE'] as const;

export interface Line {
  type: typeof TYPES[number];
  name: string;
  description?: string;
  unit?: string;
  quantity: number;
  rate: number;
  discount?: number;
  vatPercent?: number;
}

export function lineAmount(l: Line) {
  return Math.round((l.quantity * l.rate - (l.discount ?? 0)) * 1000) / 1000;
}

export function totals(lines: Line[], docDiscount = 0, roundOff = 0) {
  const sub = lines.reduce((a, l) => a + lineAmount(l), 0) - docDiscount;
  const vat = lines.reduce((a, l) => a + lineAmount(l) * ((l.vatPercent ?? 0) / 100), 0);
  return { sub, vat, grand: sub + vat + roundOff };
}

export function LineItemsEditor({
  value,
  onChange,
  defaultVat,
}: {
  value: Line[];
  onChange: (lines: Line[]) => void;
  defaultVat: number;
}) {
  const update = (i: number, patch: Partial<Line>) => {
    const next = value.slice();
    next[i] = { ...next[i], ...patch } as Line;
    onChange(next);
  };
  const add = () =>
    onChange([
      ...value,
      { type: 'LABOUR', name: '', quantity: 1, rate: 0, vatPercent: defaultVat },
    ]);
  const remove = (i: number) => onChange(value.filter((_, idx) => idx !== i));

  return (
    <div className="space-y-3">
      {/* Mobile: stacked cards */}
      <div className="space-y-2 sm:hidden">
        {value.map((l, i) => (
          <div key={i} className="rounded-2xl border border-gray-200 bg-white p-3 shadow-sm">
            <div className="mb-2 flex items-center gap-2">
              <select
                className="input flex-1"
                value={l.type}
                onChange={(e) => update(i, { type: e.target.value as any })}
              >
                {TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <button
                type="button"
                aria-label="Remove line"
                className="rounded-full px-3 py-2 text-rose-600 active:bg-rose-50"
                onClick={() => remove(i)}
              >
                ×
              </button>
            </div>
            <input
              className="input mb-2"
              placeholder="Description"
              value={l.name}
              onChange={(e) => update(i, { name: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-2">
              <label>
                <span className="label">Qty</span>
                <input
                  className="input"
                  type="number"
                  step="any"
                  inputMode="decimal"
                  value={l.quantity}
                  onChange={(e) => update(i, { quantity: +e.target.value })}
                />
              </label>
              <label>
                <span className="label">Rate</span>
                <input
                  className="input"
                  type="number"
                  step="any"
                  inputMode="decimal"
                  value={l.rate}
                  onChange={(e) => update(i, { rate: +e.target.value })}
                />
              </label>
              <label>
                <span className="label">Disc</span>
                <input
                  className="input"
                  type="number"
                  step="any"
                  inputMode="decimal"
                  value={l.discount ?? 0}
                  onChange={(e) => update(i, { discount: +e.target.value })}
                />
              </label>
              <label>
                <span className="label">VAT %</span>
                <input
                  className="input"
                  type="number"
                  step="any"
                  inputMode="decimal"
                  value={l.vatPercent ?? defaultVat}
                  onChange={(e) => update(i, { vatPercent: +e.target.value })}
                />
              </label>
            </div>
            <div className="mt-2 flex items-center justify-between text-sm">
              <span className="text-gray-500">Amount</span>
              <span className="font-mono font-semibold">{fmtOmr(lineAmount(l))}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop: table */}
      <div className="card hidden sm:block">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Name</th>
                <th>Qty</th>
                <th>Rate</th>
                <th>Disc</th>
                <th>VAT %</th>
                <th className="text-end">Amount</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {value.map((l, i) => (
                <tr key={i}>
                  <td>
                    <select
                      className="input w-32"
                      value={l.type}
                      onChange={(e) => update(i, { type: e.target.value as any })}
                    >
                      {TYPES.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      className="input min-w-48"
                      value={l.name}
                      onChange={(e) => update(i, { name: e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      className="input w-20"
                      type="number"
                      step="any"
                      value={l.quantity}
                      onChange={(e) => update(i, { quantity: +e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      className="input w-24"
                      type="number"
                      step="any"
                      value={l.rate}
                      onChange={(e) => update(i, { rate: +e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      className="input w-20"
                      type="number"
                      step="any"
                      value={l.discount ?? 0}
                      onChange={(e) => update(i, { discount: +e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      className="input w-20"
                      type="number"
                      step="any"
                      value={l.vatPercent ?? defaultVat}
                      onChange={(e) => update(i, { vatPercent: +e.target.value })}
                    />
                  </td>
                  <td className="text-end font-mono">{fmtOmr(lineAmount(l))}</td>
                  <td>
                    <button
                      type="button"
                      className="text-rose-600"
                      onClick={() => remove(i)}
                      aria-label="Remove line"
                    >
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <button type="button" className="btn-secondary w-full sm:w-auto" onClick={add}>
        <IconPlus width={16} height={16} className="me-1" /> Add line
      </button>
    </div>
  );
}
