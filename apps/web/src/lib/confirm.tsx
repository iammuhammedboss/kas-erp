'use client';

/**
 * Styled in-app confirmation dialog, replacing the native browser `confirm()`
 * which blocks the UI thread, can't be localized, and can't be styled.
 *
 * A call site awaits `confirm(message)` and gets back a promise that resolves
 * `true` when the user confirms and `false` when they cancel or dismiss — the
 * same true/false semantics as the native global, so replacing a call is a
 * one-line change from `confirm(...)` to `await confirm(...)`.
 */

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useTranslations } from 'next-intl';

interface ConfirmOptions {
  confirmLabel?: string;
  cancelLabel?: string;
}

type ConfirmFn = (message: string, opts?: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

// Pending confirm request, held while the modal is open.
interface PendingConfirm {
  message: string;
  opts?: ConfirmOptions;
  resolve: (result: boolean) => void;
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  // Keep the live pending request in a ref so resolve is always reachable.
  const pendingRef = useRef<PendingConfirm | null>(null);

  const confirm = useCallback<ConfirmFn>((message, opts) => {
    return new Promise<boolean>((resolve) => {
      const request: PendingConfirm = { message, opts, resolve };
      pendingRef.current = request;
      setPending(request);
    });
  }, []);

  const settle = useCallback((result: boolean) => {
    const request = pendingRef.current;
    pendingRef.current = null;
    setPending(null);
    request?.resolve(result);
  }, []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {pending && (
        <ConfirmModal
          message={pending.message}
          opts={pending.opts}
          onConfirm={() => settle(true)}
          onCancel={() => settle(false)}
        />
      )}
    </ConfirmContext.Provider>
  );
}

function ConfirmModal({
  message,
  opts,
  onConfirm,
  onCancel,
}: {
  message: string;
  opts?: ConfirmOptions;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const tc = useTranslations('common');

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="card w-full max-w-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-sm text-gray-600">{message}</p>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            className="btn-secondary flex-1"
            onClick={onCancel}
            autoFocus
          >
            {opts?.cancelLabel ?? tc('cancel')}
          </button>
          <button
            type="button"
            className="btn-primary flex-1"
            onClick={onConfirm}
          >
            {opts?.confirmLabel ?? tc('delete')}
          </button>
        </div>
      </div>
    </div>
  );
}

export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    // No provider in the tree (e.g. public pages) — degrade to the native
    // browser confirm so callers never crash.
    return (message) => Promise.resolve(window.confirm(message));
  }
  return ctx;
}
