import type { ReactNode } from 'react';

export function Alert({ variant = 'default', children }: { variant?: 'default' | 'success' | 'destructive'; children: ReactNode }) {
  const styles = variant === 'success'
    ? 'border-[#cfe3d0] bg-[#f2f8f2] text-[#426b46]'
    : variant === 'destructive' ? 'border-[#f0ceca] bg-[#fff5f4] text-[#9b4038]' : 'border-[#e5e7e4] bg-white text-[#555b55]';

  return <div role="alert" aria-live="polite" className={`rounded-lg border px-4 py-3 text-sm ${styles}`}>{children}</div>;
}

export function AlertTitle({ children }: { children: ReactNode }) {
  return <p className="font-semibold">{children}</p>;
}

export function AlertDescription({ children }: { children: ReactNode }) {
  return <p className="mt-1 text-xs leading-5 opacity-90">{children}</p>;
}
