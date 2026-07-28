'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { IconCopy, IconEdit, IconMore, IconTrash } from '@/components/icons';

export interface RowAction {
  label: string;
  onClick: () => void | Promise<void>;
  /** Show in a destructive (red) tone. */
  danger?: boolean;
  icon?: React.ReactNode;
  disabled?: boolean;
  hint?: string;
}

interface Props {
  actions: RowAction[];
  align?: 'left' | 'right';
}

/** Inline 3-dot menu for table rows. Anchored to its button via fixed positioning. */
export function RowActions({ actions, align = 'right' }: Props) {
  const tCommon = useTranslations('common');
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (
        menuRef.current && !menuRef.current.contains(e.target as Node) &&
        btnRef.current && !btnRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (open) {
      setOpen(false);
      return;
    }
    const rect = btnRef.current?.getBoundingClientRect();
    if (rect) {
      const menuWidth = 180;
      const left =
        align === 'right'
          ? Math.max(8, rect.right - menuWidth)
          : Math.min(window.innerWidth - menuWidth - 8, rect.left);
      setPos({ top: rect.bottom + 4, left });
    }
    setOpen(true);
  }

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={toggle}
        aria-label={tCommon('actions')}
        className="rounded-full p-2 text-gray-500 hover:bg-gray-100 active:bg-gray-200"
      >
        <IconMore width={18} height={18} />
      </button>
      {open && pos && (
        <div
          ref={menuRef}
          role="menu"
          className="fixed z-50 w-44 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 text-sm shadow-lg"
          style={{ top: pos.top, left: pos.left }}
        >
          {actions.map((a, i) => (
            <button
              key={i}
              role="menuitem"
              type="button"
              disabled={a.disabled}
              onClick={async (e) => {
                e.preventDefault();
                e.stopPropagation();
                setOpen(false);
                if (!a.disabled) await a.onClick();
              }}
              title={a.hint}
              className={
                'flex w-full items-center gap-2 px-3 py-2 text-start ' +
                (a.disabled
                  ? 'cursor-not-allowed text-gray-400'
                  : a.danger
                    ? 'text-rose-700 hover:bg-rose-50'
                    : 'text-gray-700 hover:bg-gray-50')
              }
            >
              {a.icon}
              <span className="flex-1">{a.label}</span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

/** Pre-built helpers for the most common row actions. */
export function makeRowActions(opts: {
  onEdit?: () => void | Promise<void>;
  editDisabled?: boolean;
  editHint?: string;
  onDuplicate?: () => void | Promise<void>;
  duplicateDisabled?: boolean;
  duplicateHint?: string;
  onDelete?: () => void | Promise<void>;
  deleteDisabled?: boolean;
  deleteHint?: string;
  labels: { edit: string; duplicate: string; delete: string };
}): RowAction[] {
  const out: RowAction[] = [];
  if (opts.onEdit) {
    out.push({
      label: opts.labels.edit,
      onClick: opts.onEdit,
      icon: <IconEdit width={16} height={16} />,
      disabled: opts.editDisabled,
      hint: opts.editHint,
    });
  }
  if (opts.onDuplicate) {
    out.push({
      label: opts.labels.duplicate,
      onClick: opts.onDuplicate,
      icon: <IconCopy width={16} height={16} />,
      disabled: opts.duplicateDisabled,
      hint: opts.duplicateHint,
    });
  }
  if (opts.onDelete) {
    out.push({
      label: opts.labels.delete,
      onClick: opts.onDelete,
      icon: <IconTrash width={16} height={16} />,
      danger: true,
      disabled: opts.deleteDisabled,
      hint: opts.deleteHint,
    });
  }
  return out;
}
