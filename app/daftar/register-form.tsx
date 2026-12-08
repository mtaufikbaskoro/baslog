'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { ArrowRight, LockKeyhole, Mail, User } from 'lucide-react';
import { Turnstile } from '@/components/turnstile';
import { register } from './actions';

type Values = { name: string; email: string; password: string };
const box = 'flex items-center gap-3 rounded-xl border border-[#e5e3dc] bg-white px-4 focus-within:border-[#bd6849]';
const label = 'mb-2 block text-xs font-medium text-[#505149]';
const fieldError = 'mt-1.5 text-xs text-red-700';

export function RegisterForm({ next }: { next?: string }) {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [reset, setReset] = useState(0);
  const [error, setError] = useState('');
  const { register: field, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ defaultValues: { name: '', email: '', password: '' } });

  const onSubmit = handleSubmit(async (values) => {
    setError('');
    try {
      const result = await register({ ...values, turnstileToken: token ?? '' });
      if (result.success) {
        router.replace(next || '/');
        router.refresh();
        return;
      }
      setError(result.message);
    } catch {
      setError('Terjadi kendala saat mendaftar. Silakan coba lagi.');
    }
    setReset((value) => value + 1);
  });

  return (
    <form onSubmit={onSubmit} className="mt-8 space-y-5" noValidate>
      <div>
        <label htmlFor="name" className={label}>Nama tampilan</label>
        <div className={box}><User size={16} className="shrink-0 text-[#96958b]" />
          <input id="name" autoComplete="nickname" placeholder="Nama yang tampil di komentar" aria-invalid={!!errors.name} className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#b1b0a8]" {...field('name', { required: 'Nama tampilan wajib diisi.', minLength: { value: 2, message: 'Minimal 2 karakter.' }, maxLength: { value: 40, message: 'Maksimal 40 karakter.' } })} />
        </div>
        {errors.name && <p role="alert" className={fieldError}>{errors.name.message}</p>}
      </div>
      <div>
        <label htmlFor="email" className={label}>Alamat email</label>
        <div className={box}><Mail size={16} className="shrink-0 text-[#96958b]" />
          <input id="email" type="email" autoComplete="username" placeholder="nama@email.com" aria-invalid={!!errors.email} className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#b1b0a8]" {...field('email', { required: 'Email wajib diisi.', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Masukkan alamat email yang valid.' } })} />
        </div>
        {errors.email && <p role="alert" className={fieldError}>{errors.email.message}</p>}
      </div>
      <div>
        <label htmlFor="password" className={label}>Kata sandi</label>
        <div className={box}><LockKeyhole size={16} className="shrink-0 text-[#96958b]" />
          <input id="password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none" {...field('password', { required: 'Kata sandi wajib diisi.', minLength: { value: 12, message: 'Kata sandi minimal 12 karakter.' } })} />
        </div>
        {errors.password ? <p role="alert" className={fieldError}>{errors.password.message}</p> : <p className="mt-1.5 text-[11px] text-[#96958b]">Minimal 12 karakter.</p>}
      </div>
      <Turnstile onToken={setToken} resetSignal={reset} />
      {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-xs text-red-700">{error}</p>}
      <button disabled={isSubmitting || !token} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#30342d] text-sm font-medium text-white transition hover:bg-[#bd6849] disabled:cursor-not-allowed disabled:opacity-60">
        {isSubmitting ? 'Mendaftarkan…' : <>Daftar <ArrowRight size={16} /></>}
      </button>
      <p className="text-center text-xs text-[#77786e]">Sudah punya akun? <Link href={next ? `/login?next=${encodeURIComponent(next)}` : '/login'} className="text-[#8b5e49] underline decoration-[#bd6849] underline-offset-2 hover:text-[#bd6849]">Masuk</Link></p>
    </form>
  );
}
