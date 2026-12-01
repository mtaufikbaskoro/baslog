import { Suspense } from 'react';
import { requireAdmin } from '@/app/lib/session';
import { db } from '@/src/prisma/db';
import { CategoryTable } from './category-table';

export default function CategoriesPage() {
  return <Suspense fallback={<main className="min-h-screen bg-[#f7f8fa]" aria-label="Memuat kategori" />}><CategoriesContent /></Suspense>;
}

async function CategoriesContent() {
  await requireAdmin();
  const categories = await db.orm.public.Category.orderBy((category) => category.name.asc()).all();
  const linked = await db.orm.public.PostCategory.all();
  const counts = new Map<number, number>();
  for (const item of linked) counts.set(item.categoryId, (counts.get(item.categoryId) ?? 0) + 1);

  return <section className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
    <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div><p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#bd6849]">Ruang admin</p><h1 className="mt-2 font-serif text-3xl tracking-tight sm:text-[34px]">Kategori</h1><p className="mt-2 text-[13px] text-[#858b86]">Kelola kategori dan slug untuk mengelompokkan artikel.</p></div>
      <span className="rounded-full border border-[#e8eaeb] bg-white px-4 py-2 text-xs text-[#777e78]">{categories.length} kategori</span>
    </div>
    <div className="mt-8"><CategoryTable categories={categories.map((category) => ({ ...category, postCount: counts.get(category.id) ?? 0 }))} /></div>
    <p className="mt-8 text-center text-[10px] text-[#a3a8a3]">Baslog Admin · Kategori artikel</p>
  </section>;
}
