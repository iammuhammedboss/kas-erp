'use client';

import Link from 'next/link';
import { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface TileProps {
  href: string;
  label: string;
  icon: ReactNode;
  badge?: string | number | null;
  tone?: 'brand' | 'green' | 'amber' | 'red' | 'sky' | 'violet' | 'pink' | 'teal' | 'slate';
  hint?: string;
}

const TONES: Record<NonNullable<TileProps['tone']>, string> = {
  brand: 'from-brand-500 to-brand-700',
  green: 'from-emerald-500 to-emerald-700',
  amber: 'from-amber-500 to-amber-600',
  red: 'from-rose-500 to-rose-700',
  sky: 'from-sky-500 to-sky-700',
  violet: 'from-violet-500 to-violet-700',
  pink: 'from-pink-500 to-pink-700',
  teal: 'from-teal-500 to-teal-700',
  slate: 'from-slate-500 to-slate-700',
};

export function Tile({ href, label, icon, badge, tone = 'brand', hint }: TileProps) {
  return (
    <Link
      href={href}
      className={cn(
        'group relative flex aspect-square min-h-[112px] flex-col justify-between overflow-hidden rounded-2xl p-4 text-white shadow-md ring-1 ring-black/5 transition active:scale-[0.97]',
        'bg-gradient-to-br',
        TONES[tone],
      )}
    >
      <div className="flex items-start justify-between">
        <span className="rounded-xl bg-white/15 p-2 backdrop-blur-sm">{icon}</span>
        {badge != null && badge !== '' && (
          <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs font-semibold backdrop-blur-sm">
            {badge}
          </span>
        )}
      </div>
      <div>
        <div className="text-base font-semibold leading-tight drop-shadow-sm">{label}</div>
        {hint && <div className="mt-0.5 text-xs text-white/80">{hint}</div>}
      </div>
    </Link>
  );
}

export function StatTile({
  label,
  value,
  hint,
  tone = 'slate',
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: TileProps['tone'];
}) {
  return (
    <div
      className={cn(
        'rounded-2xl p-4 text-white shadow-md ring-1 ring-black/5 bg-gradient-to-br',
        TONES[tone ?? 'slate'],
      )}
    >
      <div className="text-[11px] uppercase tracking-wide text-white/80">{label}</div>
      <div className="mt-1 text-2xl font-bold leading-tight">{value}</div>
      {hint && <div className="mt-1 text-xs text-white/80">{hint}</div>}
    </div>
  );
}
