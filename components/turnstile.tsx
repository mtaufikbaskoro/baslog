'use client';

import { useEffect, useRef, useState } from 'react';

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id?: string) => void;
  remove: (id?: string) => void;
};
declare global {
  interface Window { turnstile?: TurnstileApi }
}

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let scriptPromise: Promise<void> | null = null;

function loadScript() {
  if (window.turnstile) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => { scriptPromise = null; reject(new Error('turnstile')); };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/** Widget Turnstile mode invisible. `resetSignal` berubah => token lama dibuang dan tantangan diulang. */
export function Turnstile({ onToken, resetSignal = 0 }: { onToken: (token: string | null) => void; resetSignal?: number }) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const callback = useRef(onToken);
  const [failed, setFailed] = useState(false);
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  useEffect(() => { callback.current = onToken; });

  useEffect(() => {
    if (!siteKey || !container.current) return;
    let cancelled = false;
    loadScript().then(() => {
      if (cancelled || !container.current || !window.turnstile) return;
      setFailed(false);
      widgetId.current = window.turnstile.render(container.current, {
        sitekey: siteKey,
        theme: 'light',
        callback: (token: string) => {
          setFailed(false);
          callback.current(token);
        },
        'expired-callback': () => callback.current(null),
        'error-callback': () => {
          setFailed(true);
          callback.current(null);
        },
      });
    }).catch(() => {
      if (!cancelled) setFailed(true);
      callback.current(null);
    });
    return () => {
      cancelled = true;
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
      widgetId.current = undefined;
    };
  }, [siteKey]);

  useEffect(() => {
    if (resetSignal === 0 || !widgetId.current) return;
    callback.current(null);
    window.turnstile?.reset(widgetId.current);
  }, [resetSignal]);

  if (!siteKey) {
    return <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-xs text-red-700">Verifikasi keamanan belum dikonfigurasi.</p>;
  }
  return (
    <>
      <div ref={container} className="!mt-0 h-0 overflow-hidden" aria-hidden="true" />
      <p className="text-[11px] leading-4 text-[#96958b]">
        Dilindungi oleh Cloudflare Turnstile (
        <a
          href="https://www.cloudflare.com/turnstile-privacy-policy/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#8b5e49] underline decoration-[#bd6849] underline-offset-2 hover:text-[#bd6849]"
        >
          Privasi Turnstile
        </a>
        ).
      </p>
      {failed && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-xs text-red-700">
          Verifikasi keamanan gagal dimuat. Pastikan pemblokir iklan tidak memblokir Cloudflare lalu muat ulang halaman.
        </p>
      )}
    </>
  );
}
