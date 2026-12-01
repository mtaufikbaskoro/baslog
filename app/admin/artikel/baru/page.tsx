import Link from 'next/link';
import { ArticleEditor } from '../article-editor';
import { db } from '@/src/prisma/db';
import { Suspense } from 'react';
import { io } from 'next/cache';

export default function NewArticlePage() {
  return <Suspense fallback={<main className="min-h-screen" aria-label="Memuat editor artikel" />}><NewArticleContent /></Suspense>;
}

async function NewArticleContent() {
  await io();
  const categories = await db.orm.public.Category.orderBy((category) => category.name.asc()).all();
  return <section className="mx-auto max-w-4xl px-5 py-8 sm:px-8"><Link href="/admin/artikel" className="text-xs text-[#858b86]">← Kembali ke artikel</Link><h1 className="mb-6 mt-3 font-serif text-3xl">Tulis artikel</h1><ArticleEditor article={null} assets={[]} cover={null} categories={categories.map(({ id, name }) => ({ id, name }))} selectedCategoryIds={[]} /></section>;
}
