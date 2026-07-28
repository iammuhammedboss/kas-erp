'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { fmtOmr } from '@/lib/format';
import { IconPlus } from '@/components/icons';

export default function NewPurchasePage() {
  const router = useRouter();
  const tc = useTranslations('common');
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [supplierId, setSupplierId] = useState('');
  const [supplierInvoiceNo, setSinv] = useState('');
  const [discount, setDiscount] = useState(0);
  const [lines, setLines] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<any>('/customers?type=SUPPLIER&pageSize=200').then((r) => setSuppliers(r.items));
    api<any>('/inventory/items?pageSize=300').then((r) => setItems(r.items));
  }, []);

  function add() {
    setLines([...lines, { itemId: '', quantity: 1, rate: 0, vatPercent: 5, discount: 0 }]);
  }
  function update(i: number, patch: any) {
    const next = lines.slice();
    next[i] = { ...next[i], ...patch };
    setLines(next);
  }
  function remove(i: number) {
    setLines(lines.filter((_, idx) => idx !== i));
  }

  const totalAmt =
    lines.reduce(
      (a, l) => a + (Number(l.quantity) * Number(l.rate) - Number(l.discount ?? 0)),
      0,
    ) - discount;
  const totalVat = lines.reduce(
    (a, l) =>
      a +
      (Number(l.quantity) * Number(l.rate) - Number(l.discount ?? 0)) *
        (Number(l.vatPercent ?? 0) / 100),
    0,
  );

  async function save() {
    setError(null);
    setSaving(true);
    try {
      await api<{ id: string }>('/purchase-bills', {
        method: 'POST',
        json: { supplierId, supplierInvoiceNo, discount, items: lines },
      });
      router.replace('/purchase');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <PageHeader title="New purchase bill" />
      <div className="card grid grid-cols-1 gap-3 md:grid-cols-3">
        <div>
          <label className="label">Supplier *</label>
          <select
            className="input"
            value={supplierId}
            onChange={(e) => setSupplierId(e.target.value)}
          >
            <option value="">—</option>
            {suppliers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Supplier invoice #</label>
          <input
            className="input"
            value={supplierInvoiceNo}
            onChange={(e) => setSinv(e.target.value)}
          />
        </div>
        <div>
          <label className="label">Discount</label>
          <input
            type="number"
            step="any"
            inputMode="decimal"
            className="input"
            value={discount}
            onChange={(e) => setDiscount(+e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        <h2 className="mb-2 font-semibold">Lines</h2>
        <div className="space-y-2 sm:hidden">
          {lines.map((l, i) => (
            <div key={i} className="rounded-xl border border-gray-200 p-3">
              <select
                className="input mb-2"
                value={l.itemId}
                onChange={(e) => update(i, { itemId: e.target.value })}
              >
                <option value="">— select item —</option>
                {items.map((it) => (
                  <option key={it.id} value={it.id}>
                    {it.code} · {it.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2 text-sm">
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
                  <span className="label">VAT %</span>
                  <input
                    className="input"
                    type="number"
                    step="any"
                    inputMode="decimal"
                    value={l.vatPercent}
                    onChange={(e) => update(i, { vatPercent: +e.target.value })}
                  />
                </label>
                <label>
                  <span className="label">Disc</span>
                  <input
                    className="input"
                    type="number"
                    step="any"
                    inputMode="decimal"
                    value={l.discount}
                    onChange={(e) => update(i, { discount: +e.target.value })}
                  />
                </label>
              </div>
              <button
                type="button"
                className="btn-ghost btn-sm mt-2 text-rose-600"
                onClick={() => remove(i)}
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <div className="hidden overflow-x-auto sm:block">
          <table className="table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Rate</th>
                <th>VAT %</th>
                <th>Discount</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) => (
                <tr key={i}>
                  <td>
                    <select
                      className="input min-w-56"
                      value={l.itemId}
                      onChange={(e) => update(i, { itemId: e.target.value })}
                    >
                      <option value="">—</option>
                      {items.map((it) => (
                        <option key={it.id} value={it.id}>
                          {it.code} · {it.name}
                        </option>
                      ))}
                    </select>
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
                      value={l.vatPercent}
                      onChange={(e) => update(i, { vatPercent: +e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      className="input w-20"
                      type="number"
                      step="any"
                      value={l.discount}
                      onChange={(e) => update(i, { discount: +e.target.value })}
                    />
                  </td>
                  <td>
                    <button className="text-rose-600" onClick={() => remove(i)}>
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button type="button" className="btn-secondary mt-2 w-full sm:w-auto" onClick={add}>
          <IconPlus width={16} height={16} className="me-1" /> Add line
        </button>
      </div>

      <div className="card sm:ms-auto sm:max-w-xs">
        <Row k="Sub-total" v={fmtOmr(totalAmt)} />
        <Row k="VAT" v={fmtOmr(totalVat)} />
        <div className="mt-1 flex justify-between border-t pt-1 text-base font-bold">
          <span>Grand total</span>
          <span>{fmtOmr(totalAmt + totalVat)}</span>
        </div>
      </div>

      {error && <p className="rounded bg-rose-50 p-2 text-sm text-rose-700">{error}</p>}

      <div className="flex gap-2">
        <button
          className="btn-primary flex-1"
          onClick={save}
          disabled={saving || !supplierId || !lines.length}
        >
          {saving ? <span className="spinner" /> : tc('save')}
        </button>
        <button className="btn-secondary" onClick={() => history.back()}>
          {tc('cancel')}
        </button>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: any }) {
  return (
    <div className="flex justify-between py-1 text-sm">
      <span className="text-gray-500">{k}</span>
      <span>{v}</span>
    </div>
  );
}
