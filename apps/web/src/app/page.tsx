'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { LocaleSwitch } from '@/components/locale-switch';
import { TrackWidget } from '@/components/track-widget';
import { IconUser, IconScan } from '@/components/icons';

export default function Home() {
  const t = useTranslations();

  return (
    <main className="min-h-screen bg-gradient-to-b from-brand-50 to-white">
      <header className="mx-auto flex max-w-md items-center justify-between px-3 pt-4 sm:pt-6">
        <div className="flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-white shadow-sm">
            <IconScan width={22} height={22} />
          </span>
          <div>
            <div className="text-base font-bold leading-tight text-gray-900">{t('app.name')}</div>
            <div className="text-xs text-gray-500">{t('app.tagline')}</div>
          </div>
        </div>
        <LocaleSwitch />
      </header>

      <div className="mx-auto max-w-md px-3 pb-12 pt-6">
        <section className="mb-5 text-center">
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">{t('home.heroTitle')}</h1>
          <p className="mt-2 text-sm text-gray-600">{t('home.heroSubtitle')}</p>
        </section>

        <Suspense>
          <TrackWidget />
        </Suspense>

        <div className="mt-8 text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-brand-700"
          >
            <IconUser width={14} height={14} />
            {t('home.staffSignIn')}
          </Link>
        </div>
      </div>
    </main>
  );
}
