'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { IconCheck } from '@/components/icons';

export default function SettingsPage() {
  const tNav = useTranslations('nav');
  const tc = useTranslations('common');
  const ts = useTranslations('settings');
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['settings'],
    queryFn: () => api<Record<string, any>>('/settings'),
  });
  const [company, setCompany] = useState<any>({});
  const [vat, setVat] = useState(5);
  const [privacy, setPrivacy] = useState<any>({});
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [pwd, setPwd] = useState({ current: '', next: '', confirm: '' });
  const [pwdMsg, setPwdMsg] = useState<string | null>(null);

  useEffect(() => {
    if (data) {
      setCompany(data.company ?? {});
      setVat(Number(data.vatPercent ?? 5));
      setPrivacy(data.customerPrivacy ?? {});
    }
  }, [data]);

  const [logoBusy, setLogoBusy] = useState(false);
  const [logoErr, setLogoErr] = useState<string | null>(null);

  async function save(key: string, value: any) {
    await api(`/settings/${key}`, { method: 'PUT', json: { value } });
    setSavedKey(key);
    setTimeout(() => setSavedKey(null), 2000);
    qc.invalidateQueries({ queryKey: ['settings'] });
  }

  async function uploadLogo(file: File) {
    setLogoErr(null);
    setLogoBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const token = typeof window !== 'undefined' ? localStorage.getItem('garage_token') : null;
      const res = await fetch('/api/settings/company/logo', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: fd,
      });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.message ?? ts('uploadFailed'));
      const updated = await res.json();
      setCompany((c: any) => ({ ...c, logo: updated.logo }));
      qc.invalidateQueries({ queryKey: ['settings'] });
    } catch (e: any) {
      setLogoErr(Array.isArray(e?.message) ? e.message.join(', ') : e?.message ?? ts('uploadFailed'));
    } finally {
      setLogoBusy(false);
    }
  }

  async function removeLogo() {
    setLogoErr(null);
    const token = typeof window !== 'undefined' ? localStorage.getItem('garage_token') : null;
    await fetch('/api/settings/company/logo', {
      method: 'DELETE',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    setCompany((c: any) => {
      const { logo, ...rest } = c;
      return rest;
    });
    qc.invalidateQueries({ queryKey: ['settings'] });
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwdMsg(null);
    if (pwd.next !== pwd.confirm) {
      setPwdMsg(ts('passwordsDontMatch'));
      return;
    }
    if (pwd.next.length < 8) {
      setPwdMsg(ts('passwordTooShort'));
      return;
    }
    try {
      await api('/auth/change-password', {
        method: 'POST',
        json: { currentPassword: pwd.current, newPassword: pwd.next },
      });
      setPwdMsg(ts('passwordChanged'));
      setPwd({ current: '', next: '', confirm: '' });
    } catch (e: any) {
      setPwdMsg(e.message || ts('failed'));
    }
  }

  return (
    <div className="space-y-3">
      <PageHeader title={tNav('settings')} />
      <div className="grid gap-3 md:grid-cols-2">
        <div className="card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">{ts('companyProfile')}</h2>
            {savedKey === 'company' && (
              <span className="flex items-center gap-1 text-xs text-emerald-700">
                <IconCheck width={14} height={14} />
                {tc('saved')}
              </span>
            )}
          </div>
          {(
            [
              { k: 'name', label: ts('companyName') },
              { k: 'nameArabic', label: ts('companyNameArabic') },
              { k: 'subtitleArabic', label: ts('taglineArabic') },
              { k: 'vatin', label: ts('vatNumber') },
              { k: 'crNumber', label: ts('crNumber') },
              { k: 'postalCode', label: ts('postalCode') },
              { k: 'poBox', label: ts('poBox') },
              { k: 'country', label: ts('country') },
              { k: 'address', label: ts('address') },
              { k: 'addressArabic', label: ts('addressArabic') },
              { k: 'phone', label: ts('phone') },
              { k: 'gsm1', label: ts('gsm1') },
              { k: 'gsm2', label: ts('gsm2') },
              { k: 'email', label: ts('email') },
            ] as const
          ).map(({ k, label }) => (
            <div key={k} className="mb-2">
              <label className="label">{label}</label>
              <input
                className="input"
                value={company[k] ?? ''}
                onChange={(e) => setCompany({ ...company, [k]: e.target.value })}
              />
            </div>
          ))}

          <div className="mt-3">
            <label className="label">{ts('companyLogo')}</label>
            <div className="flex items-center gap-3">
              {company.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={company.logo}
                  alt={ts('companyLogoAlt')}
                  className="h-14 w-14 rounded border border-gray-200 bg-white object-contain"
                />
              ) : (
                <div className="grid h-14 w-14 place-items-center rounded border border-dashed border-gray-300 text-[10px] text-gray-400">
                  {ts('noLogo')}
                </div>
              )}
              <div className="flex flex-col gap-1">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={logoBusy}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadLogo(f);
                    e.target.value = '';
                  }}
                />
                {company.logo && (
                  <button
                    type="button"
                    className="self-start text-xs text-rose-600 hover:underline"
                    onClick={removeLogo}
                  >
                    {ts('removeLogo')}
                  </button>
                )}
              </div>
            </div>
            {logoBusy && <p className="mt-1 text-xs text-gray-500">{ts('uploading')}</p>}
            {logoErr && <p className="mt-1 text-xs text-rose-600">{logoErr}</p>}
            <p className="mt-1 text-xs text-gray-500">
              {ts('logoHint')}
            </p>
          </div>

          <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-3">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-600">
              {ts('letterhead')}
            </div>
            <p className="mb-2 text-xs text-gray-500">
              {ts('letterheadHint')}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="label">{ts('topReserve')}</label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  className="input"
                  value={company.letterheadTopMm ?? 40}
                  onChange={(e) =>
                    setCompany({ ...company, letterheadTopMm: Number(e.target.value || 0) })
                  }
                />
              </div>
              <div>
                <label className="label">{ts('bottomReserve')}</label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  className="input"
                  value={company.letterheadBottomMm ?? 35}
                  onChange={(e) =>
                    setCompany({ ...company, letterheadBottomMm: Number(e.target.value || 0) })
                  }
                />
              </div>
            </div>
            <label className="mt-2 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!company.hideDigitalHeader}
                onChange={(e) =>
                  setCompany({ ...company, hideDigitalHeader: e.target.checked })
                }
              />
              <span>
                {ts('hideDigitalHeader')}
              </span>
            </label>
          </div>

          <button className="btn-primary mt-2 w-full" onClick={() => save('company', company)}>
            {tc('save')}
          </button>
        </div>
        <div className="card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">{ts('tax')}</h2>
            {savedKey === 'vatPercent' && (
              <span className="flex items-center gap-1 text-xs text-emerald-700">
                <IconCheck width={14} height={14} />
                {tc('saved')}
              </span>
            )}
          </div>
          <label className="label">{ts('defaultVat')}</label>
          <input
            className="input"
            type="number"
            step="any"
            inputMode="decimal"
            value={vat}
            onChange={(e) => setVat(+e.target.value)}
          />
          <button className="btn-primary mt-3 w-full" onClick={() => save('vatPercent', vat)}>
            {tc('save')}
          </button>
        </div>

        <div className="card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">{ts('trackingPage')}</h2>
            {savedKey === 'customerPrivacy' && (
              <span className="flex items-center gap-1 text-xs text-emerald-700">
                <IconCheck width={14} height={14} />
                {tc('saved')}
              </span>
            )}
          </div>
          {[
            ['showPhotos', ts('showPhotos')],
            ['showQuotation', ts('showQuotation')],
            ['showInvoice', ts('showInvoice')],
            ['showBalance', ts('showBalance')],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 py-2 text-sm">
              <input
                type="checkbox"
                className="h-5 w-5 accent-brand-600"
                checked={!!privacy[key]}
                onChange={(e) => setPrivacy({ ...privacy, [key]: e.target.checked })}
              />
              <span>{label}</span>
            </label>
          ))}
          <button
            className="btn-primary mt-2 w-full"
            onClick={() => save('customerPrivacy', privacy)}
          >
            {tc('save')}
          </button>
        </div>

        <form onSubmit={changePassword} className="card">
          <h2 className="mb-3 font-semibold">{ts('changePassword')}</h2>
          <label className="label">{ts('currentPassword')}</label>
          <input
            type="password"
            autoComplete="current-password"
            required
            className="input mb-2"
            value={pwd.current}
            onChange={(e) => setPwd({ ...pwd, current: e.target.value })}
          />
          <label className="label">{ts('newPassword')}</label>
          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            className="input mb-2"
            value={pwd.next}
            onChange={(e) => setPwd({ ...pwd, next: e.target.value })}
          />
          <label className="label">{ts('confirmPassword')}</label>
          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            className="input"
            value={pwd.confirm}
            onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })}
          />
          {pwdMsg && (
            <p
              className={
                'mt-2 rounded-lg p-2 text-sm ' +
                (pwdMsg === ts('passwordChanged') ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700')
              }
            >
              {pwdMsg}
            </p>
          )}
          <button className="btn-primary mt-3 w-full">{tc('save')}</button>
        </form>
      </div>
      <p className="text-xs text-gray-500">
        {ts('numberingNote')} <code>/api/numbering-series</code>, <code>/api/damage/categories</code>.
      </p>
    </div>
  );
}
