import { Suspense } from 'react';
import { requireAdmin } from '@/src/lib/session';
import { db } from '@/src/prisma/db';
import { UserTable } from './user-table';

export default function UsersPage() {
  return <Suspense fallback={<main className="min-h-screen bg-[#f7f8fa]" aria-label="Memuat pengguna" />}><UsersContent /></Suspense>;
}

async function UsersContent() {
  const admin = await requireAdmin();
  const users = (await db.orm.public.User.orderBy((user) => user.createdAt.desc()).all()).filter((account) => account.role !== 'reader');
  return <section className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div><p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#bd6849]">Ruang admin</p><h1 className="mt-2 font-serif text-3xl tracking-tight sm:text-[34px]">Pengguna</h1><p className="mt-2 text-[13px] text-[#858b86]">Kelola akun yang memiliki akses ke workspace Baslog.</p></div>
          <span className="rounded-full border border-[#e8eaeb] bg-white px-4 py-2 text-xs text-[#777e78]">{users.length} pengguna</span>
        </div>
        <div className="mt-8"><UserTable users={users.map(({ id, name, username, email, role, createdAt }) => ({ id, name, username, email, role, createdAt: createdAt.toISOString() }))} currentUserId={admin.id} /></div>
        <p className="mt-8 text-center text-[10px] text-[#a3a8a3]">Baslog Admin · Data pengguna dikelola secara aman</p>
  </section>;
}
