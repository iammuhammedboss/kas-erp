'use client';

/**
 * Lightweight global "dirty form" guard.
 *
 * A page that has unsaved edits calls `setDirty(true)`. The provider then:
 *   - warns on browser tab close / refresh via a `beforeunload` listener, and
 *   - lets navigation triggers (Back / Home buttons, form Cancel) route their
 *     intent through `confirmLeave(action)` so a styled in-app modal asks the
 *     user before leaving.
 *
 * The easiest opt-in for a form is `useDirtyOnChange(values)`: pass the current
 * tracked form values and it marks the page dirty once they differ from their
 * initial snapshot, automatically resetting on unmount.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useTranslations } from 'next-intl';

interface UnsavedChangesContextValue {
  dirty: boolean;
  setDirty: (dirty: boolean) => void;
  /**
   * Run `action` immediately when clean, otherwise show the confirm modal and
   * only run it once the user chooses to leave.
   */
  confirmLeave: (action: () => void) => void;
}

const UnsavedChangesContext = createContext<UnsavedChangesContextValue | null>(
  null,
);

export function UnsavedChangesProvider({ children }: { children: ReactNode }) {
  const [dirty, setDirtyState] = useState(false);
  // Pending navigation action, captured while the confirm modal is open.
  const pendingAction = useRef<(() => void) | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const setDirty = useCallback((value: boolean) => {
    setDirtyState(value);
  }, []);

  // Warn on tab close / refresh while there are unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      // Legacy browsers require returnValue to be set.
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const confirmLeave = useCallback(
    (action: () => void) => {
      if (!dirty) {
        action();
        return;
      }
      pendingAction.current = action;
      setConfirmOpen(true);
    },
    [dirty],
  );

  const handleConfirm = useCallback(() => {
    const action = pendingAction.current;
    pendingAction.current = null;
    setConfirmOpen(false);
    // Clear dirty before navigating so the next page starts clean.
    setDirtyState(false);
    action?.();
  }, []);

  const handleCancel = useCallback(() => {
    pendingAction.current = null;
    setConfirmOpen(false);
  }, []);

  return (
    <UnsavedChangesContext.Provider value={{ dirty, setDirty, confirmLeave }}>
      {children}
      {confirmOpen && (
        <LeaveConfirmModal onConfirm={handleConfirm} onCancel={handleCancel} />
      )}
    </UnsavedChangesContext.Provider>
  );
}

function LeaveConfirmModal({
  onConfirm,
  onCancel,
}: {
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const t = useTranslations('unsaved');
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
        <h2 className="text-lg font-semibold text-gray-800">{t('title')}</h2>
        <p className="mt-2 text-sm text-gray-600">{t('body')}</p>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            className="btn-secondary flex-1"
            onClick={onCancel}
            autoFocus
          >
            {t('stay')}
          </button>
          <button
            type="button"
            className="btn-primary flex-1"
            onClick={onConfirm}
          >
            {t('leave')}
          </button>
        </div>
      </div>
    </div>
  );
}

export function useUnsavedChanges(): UnsavedChangesContextValue {
  const ctx = useContext(UnsavedChangesContext);
  if (!ctx) {
    // No provider in the tree (e.g. public pages) — degrade gracefully to a
    // no-op guard so callers never crash.
    return {
      dirty: false,
      setDirty: () => {},
      confirmLeave: (action) => action(),
    };
  }
  return ctx;
}

/**
 * Returns a `confirmLeave(action)` helper that gates `action` behind the
 * unsaved-changes modal when the page is dirty. Use it to wrap navigation
 * intents such as `history.back()`.
 */
export function useConfirmLeave(): (action: () => void) => void {
  return useUnsavedChanges().confirmLeave;
}

/**
 * Opt-in dirty tracking for a form. Marks the page dirty as soon as any tracked
 * value differs from the snapshot taken on first render. Call `reset()` after a
 * successful save (the page usually navigates away, but this keeps the guard
 * honest if it doesn't). Dirty state is cleared automatically on unmount.
 *
 * For edit forms that load asynchronously, pass `null` (or `undefined`) while
 * the data is still loading and the real values once prefilled — the baseline
 * snapshot is taken from the first non-null value, so the empty→loaded
 * transition is never mistaken for a user edit.
 */
export function useDirtyOnChange(values: unknown): { reset: () => void } {
  const { setDirty } = useUnsavedChanges();
  const initial = useRef<string | null>(null);
  const serialized = safeStringify(values);

  useEffect(() => {
    // Don't baseline (or track) until we have a meaningful value.
    if (values === null || values === undefined) return;
    // Capture the first non-trivial snapshot once.
    if (initial.current === null) {
      initial.current = serialized;
      return;
    }
    setDirty(serialized !== initial.current);
  }, [serialized, values, setDirty]);

  // Always clear dirty when the form unmounts.
  useEffect(() => {
    return () => setDirty(false);
  }, [setDirty]);

  const reset = useCallback(() => {
    initial.current = safeStringify(values);
    setDirty(false);
  }, [values, setDirty]);

  return { reset };
}

function safeStringify(value: unknown): string {
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}
