'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { api, setToken } from '@/lib/api';
import { LocaleSwitch } from '@/components/locale-switch';
import { IconEye, IconEyeOff } from '@/components/icons';

export default function LoginPage() {
  const t = useTranslations('auth');
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api<{ token: string }>('/auth/login', {
        method: 'POST',
        json: { email, password },
      });
      setToken(res.token);
      router.replace('/dashboard');
    } catch {
      setError(t('errorInvalid'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-brand-50 via-white to-brand-100 p-4">
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center">
        <div className="card w-full">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-brand-700">KAS ERP</h1>
              <p className="text-xs text-gray-500">{t('signIn')}</p>
            </div>
            <LocaleSwitch />
          </div>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="label" htmlFor="email">{t('email')}</label>
              <input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="password">{t('password')}</label>
              <div className="relative">
                <input
                  id="password"
                  type={show ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  minLength={6}
                  className="input pr-12"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  aria-label={show ? t('hidePassword') : t('showPassword')}
                  onClick={() => setShow((s) => !s)}
                  className="absolute inset-y-0 end-0 grid w-10 place-items-center text-gray-500"
                >
                  {show ? <IconEyeOff /> : <IconEye />}
                </button>
              </div>
            </div>
            {error && (
              <p className="rounded-lg bg-rose-50 p-2 text-sm text-rose-700" role="alert">
                {error}
              </p>
            )}
            <button className="btn-primary w-full" disabled={loading}>
              {loading ? <span className="spinner" /> : t('submit')}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
