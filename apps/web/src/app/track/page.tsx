'use client';

import { Suspense } from 'react';
import { useTranslations } from 'next-intl';
import { LocaleSwitch } from '@/components/locale-switch';
import { TrackWidget } from '@/components/track-widget';

export default function TrackPage() {
  const t = useTranslations('tracking');

  return (
    <main className="min-h-screen bg-gradient-to-b from-brand-50 to-white px-3 pb-12 pt-4 sm:pt-8">
      <div className="mx-auto max-w-md">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">{t('title')}</h1>
          <LocaleSwitch />
        </div>
        <Suspense>
          <TrackWidget />
        </Suspense>
      </div>
    </main>
  );
}
