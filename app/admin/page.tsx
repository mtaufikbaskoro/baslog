import Link from 'next/link';
import { ArrowUpRight, FileText, Feather, LogOut } from 'lucide-react';
import { Suspense } from 'react';
import { logout } from '@/app/login/actions';
import { requireAdmin } from '@/app/lib/session';
import { db } from '@/src/prisma/db';

export default function AdminPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#f8f7f4]" aria-label="Memuat dashboard" />}>
      <AdminContent />
    </Suspense>
  );
}

async function AdminContent() {
  const user = await requireAdmin();
  const [posts, published] = await Promise.all([
    db.orm.public.Post.all(),
    db.orm.public.Post.where((post) => post.publishedAt.isNotNull()).all(),
  ]);
  return (
    <main className="min-h-screen bg-[#f8f7f4] text-[#272923]">
      <header className="border-b border-[#e9e7e1] bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-12"><Link href="/" className="font-serif text-2xl font-semibold tracking-tight">Baslog<span className="text-[#bd6849]">.</span></Link><form action={logout}><button className="flex items-center gap-2 rounded-full border border-[#e5e3dc] px-4 py-2.5 text-xs font-medium text-[#62645b] hover:border-[#bd6849] hover:text-[#bd6849]"><LogOut size={14} /> Keluar</button></form></div></header>
      <section className="mx-auto max-w-7xl px-6 py-12 lg:px-12 lg:py-16">
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[.2em] text-[#bd6849]">RUANG ADMIN</p><h1 className="font-serif text-4xl tracking-tight">Selamat datang{user.name ? `, ${user.name}` : ''}.</h1><p className="mt-3 text-sm text-[#77786e]">Ringkasan aktivitas dan tulisan Baslog.</p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2"><div className="rounded-2xl border border-[#e9e7e1] bg-white p-6"><div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f4eee8] text-[#bd6849]"><FileText size={17} /></div><p className="mt-5 text-xs text-[#77786e]">Total tulisan</p><p className="mt-1 font-serif text-4xl">{posts.length}</p></div><div className="rounded-2xl border border-[#e9e7e1] bg-white p-6"><div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#edf0e9] text-[#65735d]"><Feather size={17} /></div><p className="mt-5 text-xs text-[#77786e]">Tulisan terbit</p><p className="mt-1 font-serif text-4xl">{published.length}</p></div></div>
        <div className="mt-8 rounded-2xl border border-[#e9e7e1] bg-white p-6 sm:p-8"><h2 className="font-serif text-2xl">Mulai mengelola Baslog</h2><p className="mt-2 max-w-lg text-sm leading-6 text-[#77786e]">Dashboard admin siap digunakan. Pengelolaan tulisan tersedia melalui data artikel yang tersimpan di Baslog.</p><Link href="/" className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#30342d] px-5 py-3 text-xs font-medium text-white hover:bg-[#bd6849]">Lihat situs <ArrowUpRight size={14} /></Link></div>
      </section>
    </main>
  );
}
