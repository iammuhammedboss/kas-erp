'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { api, ApiError, openAuthedFile, useAuthedImageUrl } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { useConfirm } from '@/lib/confirm';
import { PageHeader } from '@/components/page-header';
import { withApi } from '@/lib/format';
import { IconCamera, IconPlus, IconQuote, IconWrench, IconReceipt, IconDownload, IconCheck } from '@/components/icons';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
const MAX_BYTES = 15 * 1024 * 1024;
// Excluded from the public /uploads static mount (see app.module.ts) — fetched
// through the authenticated /photos/:id/file endpoint instead.
const SENSITIVE_PHOTO_CATEGORIES = ['CIVIL_ID', 'REGISTRATION_CARD'];

export default function VehicleDetailPage({ params }: { params: { id: string } }) {
  const t = useTranslations('vehicle');
  const tc = useTranslations('common');
  const tNav = useTranslations('nav');
  const tCust = useTranslations('customer');
  const { data, refetch } = useQuery({
    queryKey: ['vehicle', params.id],
    queryFn: () => api<any>(`/vehicles/${params.id}`),
  });
  const { data: history } = useQuery({
    queryKey: ['vehicle-history', params.id],
    queryFn: () => api<any>(`/vehicles/${params.id}/history`),
  });

  if (!data) return <div className="card text-gray-500">{tc('loading')}</div>;

  return (
    <div className="space-y-3">
      <PageHeader
        title={`${data.code} · ${data.plateNumber}`}
        subtitle={`${data.make} ${data.model}${data.year ? ` · ${data.year}` : ''}`}
        actions={
          <>
            <Link href={`/vehicles/${data.id}/edit`} className="btn-secondary btn-sm">
              {tc('edit')}
            </Link>
            <CreateMenu vehicleId={data.id} customerId={data.customerId} createLabel={tc('create')} />
          </>
        }
      />
      <div className="card">
        <h2 className="mb-2 font-semibold">{t('details')}</h2>
        <dl className="space-y-1 text-sm">
          <Row k={`${t('make')} / ${t('model')}`} v={`${data.make} ${data.model}`} />
          <Row k={t('year')} v={data.year} />
          <Row k={t('color')} v={data.color} />
          <Row k={t('chassis')} v={data.chassisNumber} />
          <Row
            k={data.customer?.type === 'INSURANCE' ? tCust('insuranceCompany') : t('owner')}
            v={
              <Link className="text-brand-700" href={`/customers/${data.customer.id}`}>
                {data.customer.name}
              </Link>
            }
          />
          {data.ownerName && <Row k={t('ownerName')} v={data.ownerName} />}
          {data.ownerMobile && <Row k={t('ownerMobile')} v={data.ownerMobile} />}
        </dl>
      </div>
      <PhotoUploader vehicleId={data.id} onUploaded={refetch} photos={data.photos ?? []} />

      <div className="grid gap-3 md:grid-cols-2">
        <div className="card">
          <h2 className="mb-2 font-semibold">{tNav('jobCards')}</h2>
          {history?.jobCards?.length ? (
            <ul className="space-y-1 text-sm">
              {history.jobCards.map((j: any) => (
                <li key={j.id}>
                  <Link className="text-brand-700" href={`/job-cards/${j.id}`}>
                    {j.number}
                  </Link>{' '}
                  · {j.status?.name ?? '—'}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500">—</p>
          )}
        </div>
        <div className="card">
          <h2 className="mb-2 font-semibold">{tNav('invoices')}</h2>
          {history?.invoices?.length ? (
            <ul className="space-y-1 text-sm">
              {history.invoices.map((i: any) => (
                <li key={i.id}>
                  <Link className="text-brand-700" href={`/invoices/${i.id}`}>
                    {i.number}
                  </Link>{' '}
                  · {i.type}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500">—</p>
          )}
        </div>
      </div>
    </div>
  );
}

function DownloadModal({
  beforeCount,
  afterCount,
  onClose,
  onDownload,
}: {
  beforeCount: number;
  afterCount: number;
  onClose: () => void;
  onDownload: (size: 'small' | 'medium' | 'large', section: 'both' | 'before' | 'after') => void;
}) {
  const t = useTranslations('vehicle');
  const tc = useTranslations('common');
  const [size, setSize] = useState<'small' | 'medium' | 'large'>('medium');
  // Two independently-toggled boxes. Default: include whichever sections have
  // photos so the common "press OK" path just works.
  const [before, setBefore] = useState(beforeCount > 0);
  const [after, setAfter] = useState(afterCount > 0 || beforeCount === 0);

  const section: 'both' | 'before' | 'after' | null =
    before && after ? 'both' : before ? 'before' : after ? 'after' : null;

  const boxes = [
    {
      key: 'before' as const,
      label: t('beforeRepair'),
      count: beforeCount,
      selected: before,
      toggle: () => setBefore((v) => !v),
      icon: <IconCamera width={26} height={26} />,
      ring: 'border-blue-500 bg-blue-50 text-blue-700',
      badge: 'bg-blue-600',
    },
    {
      key: 'after' as const,
      label: t('afterRepair'),
      count: afterCount,
      selected: after,
      toggle: () => setAfter((v) => !v),
      icon: <IconWrench width={26} height={26} />,
      ring: 'border-green-600 bg-green-50 text-green-700',
      badge: 'bg-green-600',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="mb-1 text-base font-semibold text-gray-900">{t('inspectionReport')}</h3>
        <p className="mb-4 text-xs text-gray-500">{t('choosePhotos')}</p>

        {/* BEFORE / AFTER selectable boxes */}
        <div className="mb-4 grid grid-cols-2 gap-3">
          {boxes.map((b) => (
            <button
              key={b.key}
              type="button"
              onClick={b.toggle}
              aria-pressed={b.selected}
              className={`relative flex flex-col items-center gap-2 rounded-xl border-2 px-3 py-4 transition ${
                b.selected
                  ? b.ring
                  : 'border-gray-200 bg-white text-gray-400 hover:border-gray-300'
              }`}
            >
              {b.selected && (
                <span className={`absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full text-white ${b.badge}`}>
                  <IconCheck width={12} height={12} />
                </span>
              )}
              {b.icon}
              <span className="text-sm font-semibold">{b.label}</span>
              <span className="text-[11px] font-medium opacity-80">
                {t('photoCount', { count: b.count })}
              </span>
            </button>
          ))}
        </div>

        <div className="mb-5">
          <div className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">{t('imageSize')}</div>
          <div className="flex gap-2">
            {(['small', 'medium', 'large'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSize(s)}
                className={`flex-1 rounded-lg border py-2 text-xs font-medium transition ${
                  size === s
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-gray-200 bg-white text-gray-600 hover:border-brand-400'
                }`}
              >
                {t(s === 'small' ? 'sizeSmall' : s === 'medium' ? 'sizeMedium' : 'sizeLarge')}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="btn-secondary flex-1">
            {tc('cancel')}
          </button>
          <button
            type="button"
            disabled={!section}
            onClick={() => section && onDownload(size, section)}
            className="btn-primary flex-1 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <IconDownload width={15} height={15} className="me-1.5" />
            {tc('ok')}
          </button>
        </div>
      </div>
    </div>
  );
}

function PhotoUploader({
  vehicleId,
  photos,
  onUploaded,
}: {
  vehicleId: string;
  photos: any[];
  onUploaded: () => void;
}) {
  const tv = useTranslations('vehicle');
  const tc = useTranslations('common');
  const { showError } = useToast();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  const beforePhotos = photos.filter((p) => p.category === 'BEFORE_REPAIR');
  const afterPhotos = photos.filter((p) => p.category === 'AFTER_REPAIR');
  const otherPhotos = photos.filter(
    (p) => p.category !== 'BEFORE_REPAIR' && p.category !== 'AFTER_REPAIR',
  );
  const hasRepairPhotos = beforePhotos.length > 0 || afterPhotos.length > 0;

  async function onFile(e: React.ChangeEvent<HTMLInputElement>, category: string) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setErr(null);
    setBusy(true);
    try {
      // Uploads are independent of each other — run them concurrently instead
      // of one-by-one so a multi-photo selection doesn't take N× as long.
      await Promise.all(
        files.map(async (f) => {
          if (!ALLOWED_TYPES.includes(f.type)) {
            setErr(`Skipped ${f.name}: only JPG/PNG/WebP/HEIC allowed`);
            return;
          }
          if (f.size > MAX_BYTES) {
            setErr(`Skipped ${f.name}: max 15 MB`);
            return;
          }
          const fd = new FormData();
          fd.append('file', f);
          fd.append('vehicleId', vehicleId);
          fd.append('category', category);
          try {
            await api('/photos/upload', { method: 'POST', body: fd });
          } catch (e) {
            if (e instanceof ApiError) setErr(e.message);
            else setErr('Upload failed');
          }
        }),
      );
      await onUploaded();
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  }

  async function deletePhoto(id: string) {
    if (!(await confirm(tv('deletePhotoConfirm')))) return;
    await api(`/photos/${id}`, { method: 'DELETE' });
    onUploaded();
  }

  function handleDownload(size: 'small' | 'medium' | 'large', section: 'both' | 'before' | 'after') {
    const url = `/photos/vehicle/${vehicleId}/pdf?section=${section}&imageSize=${size}&title=${encodeURIComponent('Vehicle Inspection Report')}`;
    openAuthedFile(url).catch(() => showError(tc('error')));
    setShowModal(false);
  }

  function PhotoGrid({ items }: { items: any[] }) {
    return (
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
        {items.map((p: any) => (
          <div key={p.id} className="group relative">
            <a href={withApi(p.previewUrl ?? p.fileUrl)} target="_blank" rel="noreferrer">
              <img
                src={withApi(p.previewUrl ?? p.fileUrl)}
                alt={p.category}
                loading="lazy"
                className="h-20 w-full rounded-lg border object-cover"
              />
            </a>
            <button
              type="button"
              onClick={() => deletePhoto(p.id)}
              className="absolute right-1 top-1 hidden rounded-full bg-rose-600/90 px-2 py-0.5 text-[10px] text-white group-hover:block"
              aria-label={tc('delete')}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="card">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">{tv('photos')}</h2>
        {hasRepairPhotos && (
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => setShowModal(true)}
          >
            <IconDownload width={14} height={14} className="me-1" />
            {tv('downloadReport')}
          </button>
        )}
      </div>
      {busy && <div className="mb-2 text-xs text-gray-500">{tv('uploading')}</div>}
      {err && <div className="mb-2 rounded bg-rose-50 p-2 text-xs text-rose-700">{err}</div>}

      {/* BEFORE REPAIR */}
      <div className="mb-3 rounded-lg border border-blue-200 bg-blue-50/30">
        <div className="flex items-center justify-between rounded-t-lg bg-blue-100 px-3 py-2">
          <span className="text-sm font-semibold uppercase text-blue-800">
            {tv('beforeRepair')} ({beforePhotos.length})
          </span>
          <div className="flex gap-2">
            <label className="btn-secondary btn-sm relative cursor-pointer">
              <IconCamera width={14} height={14} className="me-1" />
              {tv('camera')}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => onFile(e, 'BEFORE_REPAIR')}
                disabled={busy}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </label>
            <label className="btn-primary btn-sm relative cursor-pointer">
              <IconPlus width={14} height={14} className="me-1" />
              {tv('gallery')}
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => onFile(e, 'BEFORE_REPAIR')}
                disabled={busy}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </label>
          </div>
        </div>
        <div className="p-2">
          {beforePhotos.length > 0 ? (
            <PhotoGrid items={beforePhotos} />
          ) : (
            <p className="py-6 text-center text-xs text-gray-400">{tv('noBeforePhotos')}</p>
          )}
        </div>
      </div>

      {/* AFTER REPAIR */}
      <div className="rounded-lg border border-green-200 bg-green-50/30">
        <div className="flex items-center justify-between rounded-t-lg bg-green-100 px-3 py-2">
          <span className="text-sm font-semibold uppercase text-green-800">
            {tv('afterRepair')} ({afterPhotos.length})
          </span>
          <div className="flex gap-2">
            <label className="btn-secondary btn-sm relative cursor-pointer">
              <IconCamera width={14} height={14} className="me-1" />
              {tv('camera')}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => onFile(e, 'AFTER_REPAIR')}
                disabled={busy}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </label>
            <label className="btn-primary btn-sm relative cursor-pointer">
              <IconPlus width={14} height={14} className="me-1" />
              {tv('gallery')}
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => onFile(e, 'AFTER_REPAIR')}
                disabled={busy}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </label>
          </div>
        </div>
        <div className="p-2">
          {afterPhotos.length > 0 ? (
            <PhotoGrid items={afterPhotos} />
          ) : (
            <p className="py-6 text-center text-xs text-gray-400">{tv('noAfterPhotos')}</p>
          )}
        </div>
      </div>

      {/* Other photos (read-only) */}
      {otherPhotos.length > 0 && (
        <div className="mt-3">
          <h3 className="mb-2 text-xs font-medium text-gray-500">{tv('otherPhotos')}</h3>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
            {otherPhotos.map((p: any) => (
              <OtherPhotoThumb key={p.id} photo={p} />
            ))}
          </div>
        </div>
      )}

      {showModal && (
        <DownloadModal
          beforeCount={beforePhotos.length}
          afterCount={afterPhotos.length}
          onClose={() => setShowModal(false)}
          onDownload={handleDownload}
        />
      )}
    </div>
  );
}

function OtherPhotoThumb({ photo: p }: { photo: any }) {
  const sensitive = SENSITIVE_PHOTO_CATEGORIES.includes(p.category);
  const authedUrl = useAuthedImageUrl(sensitive ? `/photos/${p.id}/file?variant=preview` : null);
  const src = sensitive ? authedUrl : withApi(p.previewUrl ?? p.fileUrl);

  if (sensitive && !authedUrl) {
    return <div className="h-20 w-full animate-pulse rounded-lg border bg-gray-100" />;
  }

  const img = (
    <img src={src!} alt={p.category} loading="lazy" className="h-20 w-full rounded-lg border object-cover" />
  );

  return (
    <div className="group relative">
      {sensitive ? (
        <>
          {img}
          <div className="text-[10px] text-gray-500">{p.category}</div>
        </>
      ) : (
        <a href={src ?? undefined} target="_blank" rel="noreferrer">
          {img}
          <div className="text-[10px] text-gray-500">{p.category}</div>
        </a>
      )}
    </div>
  );
}

function CreateMenu({
  vehicleId,
  customerId,
  createLabel,
}: {
  vehicleId: string;
  customerId: string;
  createLabel: string;
}) {
  const tNav = useTranslations('nav');
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const qs = `?vehicleId=${vehicleId}&customerId=${customerId}`;
  const items: Array<{ href: string; label: string; icon: JSX.Element }> = [
    { href: `/quotations/new${qs}`, label: tNav('quotations'), icon: <IconQuote width={16} height={16} /> },
    { href: `/job-cards/new${qs}`, label: tNav('jobCards'), icon: <IconWrench width={16} height={16} /> },
    { href: `/invoices/new${qs}`, label: tNav('invoices'), icon: <IconReceipt width={16} height={16} /> },
  ];

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((s) => !s)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="btn-primary btn-sm"
      >
        <IconPlus width={16} height={16} className="me-1" />
        {createLabel}
      </button>
      {open && (
        <div
          role="menu"
          className="absolute end-0 z-20 mt-1 w-48 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg"
        >
          {items.map((it) => (
            <Link
              key={it.href}
              href={it.href}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-gray-50"
            >
              {it.icon}
              <span>{it.label}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function Row({ k, v }: { k: string; v: any }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-gray-500">{k}</dt>
      <dd className="text-end">{v ?? '—'}</dd>
    </div>
  );
}
