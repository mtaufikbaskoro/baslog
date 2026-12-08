'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, LockKeyhole, Mail } from 'lucide-react';
import { Turnstile } from '@/components/turnstile';
import { login } from './actions';

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(login, undefined);
  const [token, setToken] = useState<string | null>(null);
  return (
    <form action={action} className="mt-8 space-y-5">
      {next && <input type="hidden" name="next" value={next} />}
      <input type="hidden" name="turnstileToken" value={token ?? ''} />
      <div>
        <label htmlFor="email" className="mb-2 block text-xs font-medium text-[#505149]">Alamat email</label>
        <div className="flex items-center gap-3 rounded-xl border border-[#e5e3dc] bg-white px-4 focus-within:border-[#bd6849]">
          <Mail size={16} className="shrink-0 text-[#96958b]" />
          <input id="email" name="email" type="email" autoComplete="username" required placeholder="nama@email.com" className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#b1b0a8]" />
        </div>
      </div>
      <div>
        <label htmlFor="password" className="mb-2 block text-xs font-medium text-[#505149]">Kata sandi</label>
        <div className="flex items-center gap-3 rounded-xl border border-[#e5e3dc] bg-white px-4 focus-within:border-[#bd6849]">
          <LockKeyhole size={16} className="shrink-0 text-[#96958b]" />
          <input id="password" name="password" type="password" autoComplete="current-password" required className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none" />
        </div>
      </div>
      <Turnstile onToken={setToken} resetSignal={state?.nonce ?? 0} />
      {state?.error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-xs text-red-700">{state.error}</p>}
      <button disabled={pending || !token} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#30342d] text-sm font-medium text-white transition hover:bg-[#bd6849] disabled:cursor-not-allowed disabled:opacity-60">
        {pending ? 'Memeriksa…' : <>Masuk <ArrowRight size={16} /></>}
      </button>
      <p className="text-center text-xs text-[#77786e]">Belum punya akun? <Link href={next ? `/daftar?next=${encodeURIComponent(next)}` : '/daftar'} className="text-[#8b5e49] underline decoration-[#bd6849] underline-offset-2 hover:text-[#bd6849]">Daftar</Link></p>
    </form>
  );
}
