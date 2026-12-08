import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Feather } from 'lucide-react';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { LoginForm } from './login-form';
import { getSessionUser } from '@/src/lib/session';
import { safeNext } from '@/src/lib/rate-limit';

export const metadata: Metadata = {
  title: 'Masuk — Baslog',
  robots: { index: false, follow: false },
};

export default function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return (
    <main className="grid min-h-screen bg-[#f8f7f4] text-[#272923] lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-[#30342d] p-12 text-[#f8f7f4] lg:flex lg:flex-col lg:justify-between lg:p-16">
        <Link href="/" className="flex w-fit items-center gap-2 font-serif text-2xl font-semibold">Baslog<span className="text-[#d49b80]">.</span></Link>
        <div className="relative z-10 max-w-lg pb-10"><Feather size={22} className="mb-7 text-[#d49b80]" /><p className="mb-4 text-[10px] font-semibold uppercase tracking-[.22em] text-[#d49b80]">RUANG KREATIFMU</p><h1 className="font-serif text-5xl leading-tight tracking-tight">Setiap cerita punya tempat untuk tumbuh.</h1><p className="mt-5 max-w-sm text-sm leading-7 text-white/60">Kelola tulisan dan cerita Baslog dari satu ruang yang tenang.</p></div>
        <p className="text-[10px] uppercase tracking-[.16em] text-white/40">© 2026 Baslog · Dibuat dengan sepenuh hati</p>
        <div className="absolute -bottom-28 -right-28 h-96 w-96 rounded-full border border-white/10" /><div className="absolute -bottom-12 -right-12 h-64 w-64 rounded-full border border-white/10" />
      </section>
      <section className="flex min-h-screen flex-col px-6 py-8 sm:px-12 lg:px-20">
        <Link href="/" className="flex w-fit items-center gap-2 text-xs text-[#77786e] transition hover:text-[#bd6849]"><ArrowLeft size={14} /> Kembali ke Baslog</Link>
        <div className="mx-auto my-auto w-full max-w-sm py-12">
          <Link href="/" className="mb-12 block font-serif text-2xl font-semibold tracking-tight lg:hidden">Baslog<span className="text-[#bd6849]">.</span></Link>
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[.2em] text-[#bd6849]">SELAMAT DATANG KEMBALI</p>
          <h2 className="font-serif text-4xl tracking-tight">Masuk ke akunmu.</h2>
          <p className="mt-3 text-sm leading-6 text-[#77786e]">Masuk untuk memberi reaksi dan berkomentar, atau mengelola Baslog bila Anda admin.</p>
          <Suspense fallback={<div className="mt-8 h-52 animate-pulse rounded-xl bg-[#eeede7]" />}>
            <LoginContent searchParams={searchParams} />
          </Suspense>
          <p className="mt-7 text-center text-[11px] leading-5 text-[#96958b]">Akses dashboard admin hanya tersedia untuk akun yang dibuat oleh pemilik situs.</p>
        </div>
        <p className="text-center text-[10px] text-[#96958b]">© 2026 Baslog</p>
      </section>
    </main>
  );
}

async function LoginContent({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next, '');
  const user = await getSessionUser();
  if (user) redirect(user.role === 'admin' ? next || '/admin' : next || '/');
  return <LoginForm next={next || undefined} />;
}
