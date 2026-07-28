'use client';

/**
 * Lightweight global toast/error banner, replacing native alert() calls which
 * block the UI thread, aren't localized, and can't be styled.
 */

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from 'react';

interface Toast {
  id: number;
  message: string;
  tone: 'error' | 'success';
}

interface ToastContextValue {
  showError: (message: string) => void;
  showSuccess: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((cur) => cur.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (message: string, tone: Toast['tone']) => {
      const id = nextId.current++;
      setToasts((cur) => [...cur, { id, message, tone }]);
      setTimeout(() => dismiss(id), 5000);
    },
    [dismiss],
  );

  const showError = useCallback((message: string) => push(message, 'error'), [push]);
  const showSuccess = useCallback((message: string) => push(message, 'success'), [push]);

  return (
    <ToastContext.Provider value={{ showError, showSuccess }}>
      {children}
      <div className="fixed inset-x-0 top-2 z-[70] flex flex-col items-center gap-2 px-3 sm:top-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="alert"
            className={
              'w-full max-w-sm rounded-lg px-4 py-2.5 text-sm shadow-lg ' +
              (t.tone === 'error'
                ? 'bg-rose-600 text-white'
                : 'bg-emerald-600 text-white')
            }
            onClick={() => dismiss(t.id)}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    // No provider in the tree (e.g. public pages) — degrade to console so
    // callers never crash.
    return {
      showError: (message) => console.error(message),
      showSuccess: () => {},
    };
  }
  return ctx;
}
