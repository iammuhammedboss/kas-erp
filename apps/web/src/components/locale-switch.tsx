'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return m ? decodeURIComponent(m[1]) : null;
}

export function LocaleSwitch() {
  const t = useTranslations('common');
  const router = useRouter();
  const [pending, start] = useTransition();
  const [active, setActive] = useState<'en' | 'ar'>('en');

  useEffect(() => {
    const c = readCookie('locale');
    if (c === 'ar' || c === 'en') setActive(c);
  }, []);

  function setLocale(locale: 'en' | 'ar') {
    if (locale === active) return;
    document.cookie = `locale=${locale}; path=/; max-age=31536000; samesite=lax`;
    setActive(locale);
    start(() => router.refresh());
  }

  return (
    <div
      role="group"
      aria-label={t('language')}
      className="inline-flex overflow-hidden rounded-full border border-gray-200 bg-white text-xs shadow-sm"
    >
      <button
        onClick={() => setLocale('en')}
        disabled={pending}
        aria-pressed={active === 'en'}
        className={
          'min-w-[36px] px-3 py-1.5 transition ' +
          (active === 'en' ? 'bg-brand-600 text-white' : 'text-gray-700 hover:bg-gray-50')
        }
      >
        {t('english')}
      </button>
      <button
        onClick={() => setLocale('ar')}
        disabled={pending}
        aria-pressed={active === 'ar'}
        className={
          'min-w-[36px] px-3 py-1.5 transition ' +
          (active === 'ar' ? 'bg-brand-600 text-white' : 'text-gray-700 hover:bg-gray-50')
        }
      >
        {t('arabic')}
      </button>
    </div>
  );
}
