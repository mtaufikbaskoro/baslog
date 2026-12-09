import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/src/prisma/db';
import { io } from 'next/cache';
import { Suspense } from 'react';
import { ArticleEditor } from '../article-editor';

export default function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<section className="mx-auto max-w-4xl animate-pulse px-5 py-8 sm:px-8" aria-label="Memuat editor artikel"><div className="h-4 w-32 rounded bg-[#e8eaeb]" /><div className="mt-6 h-10 w-64 rounded bg-[#e8eaeb]" /><div className="mt-8 h-96 rounded-xl border border-[#e8eaeb] bg-white" /></section>}>
    <EditArticleContent params={params} />
  </Suspense>;
}

async function EditArticleContent({ params }: { params: Promise<{ id: string }> }) {
  await io();
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1) notFound();
  const [article, assets, categories, categoryLinks] = await Promise.all([db.orm.public.Post.where({ id }).first(), db.orm.public.MediaAsset.where((asset) => asset.postId.eq(id)).all(), db.orm.public.Category.orderBy((category) => category.name.asc()).all(), db.orm.public.PostCategory.where({ postId: id }).all()]);
  if (!article) notFound();
  const cover = article.coverAssetId !== null ? await db.orm.public.MediaAsset.where({ id: article.coverAssetId }).first() : null;
  return <section className="mx-auto max-w-4xl px-5 py-8 sm:px-8"><Link href="/admin/artikel" className="text-xs text-[#858b86]">← Kembali ke artikel</Link><h1 className="mb-6 mt-3 font-serif text-3xl">Edit artikel</h1><ArticleEditor key={`${article.id}:${article.updatedAt.toISOString()}`} article={{ ...article, content: article.content as unknown }} assets={assets} cover={cover} categories={categories.map(({ id, name }) => ({ id, name }))} selectedCategoryIds={categoryLinks.map(({ categoryId }) => categoryId)} /></section>;
}
