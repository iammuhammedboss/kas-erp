'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { api, ApiError } from '@/lib/api';
import { fmtDate, withApi } from '@/lib/format';
import { IconScan, IconClose, IconDownload } from '@/components/icons';

export interface TrackPhoto {
  id: string;
  previewUrl: string;
  fileUrl?: string;
  category?: string;
}

export interface TrackResult {
  garage: { name?: string; phone?: string };
  vehicle: { plate: string; make: string; model: string; code: string };
  jobCard: {
    number: string;
    receivedAt: string;
    expectedDelivery?: string;
    status: string;
    statusColor?: string;
  };
  timeline: { at: string; label: string }[];
  photos?: TrackPhoto[];
  reportUrl?: string | null;
}

function DownloadModal({
  reportUrl,
  onClose,
}: {
  reportUrl: string;
  onClose: () => void;
}) {
  const [size, setSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [section, setSection] = useState<'both' | 'before' | 'after'>('both');

  function handleDownload() {
    window.open(withApi(`${reportUrl}&section=${section}&imageSize=${size}`), '_blank', 'noopener,noreferrer');
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs rounded-2xl bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="mb-4 text-base font-semibold text-gray-900">Download Report</h3>

        <div className="mb-4">
          <div className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">
            Image Size
          </div>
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
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-5">
          <div className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">
            Section
          </div>
          <div className="space-y-2">
            {(
              [
                { value: 'both', label: 'Both (Before + After)' },
                { value: 'before', label: 'Before Repair Only' },
                { value: 'after', label: 'After Repair Only' },
              ] as const
            ).map(({ value, label }) => (
              <label
                key={value}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-gray-200 px-3 py-2.5 transition hover:border-brand-300 hover:bg-brand-50"
              >
                <input
                  type="radio"
                  name="track-dl-section"
                  value={value}
                  checked={section === value}
                  onChange={() => setSection(value)}
                  className="accent-brand-600"
                />
                <span className="text-sm text-gray-700">{label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="btn-secondary flex-1">
            Cancel
          </button>
          <button type="button" onClick={handleDownload} className="btn-primary flex-1">
            <IconDownload width={15} height={15} className="me-1.5" />
            Download PDF
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Self-contained track lookup + result widget. Reused by the public homepage
 * (`/`) and the dedicated `/track` page. Reads `?vehicle=`, `?jobCard=` and
 * `?qr=` query params on mount so QR stickers (which link to `/track?qr=…`)
 * resolve automatically.
 */
export function TrackWidget() {
  const t = useTranslations('tracking');
  const params = useSearchParams();
  const [vehicle, setVehicle] = useState(params.get('vehicle') ?? '');
  const [jobCard, setJobCard] = useState(params.get('jobCard') ?? '');
  const qr = params.get('qr');
  const [result, setResult] = useState<TrackResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (qr) lookup({ qr });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qr]);

  // Lock background scroll while lightbox or modal is open.
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.body.style.overflow = lightbox || showModal ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [lightbox, showModal]);

  async function lookup(query: { vehicle?: string; jobCard?: string; qr?: string }) {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const qs = new URLSearchParams(query as any).toString();
      const r = await api<TrackResult>(`/track?${qs}`);
      setResult(r);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) setError(t('notFound'));
      else setError(t('notFound'));
    } finally {
      setLoading(false);
    }
  }

  function photoThumb(p: TrackPhoto) {
    return (
      <button
        key={p.id}
        type="button"
        onClick={() => setLightbox(withApi(p.fileUrl ?? p.previewUrl))}
        className="flex h-20 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-gray-50 p-0.5 transition hover:border-brand-300"
        aria-label={t('viewPhoto')}
      >
        <img
          src={withApi(p.previewUrl)}
          alt=""
          loading="lazy"
          className="max-h-full max-w-full object-contain"
        />
      </button>
    );
  }

  const beforePhotos = result?.photos?.filter((p) => p.category === 'BEFORE_REPAIR') ?? [];
  const afterPhotos = result?.photos?.filter((p) => p.category === 'AFTER_REPAIR') ?? [];
  const otherPhotos =
    result?.photos?.filter(
      (p) => p.category !== 'BEFORE_REPAIR' && p.category !== 'AFTER_REPAIR',
    ) ?? [];

  return (
    <>
      <div className="card">
        <p className="mb-3 text-sm text-gray-600">{t('lookupHint')}</p>
        <div className="space-y-2">
          <div>
            <label className="label">{t('vehicleIdLabel')}</label>
            <input
              className="input"
              value={vehicle}
              onChange={(e) => setVehicle(e.target.value)}
              placeholder="VEH-0001"
              inputMode="text"
              autoCapitalize="characters"
            />
          </div>
          <div>
            <label className="label">{t('jobCardLabel')}</label>
            <input
              className="input"
              value={jobCard}
              onChange={(e) => setJobCard(e.target.value)}
              placeholder="JC-2026-0001"
              inputMode="text"
              autoCapitalize="characters"
            />
          </div>
        </div>
        <button
          className="btn-primary mt-3 w-full"
          disabled={loading || (!vehicle && !jobCard)}
          onClick={() => lookup({ vehicle, jobCard })}
        >
          {loading ? <span className="spinner" /> : (
            <>
              <IconScan width={18} height={18} className="me-2" />
              {t('lookup')}
            </>
          )}
        </button>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-gray-500">
          <IconScan width={14} height={14} />
          {t('scanHint')}
        </p>
      </div>

      {error && (
        <div className="card mt-3 border-rose-200 bg-rose-50 text-rose-700">{error}</div>
      )}

      {result && (
        <div className="card mt-3 space-y-3">
          <div>
            <div className="text-xs text-gray-500">{result.garage?.name}</div>
            <h2 className="text-lg font-bold">{result.vehicle.plate}</h2>
            <div className="text-sm text-gray-600">
              {result.vehicle.make} {result.vehicle.model}
            </div>
            <div className="font-mono text-xs text-gray-500">{result.jobCard.number}</div>
          </div>
          <div
            className="inline-flex rounded-full px-3 py-1 text-sm font-semibold"
            style={{
              background: (result.jobCard.statusColor ?? '#e5e7eb') + '33',
              color: result.jobCard.statusColor ?? '#374151',
            }}
          >
            {result.jobCard.status}
          </div>
          <dl className="grid grid-cols-2 gap-y-1 text-sm">
            <dt className="text-gray-500">{t('received')}</dt>
            <dd className="text-end">{fmtDate(result.jobCard.receivedAt)}</dd>
            <dt className="text-gray-500">{t('expected')}</dt>
            <dd className="text-end">{fmtDate(result.jobCard.expectedDelivery)}</dd>
          </dl>

          <div>
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
              {t('timeline')}
            </h3>
            <ol className="ms-2 space-y-3 border-s border-gray-200 ps-4">
              {result.timeline.map((e, i) => (
                <li key={i} className="relative">
                  <span className="absolute -start-[22px] top-1 h-2.5 w-2.5 rounded-full bg-brand-600 ring-4 ring-brand-100" />
                  <div className="text-xs text-gray-500">{fmtDate(e.at)}</div>
                  <div className="text-sm font-medium">{e.label}</div>
                </li>
              ))}
            </ol>
          </div>

          {result.photos?.length ? (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                  {t('photos')}
                </h3>
                {result.reportUrl && (
                  <button
                    type="button"
                    onClick={() => setShowModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-100"
                  >
                    <IconDownload width={13} height={13} />
                    Download Report
                  </button>
                )}
              </div>

              {/* BEFORE REPAIR */}
              {beforePhotos.length > 0 && (
                <div className="mb-3">
                  <div className="mb-2 rounded bg-blue-600 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white">
                    Before Repair
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {beforePhotos.map((p) => photoThumb(p))}
                  </div>
                </div>
              )}

              {/* AFTER REPAIR */}
              {afterPhotos.length > 0 && (
                <div className="mb-3">
                  <div className="mb-2 rounded bg-green-600 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white">
                    After Repair
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {afterPhotos.map((p) => photoThumb(p))}
                  </div>
                </div>
              )}

              {/* OTHER (front, rear, etc.) */}
              {otherPhotos.length > 0 && (
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Other Photos
                  </div>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                    {otherPhotos.map((p) => photoThumb(p))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}

      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('photos')}
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
        >
          <button
            type="button"
            aria-label={t('close')}
            onClick={() => setLightbox(null)}
            className="absolute end-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <IconClose />
          </button>
          <img
            src={lightbox}
            alt=""
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-full rounded-lg object-contain"
          />
        </div>
      )}

      {showModal && result?.reportUrl && (
        <DownloadModal reportUrl={result.reportUrl} onClose={() => setShowModal(false)} />
      )}
    </>
  );
}
