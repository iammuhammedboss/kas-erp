'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { AppShell } from '@/components/app-shell';
import { UnsavedChangesProvider } from '@/lib/unsaved-changes';
import { ToastProvider } from '@/lib/toast';
import { ConfirmProvider } from '@/lib/confirm';

interface Me {
  id: string;
  email: string;
  role: string;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    api<Me>('/auth/me')
      .then(setMe)
      .catch(() => {
        setError(true);
        router.replace('/login');
      });
  }, [router]);

  if (error) return null;
  if (!me) {
    return (
      <div className="grid min-h-screen place-items-center text-gray-400">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <ToastProvider>
      <ConfirmProvider>
        <UnsavedChangesProvider>
          <AppShell user={me}>{children}</AppShell>
        </UnsavedChangesProvider>
      </ConfirmProvider>
    </ToastProvider>
  );
}
