'use client';

import { usePathname, useRouter } from 'next/navigation';
import { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/cn';
import { setToken } from '@/lib/api';
import { useConfirmLeave } from '@/lib/unsaved-changes';
import { LocaleSwitch } from './locale-switch';
import {
  IconHome,
  IconBack,
  IconLogout,
  IconUser,
  IconScan,
  IconClipboard,
} from './icons';

interface User {
  id: string;
  email: string;
  role: string;
}

export function AppShell({
  children,
  user,
}: {
  children: ReactNode;
  user: User;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations('nav');
  const tc = useTranslations('common');
  const confirmLeave = useConfirmLeave();
  const onHome = pathname === '/dashboard';
  // Guarded client-side navigation — warns before leaving if a form is dirty.
  const navigate = (href: string) => confirmLeave(() => router.push(href));

  return (
    <div className="min-h-screen pb-20 sm:pb-0">
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/90 px-3 py-2 backdrop-blur supports-[backdrop-filter]:bg-white/70">
        <div className="mx-auto flex max-w-5xl items-center gap-2">
          {!onHome && (
            <button
              aria-label={tc('back')}
              onClick={() => confirmLeave(() => router.back())}
              className="rounded-full p-2 hover:bg-gray-100 active:scale-95"
            >
              <IconBack />
            </button>
          )}
          <button
            aria-label={t('dashboard')}
            onClick={() => confirmLeave(() => router.push('/dashboard'))}
            className="rounded-full p-2 hover:bg-gray-100 active:scale-95"
          >
            <IconHome />
          </button>
          <div className="flex-1 truncate text-sm font-semibold text-gray-800">
            <span className="text-brand-700">KAS ERP</span>
          </div>
          <LocaleSwitch />
          <div className="hidden items-center gap-1 text-xs text-gray-600 sm:flex">
            <IconUser width={16} height={16} />
            <span className="max-w-[140px] truncate">{user.email}</span>
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] uppercase tracking-wide text-gray-600">
              {user.role}
            </span>
          </div>
          <button
            aria-label={t('logout')}
            onClick={() =>
              confirmLeave(() => {
                setToken(null);
                router.replace('/login');
              })
            }
            className="rounded-full p-2 text-gray-600 hover:bg-gray-100 active:scale-95"
          >
            <IconLogout />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl p-3 sm:p-4">{children}</main>

      {/* Mobile bottom nav */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white/95 backdrop-blur sm:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <ul className="mx-auto grid max-w-md grid-cols-4 gap-0 text-[11px]">
          <BottomItem href="/dashboard" label={t('dashboard')} icon={<IconHome />} active={pathname === '/dashboard'} onNavigate={navigate} />
          <BottomItem href="/job-cards" label={t('jobCards')} icon={<IconClipboard />} active={pathname.startsWith('/job-cards')} onNavigate={navigate} />
          <BottomItem href="/track" label={tc('scan')} icon={<IconScan />} active={pathname.startsWith('/track')} onNavigate={navigate} />
          <BottomItem href="/customers" label={t('customers')} icon={<IconUser />} active={pathname.startsWith('/customers')} onNavigate={navigate} />
        </ul>
      </nav>
    </div>
  );
}

function BottomItem({
  href,
  label,
  icon,
  active,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: ReactNode;
  active: boolean;
  onNavigate: (href: string) => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onNavigate(href)}
        className={cn(
          'flex h-14 w-full flex-col items-center justify-center gap-0.5',
          active ? 'text-brand-700' : 'text-gray-500',
        )}
      >
        {icon}
        <span className="truncate">{label}</span>
      </button>
    </li>
  );
}
