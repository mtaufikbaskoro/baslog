import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { requireAdmin } from '@/src/lib/session';
import { db } from '@/src/prisma/db';
import { AdminBreadcrumb, AdminSidebar, AdminSidebarProvider, MobileSidebarTrigger } from './_components/admin-sidebar';

export const metadata: Metadata = {
  title: 'Admin — Baslog',
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#f7f8fa]" aria-label="Memuat admin" />}>
      <AdminSidebarProvider>
        <Suspense fallback={<aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:block lg:w-62" aria-label="Memuat navigasi admin" />}>
          <AdminNavigation />
        </Suspense>
        <main className="min-h-screen bg-[#f7f8fa] text-[#222722]">
          <div className="lg:pl-62">
            <header className="sticky top-0 z-5 flex h-17 items-center justify-between border-b border-[#e9ebed] bg-white/90 px-5 backdrop-blur sm:px-8 lg:px-10">
              <div className="flex items-center gap-2 text-xs text-[#949a95]">
                <MobileSidebarTrigger />
                <Link href="/" className="font-serif text-lg font-semibold text-[#222722] lg:hidden">Baslog<span className="text-[#bd6849]">.</span></Link>
                <AdminBreadcrumb />
              </div>
              <Link href="/" className="hidden items-center gap-1.5 text-xs text-[#737a75] hover:text-[#bd6849] sm:inline-flex">Lihat situs <ArrowUpRight size={14} /></Link>
            </header>
            {children}
          </div>
        </main>
      </AdminSidebarProvider>
    </Suspense>
  );
}

async function AdminNavigation() {
  const user = await requireAdmin();
  const [posts, allUsers] = await Promise.all([db.orm.public.Post.all(), db.orm.public.User.all()]);
  const users = allUsers.filter((account) => account.role !== 'reader');

  return (
    <AdminSidebar
      postCount={posts.length}
      userCount={users.length}
      userName={user.name || user.email}
    />
  );
}
