'use client';

import { useActionState } from 'react';
import { ArrowRight, LockKeyhole, Mail } from 'lucide-react';
import { login } from './actions';

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="mt-8 space-y-5">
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
      {state?.error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-xs text-red-700">{state.error}</p>}
      <button disabled={pending} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#30342d] text-sm font-medium text-white transition hover:bg-[#bd6849] disabled:cursor-wait disabled:opacity-60">
        {pending ? 'Memeriksa…' : <>Masuk ke dashboard <ArrowRight size={16} /></>}
      </button>
    </form>
  );
}
