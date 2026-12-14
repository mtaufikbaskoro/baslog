import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { io } from 'next/cache';
import { Suspense } from 'react';
import { db } from '@/src/prisma/db';
import { getSite, getSiteUrl, resolveSiteUrl } from '@/src/lib/site';
import { Skeleton } from '@/components/ui/skeleton';
import StoriesList from './stories-list';

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  const title = `Cerita — ${site.name}`;
  const description = `Kumpulan cerita dan tulisan yang telah diterbitkan di ${site.name}.`;

  return {
    metadataBase: getSiteUrl(),
    title,
    description,
    alternates: { canonical: '/cerita' },
    openGraph: {
      title,
      description,
      url: '/cerita',
      siteName: site.name,
      type: 'website',
      locale: 'id_ID',
      ...(site.seo.ogImage ? { images: [site.seo.ogImage] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(site.seo.ogImage ? { images: [site.seo.ogImage] } : {}),
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
  };
}

function StoriesSkeleton() {
  return (
    <main className="min-h-screen bg-[#f8f7f4] text-[#272923]" aria-label="Memuat cerita">
      <div className="border-b border-[#e9e7e1] bg-[#f8f7f4]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-12">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
      <section className="mx-auto max-w-7xl px-6 py-12 lg:px-12 lg:py-16">
        <div className="mb-10 border-b border-[#e9e7e1] pb-8 space-y-3">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-12 w-56" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <div className="grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="space-y-3">
              <Skeleton className="aspect-[1.42] w-full rounded-none" />
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-6 w-4/5" />
              <Skeleton className="h-12 w-full" />
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

export default async function StoriesPage() {
  const site = await getSite();
  return <Suspense fallback={<StoriesSkeleton />}><StoriesContent site={site} /></Suspense>;
}

async function StoriesContent({ site }: { site: Awaited<ReturnType<typeof getSite>> }) {
  await io();
  const posts = await db.orm.public.Post.where((post) => post.publishedAt.isNotNull())
    .orderBy((post) => post.publishedAt.desc())
    .all();
  const [categoryLinks, categories] = await Promise.all([
    posts.length ? db.orm.public.PostCategory.where((link) => link.postId.in(posts.map((post) => post.id))).all() : Promise.resolve([]),
    db.orm.public.Category.orderBy((category) => category.name.asc()).all(),
  ]);
  const assetIds = [...new Set(posts.map((post) => post.coverAssetId).filter((id): id is number => id !== null))];
  const assets = assetIds.length ? await db.orm.public.MediaAsset.where((asset) => asset.id.in(assetIds)).all() : [];
  const assetUrls = new Map(assets.map((asset) => [asset.id, `/api/media/${encodeURIComponent(asset.objectKey)}`]));
  const assetAlts = new Map(assets.map((asset) => [asset.id, asset.altText ?? '']));
  const siteUrl = getSiteUrl();
  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `Semua cerita — ${site.name}`,
    description: `Kumpulan cerita dan tulisan yang telah diterbitkan di ${site.name}.`,
    inLanguage: 'id-ID',
    ...(siteUrl ? { url: resolveSiteUrl('/cerita', siteUrl) } : {}),
  };

  return <main className="min-h-screen bg-[#f8f7f4] text-[#272923]">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd).replace(/</g, '\\u003c') }} />
    <header className="border-b border-[#e9e7e1] bg-[#f8f7f4]"><div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-12"><Link href="/" className="font-serif text-2xl font-semibold tracking-tight">{site.name}<span className="text-[#bd6849]">.</span></Link><Link href="/" className="flex items-center gap-2 text-xs text-[#62645b] transition hover:text-[#bd6849]"><ArrowLeft size={14}/> Kembali ke beranda</Link></div></header>
    <section className="mx-auto max-w-7xl px-6 py-12 lg:px-12 lg:py-16">
      <div className="mb-10 border-b border-[#e9e7e1] pb-8"><p className="mb-3 text-[10px] font-semibold uppercase tracking-[.2em] text-[#bd6849]">ARSIP {site.name.toUpperCase()}</p><h1 className="font-serif text-4xl tracking-tight sm:text-5xl">Semua cerita</h1><p className="mt-3 max-w-xl text-sm leading-6 text-[#77786e]">Kumpulan cerita dan tulisan yang telah diterbitkan.</p></div>
      <StoriesList posts={posts.map((post) => ({ ...post, publishedAt: post.publishedAt?.toISOString() ?? null, categoryIds: categoryLinks.filter((link) => link.postId === post.id).map((link) => link.categoryId) }))} categories={categories.map(({ id, name }) => ({ id, name }))} assetUrls={Object.fromEntries(assetUrls)} assetAlts={Object.fromEntries(assetAlts)} />
    </section>
    <footer className="border-t border-[#e9e7e1] px-6 py-7 text-center text-[10px] text-[#85867d]">{site.copyright}</footer>
  </main>;
}
