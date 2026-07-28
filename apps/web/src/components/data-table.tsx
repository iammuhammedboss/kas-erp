'use client';

import { ReactNode } from 'react';
import { useTranslations } from 'next-intl';

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
  /** mobile: hide secondary cols on small viewports (kept on `sm:` and up). */
  mobile?: 'primary' | 'secondary' | 'meta';
}

interface Props<T> {
  rows: T[];
  columns: Column<T>[];
  empty?: string;
  loading?: boolean;
  onRowClick?: (row: T) => void;
}

export function DataTable<T>({ rows, columns, empty, loading, onRowClick }: Props<T>) {
  const t = useTranslations('common');

  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton h-14 w-full" />
        ))}
      </div>
    );
  }
  if (!rows?.length) {
    return <div className="card text-center text-sm text-gray-500">{empty ?? t('empty')}</div>;
  }

  return (
    <>
      {/* Mobile: card list */}
      <ul className="space-y-2 sm:hidden">
        {rows.map((r, i) => {
          const primary = columns.find((c) => c.mobile === 'primary') ?? columns[0];
          const secondary = columns.filter((c) => c.mobile === 'secondary' || (!c.mobile && c !== primary));
          const meta = columns.filter((c) => c.mobile === 'meta');
          return (
            <li
              key={i}
              className="list-card"
              onClick={onRowClick ? () => onRowClick(r) : undefined}
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-gray-900">
                  {primary.render(r)}
                </div>
                {secondary.length > 0 && (
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-gray-600">
                    {secondary.map((c) => (
                      <span key={c.key} className="truncate">
                        {c.render(r)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              {meta.length > 0 && (
                <div className="flex flex-col items-end gap-1 text-xs">
                  {meta.map((c) => (
                    <span key={c.key}>{c.render(r)}</span>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {/* Desktop: full table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-gray-200 bg-white sm:block">
        <table className="table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} className={c.className}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr
                key={i}
                className={onRowClick ? 'cursor-pointer hover:bg-gray-50' : 'hover:bg-gray-50'}
                onClick={onRowClick ? () => onRowClick(r) : undefined}
              >
                {columns.map((c) => (
                  <td key={c.key} className={c.className}>
                    {c.render(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
