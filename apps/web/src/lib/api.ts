'use client';

/** Lightweight typed fetch wrapper for the Garage ERP API. */

import { useEffect, useState } from 'react';

export const API_ORIGIN =
  (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_API_URL) || '';

export class ApiError extends Error {
  constructor(public status: number, public body: any, message: string) {
    super(message);
  }
}

const TOKEN_KEY = 'garage_token';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (typeof window === 'undefined') return;
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function api<T = any>(
  path: string,
  init: RequestInit & { json?: unknown } = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  let body = init.body;
  if (init.json !== undefined) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(init.json);
  }
  const res = await fetch(`${API_ORIGIN}/api${path}`, { ...init, headers, body });
  const text = await res.text();
  const data = text ? safeJson(text) : null;
  if (res.status === 401 && typeof window !== 'undefined' && !path.startsWith('/auth/')) {
    setToken(null);
    if (window.location.pathname !== '/login') window.location.href = '/login';
  }
  if (!res.ok) throw new ApiError(res.status, data, (data as any)?.message ?? res.statusText);
  return data as T;
}

function safeJson(t: string) {
  try {
    return JSON.parse(t);
  } catch {
    return t;
  }
}

/** Convenience: prefix relative `/uploads/...` paths with the API origin. */
export function withApi(path?: string | null) {
  if (!path) return '';
  if (/^https?:\/\//.test(path)) return path;
  return API_ORIGIN + path;
}

/**
 * Fetch a binary asset (PDF/image) with the auth header and open it in a new tab.
 * Required for endpoints that need a bearer token; plain `window.open(url)` loses it.
 */
/**
 * Full-screen "Preparing PDF…" overlay shown while an authed file is being
 * fetched. Server-side PDF generation (e.g. the Vehicle Inspection Report) can
 * take a few seconds, so this gives immediate feedback. Returns a function that
 * removes the overlay. Safe to call during SSR (no-op without `document`).
 */
function showFileLoadingOverlay(label = 'Preparing PDF…'): () => void {
  if (typeof document === 'undefined') return () => {};
  const overlay = document.createElement('div');
  overlay.setAttribute('role', 'status');
  overlay.setAttribute('aria-live', 'polite');
  overlay.style.cssText =
    'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.4);';
  const box = document.createElement('div');
  box.style.cssText =
    'display:flex;flex-direction:column;align-items:center;gap:12px;background:#fff;padding:20px 28px;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.2);font-family:system-ui,-apple-system,sans-serif;color:#111;';
  box.innerHTML =
    '<div style="width:28px;height:28px;border:3px solid #e5e7eb;border-top-color:#2563eb;border-radius:50%;animation:authedFileSpin .8s linear infinite;"></div>' +
    `<div style="font-size:14px;">${label}</div>`;
  const style = document.createElement('style');
  style.textContent = '@keyframes authedFileSpin{to{transform:rotate(360deg)}}';
  box.appendChild(style);
  overlay.appendChild(box);
  document.body.appendChild(overlay);
  let removed = false;
  return () => {
    if (removed) return;
    removed = true;
    overlay.remove();
  };
}

/**
 * Fetch an image that requires auth (sensitive categories like CIVIL_ID /
 * REGISTRATION_CARD are excluded from the public /uploads static mount) and
 * return an object URL, since a plain <img src> can't send an Authorization
 * header. Returns null while loading or if `path` is falsy.
 */
export function useAuthedImageUrl(path: string | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!path) {
      setUrl(null);
      return;
    }
    let objectUrl: string | null = null;
    let cancelled = false;
    const token = getToken();
    fetch(`${API_ORIGIN}/api${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
      .then((res) => (res.ok ? res.blob() : Promise.reject(res)))
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setUrl(null);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path]);

  return url;
}

export async function openAuthedFile(path: string): Promise<void> {
  const hideOverlay = showFileLoadingOverlay();
  try {
    const token = getToken();
    const res = await fetch(`${API_ORIGIN}/api${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!res.ok) throw new ApiError(res.status, null, res.statusText);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const win = window.open(url, '_blank', 'noopener');
    if (!win) {
      // Popup blocked — fall back to triggering a download.
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } finally {
    hideOverlay();
  }
}

/**
 * Like openAuthedFile but opens the PDF inside a hidden iframe and triggers the
 * browser's native print dialog — gives the user a single "Print" action that
 * lands directly in their printer / Save as PDF dialog without an extra tab.
 */
export async function printAuthedFile(path: string): Promise<void> {
  const hideOverlay = showFileLoadingOverlay();
  let blob: Blob;
  try {
    const token = getToken();
    const res = await fetch(`${API_ORIGIN}/api${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!res.ok) throw new ApiError(res.status, null, res.statusText);
    blob = await res.blob();
  } catch (e) {
    hideOverlay();
    throw e;
  }
  // Blob is ready — the slow part is done, so drop the overlay before the
  // browser's print dialog opens.
  hideOverlay();
  const url = URL.createObjectURL(blob);

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.src = url;
  document.body.appendChild(iframe);
  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      // Some PDF viewers refuse to print inside an iframe — fall back to opening.
      window.open(url, '_blank', 'noopener');
    }
  };
  // Clean up after enough time for the dialog to appear; the blob URL must
  // outlive the print() call or the viewer fetches an empty document.
  setTimeout(() => {
    iframe.remove();
    URL.revokeObjectURL(url);
  }, 60_000);
}
