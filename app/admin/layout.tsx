import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ArrowUpRight, FileText, FolderOpen, LayoutDashboard, LogOut, MessageSquare, Settings2, Users } from 'lucide-react';
import { logout } from '@/app/login/actions';
import { requireAdmin } from '@/src/lib/session';
import { db } from '@/src/prisma/db';
import NavigationLoading from './navigation-loading';

export const metadata: Metadata = {
  title: 'Admin — Baslog',
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <>
    <Suspense fallback={<main className="min-h-screen bg-[#f7f8fa]" aria-label="Memuat navigasi admin" />}>
      <AdminNavigation />
    </Suspense>
    <main className="min-h-screen bg-[#f7f8fa] text-[#222722]">
      <div className="lg:pl-62">
        <header className="sticky top-0 z-5 flex h-17 items-center justify-between border-b border-[#e9ebed] bg-white/90 px-5 backdrop-blur sm:px-8 lg:px-10">
          <div className="flex items-center gap-2 text-xs text-[#949a95]"><Link href="/" className="font-serif text-lg font-semibold text-[#222722] lg:hidden">Baslog<span className="text-[#bd6849]">.</span></Link><span className="hidden lg:inline">Workspace</span><span className="hidden lg:inline">/</span><span className="font-medium text-[#353a35]">Admin</span></div>
          <Link href="/" className="hidden items-center gap-1.5 text-xs text-[#737a75] hover:text-[#bd6849] sm:inline-flex">Lihat situs <ArrowUpRight size={14} /></Link>
        </header>
        {children}
      </div>
    </main>
  </>;
}

async function AdminNavigation() {
  const user = await requireAdmin();
  const [posts, allUsers] = await Promise.all([db.orm.public.Post.all(), db.orm.public.User.all()]);
  const users = allUsers.filter((account) => account.role !== 'reader');

  return <>
    <aside className="fixed inset-y-0 left-0 z-10 hidden w-62 flex-col border-r border-[#e9ebed] bg-white px-5 py-7 lg:flex">
      <Link href="/" className="px-3 font-serif text-2xl font-semibold tracking-tight">Baslog<span className="text-[#bd6849]">.</span></Link>
      <p className="mb-3 mt-12 px-3 text-[10px] font-semibold uppercase tracking-[.18em] text-[#a1a6a2]">Workspace</p>
      <nav className="space-y-1 text-[13px]">
        <Link href="/admin" prefetch={false} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[#737a75] hover:bg-[#f7f8f6]"><LayoutDashboard size={16} /> Dashboard <NavigationLoading /></Link>
        <Link href="/admin/artikel" prefetch={false} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[#737a75] hover:bg-[#f7f8f6]"><FileText size={16} /> Artikel <span className="ml-auto rounded-md bg-[#f1f2f0] px-2 py-0.5 text-[10px]">{posts.length}</span><NavigationLoading /></Link>
        <Link href="/admin/kategori" prefetch={false} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[#737a75] hover:bg-[#f7f8f6]"><FolderOpen size={16} /> Kategori <NavigationLoading /></Link>
        <Link href="/admin/komentar" prefetch={false} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[#737a75] hover:bg-[#f7f8f6]"><MessageSquare size={16} /> Komentar <NavigationLoading /></Link>
        <Link href="/admin/pengguna" prefetch={false} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[#737a75] hover:bg-[#f7f8f6]"><Users size={16} /> Pengguna <span className="ml-auto rounded-md bg-[#f1f2f0] px-2 py-0.5 text-[10px]">{users.length}</span><NavigationLoading /></Link>
      </nav>
      <p className="mb-3 mt-10 px-3 text-[10px] font-semibold uppercase tracking-[.18em] text-[#a1a6a2]">Preferensi</p>
        <Link href="/admin/pengaturan" prefetch={false} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-[#737a75] hover:bg-[#f7f8f6]"><Settings2 size={16} /> Pengaturan <NavigationLoading /></Link>
      <div className="mt-auto rounded-xl bg-[#f7f6f2] p-4"><p className="text-xs font-semibold">Ruang menulis Anda</p><p className="mt-1 text-[11px] leading-5 text-[#858981]">Simpan ide, tulis cerita, dan bagikan kepada dunia.</p><Link href="/" className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#ad6245]">Lihat situs <ArrowUpRight size={12} /></Link></div>
      <div className="mt-5 flex items-center justify-between border-t border-[#eceeeb] pt-4"><div className="min-w-0"><p className="truncate text-xs font-medium">{user.name || user.email}</p><p className="mt-0.5 text-[10px] text-[#929791]">Administrator</p></div><form action={logout}><button aria-label="Keluar" className="rounded-md p-2 text-[#878d88] hover:bg-[#f4f5f3] hover:text-[#bd6849]"><LogOut size={15} /></button></form></div>
    </aside>
  </>;
}
