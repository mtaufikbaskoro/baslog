import Link from 'next/link';
import { ArrowLeft, Clock3 } from 'lucide-react';
import { io } from 'next/cache';
import { Suspense } from 'react';
import { db } from '@/src/prisma/db';
import { getSite } from '@/src/lib/site';

function formatDate(date: Date) {
  return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }).format(date);
}

export default async function StoriesPage() {
  const site = await getSite();
  return <Suspense fallback={<main className="min-h-screen bg-[#f8f7f4]" aria-label="Memuat cerita" />}><StoriesContent site={site} /></Suspense>;
}

async function StoriesContent({ site }: { site: Awaited<ReturnType<typeof getSite>> }) {
  await io();
  const posts = await db.orm.public.Post.where((post) => post.publishedAt.isNotNull())
    .orderBy((post) => post.publishedAt.desc())
    .all();
  const assetIds = [...new Set(posts.map((post) => post.coverAssetId).filter((id): id is number => id !== null))];
  const assets = assetIds.length ? await db.orm.public.MediaAsset.where((asset) => asset.id.in(assetIds)).all() : [];
  const assetUrls = new Map(assets.map((asset) => [asset.id, `/api/media/${encodeURIComponent(asset.objectKey)}`]));

  return <main className="min-h-screen bg-[#f8f7f4] text-[#272923]">
    <header className="border-b border-[#e9e7e1] bg-[#f8f7f4]"><div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-12"><Link href="/" className="font-serif text-2xl font-semibold tracking-tight">{site.name}<span className="text-[#bd6849]">.</span></Link><Link href="/" className="flex items-center gap-2 text-xs text-[#62645b] transition hover:text-[#bd6849]"><ArrowLeft size={14}/> Kembali ke beranda</Link></div></header>
    <section className="mx-auto max-w-7xl px-6 py-12 lg:px-12 lg:py-16">
      <div className="mb-10 border-b border-[#e9e7e1] pb-8"><p className="mb-3 text-[10px] font-semibold uppercase tracking-[.2em] text-[#bd6849]">ARSIP {site.name.toUpperCase()}</p><h1 className="font-serif text-4xl tracking-tight sm:text-5xl">Semua cerita</h1><p className="mt-3 max-w-xl text-sm leading-6 text-[#77786e]">Kumpulan cerita dan tulisan yang telah diterbitkan.</p></div>
      {posts.length ? <><p className="mb-6 text-xs text-[#85867d]">{posts.length} cerita</p><div className="grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{posts.map((post) => <article key={post.id} className="group"><Link href={`/cerita/${post.slug}`} className="block"><div className="relative mb-5 aspect-[1.42] overflow-hidden bg-[#e9dfd2]">{post.coverAssetId && assetUrls.has(post.coverAssetId) ? <div role="img" aria-label={post.title} className="absolute inset-0 bg-cover bg-center transition duration-500 group-hover:scale-105" style={{ backgroundImage: `url(${assetUrls.get(post.coverAssetId)})` }} /> : post.featuredImage ? <div role="img" aria-label={post.title} className="absolute inset-0 bg-cover bg-center transition duration-500 group-hover:scale-105" style={{ backgroundImage: `url(https://images.unsplash.com/${post.featuredImage}?auto=format&fit=crop&w=1200&q=85)` }} /> : <div className="absolute inset-0 bg-[#e9dfd2]" />}</div><div className="mb-3 flex items-center gap-2 text-[9px] font-semibold tracking-[.16em] text-[#bd6849]"><span>CERITA</span><span className="text-[#b5b3aa]">·</span><time className="text-[#8b8b81]" dateTime={post.publishedAt?.toISOString()}>{post.publishedAt ? formatDate(post.publishedAt) : ''}</time></div><h2 className="font-serif text-[22px] leading-snug tracking-tight transition group-hover:text-[#bd6849]">{post.title}</h2><p className="mt-2 text-xs leading-6 text-[#77786e]">{post.excerpt ?? 'Baca cerita selengkapnya.'}</p><div className="mt-4 flex items-center gap-1.5 text-[10px] text-[#8b8b81]"><Clock3 size={12}/>Baslog</div></Link></article>)}</div></> : <div className="border border-dashed border-[#d9d7cf] px-6 py-16 text-center"><h2 className="font-serif text-2xl">Belum ada cerita yang terbit</h2><p className="mt-2 text-xs text-[#77786e]">Cerita terbaru akan muncul di sini setelah dipublikasikan.</p></div>}
    </section>
    <footer className="border-t border-[#e9e7e1] px-6 py-7 text-center text-[10px] text-[#85867d]">{site.copyright}</footer>
  </main>;
}
