import { ArrowDown, ArrowRight, ArrowUpRight, Bookmark, Clock3, Search, Settings2 } from "lucide-react";
import { io } from "next/cache";
import { Suspense } from "react";
import Link from "next/link";
import FadeImage from "@/components/fade-image";
import { Skeleton } from "@/components/ui/skeleton";
import { db } from "@/src/prisma/db";
import { getSite, getSiteMetadata, getSiteUrl } from "@/src/lib/site";


export async function generateMetadata() {
  return getSiteMetadata(await getSite(), { canonical: "/" });
}

function Photo({
  src,
  className = "",
  priority = false,
  sizes = "(max-width: 1024px) 100vw, 55vw",
  alt = "Foto editorial",
}: {
  src: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
  alt?: string;
}) {
  return (
    <FadeImage
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      quality={75}
      {...(priority ? { preload: true } : { loading: "lazy" })}
      className={`object-cover ${className}`}
    />
  );
}

function HomeSkeleton() {
  return (
    <main className="min-h-screen bg-[#f8f7f4] text-[#272923]" aria-label="Memuat Baslog">
      <div className="h-8 border-b border-[#e9e7e1] bg-[#eeede7]" />
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-12">
        <Skeleton className="h-8 w-24" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-10 w-28 rounded-full" />
          <Skeleton className="h-10 w-10 rounded-full" />
        </div>
      </div>
      <section className="mx-auto grid max-w-7xl gap-10 px-6 pb-16 pt-8 lg:grid-cols-[.86fr_1.14fr] lg:items-center lg:px-12 lg:pb-24 lg:pt-10">
        <div className="order-2 space-y-5 lg:order-1">
          <Skeleton className="h-3 w-44" />
          <Skeleton className="h-16 w-full max-w-lg" />
          <Skeleton className="h-12 w-full max-w-md" />
          <Skeleton className="h-12 w-44 rounded-full" />
        </div>
        <Skeleton className="order-1 min-h-[25rem] w-full rounded-sm sm:min-h-[28rem] lg:order-2 lg:h-127.5 lg:min-h-0" />
      </section>
    </main>
  );
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "long", year: "numeric" }).format(date).toUpperCase();
}

export default function Home() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <BlogContent />
    </Suspense>
  );
}

async function BlogContent() {
  const site = await getSite();
  // Database runtime work can involve unstable values; keep it out of the prerendered shell.
  await io();
  const [featuredPost, latestPosts] = await Promise.all([
    db.orm.public.Post.where((post) => post.isFeatured.eq(true) && post.publishedAt.isNotNull())
      .orderBy((post) => post.publishedAt.desc())
      .first(),
    db.orm.public.Post.where((post) => post.publishedAt.isNotNull())
      .orderBy((post) => post.publishedAt.desc())
      .limit(3)
      .all(),
  ]);
  const assetIds = [...new Set([featuredPost?.coverAssetId, ...latestPosts.map((post) => post.coverAssetId)].filter((id): id is number => id !== null && id !== undefined))];
  const assets = assetIds.length ? await db.orm.public.MediaAsset.where((asset) => asset.id.in(assetIds)).all() : [];
  const assetUrls = new Map(assets.map((asset) => [asset.id, `/api/media/${encodeURIComponent(asset.objectKey)}`]));
  const assetAlts = new Map(assets.map((asset) => [asset.id, asset.altText]));
  const siteUrl = getSiteUrl();
  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: site.name,
    description: site.seo.description,
    inLanguage: 'id-ID',
    ...(siteUrl ? { url: siteUrl.origin } : {}),
  };
  return (
    <main className="min-h-screen bg-[#f8f7f4] text-[#272923]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd).replace(/</g, '\\u003c') }} />
      <div className="border-b border-[#e9e7e1] bg-[#eeede7] px-5 py-2 text-center text-[10px] font-medium uppercase tracking-[.2em] text-[#62645b]">
        {site.announcement} <span className="ml-2">✳</span>
      </div>
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-12">
        <a href="#top" className="font-serif text-2xl font-semibold tracking-tight">{site.name}<span className="text-[#bd6849]">.</span></a>
        <nav className="hidden items-center gap-9 text-xs font-medium text-[#62645b] md:flex">
          <Link className="text-[#272923]" href="/cerita">Cerita</Link><a href="#tentang" className="hover:text-[#bd6849]">Tentang</a>
        </nav>
        <div className="flex items-center gap-2"><Link href="/cerita" className="flex items-center gap-2 rounded-full border border-[#d9d7cf] px-4 py-2.5 text-xs font-medium transition hover:bg-[#eeede7]">Jelajahi <ArrowUpRight size={14} /></Link><a href="/login" aria-label="Masuk admin" title="Masuk admin" className="grid h-10 w-10 place-items-center rounded-full border border-[#d9d7cf] text-[#62645b] transition hover:border-[#bd6849] hover:text-[#bd6849]"><Settings2 size={15} /></a></div>
      </header>

      <section id="top" className="mx-auto grid max-w-7xl gap-10 px-6 pb-16 pt-8 lg:grid-cols-[.86fr_1.14fr] lg:items-center lg:px-12 lg:pb-24 lg:pt-10">
        <div className="order-2 lg:order-1">
          <p className="mb-6 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.22em] text-[#bd6849]"><span className="h-px w-7 bg-[#bd6849]" /> {site.tagline}</p>
          <h1 className="max-w-xl font-serif text-[clamp(3.25rem,7vw,6.3rem)] leading-[.98] tracking-[-.055em]">{site.heroTitle} <em className="font-normal text-[#bd6849]">{site.heroHighlight}</em> {site.heroEnding}</h1>
          <p className="mt-7 max-w-md text-sm leading-7 text-[#77786e]">{site.heroDescription}</p>
          <a href="#artikel" className="mt-9 inline-flex items-center gap-3 rounded-full bg-[#30342d] px-6 py-3.5 text-xs font-medium text-white transition hover:bg-[#bd6849]">{site.heroButton} <ArrowRight size={15} /></a>
          <div className="mt-12 flex items-center gap-3 text-[10px] uppercase tracking-[.16em] text-[#85867d]"><span className="flex -space-x-2"><span className="grid h-7 w-7 place-items-center rounded-full border-2 border-[#f8f7f4] bg-[#d5b7a0] text-[9px] text-white">L</span><span className="grid h-7 w-7 place-items-center rounded-full border-2 border-[#f8f7f4] bg-[#8c9a84] text-[9px] text-white">O</span><span className="grid h-7 w-7 place-items-center rounded-full border-2 border-[#f8f7f4] bg-[#c8876e] text-[9px] text-white">G</span></span> {site.authorNote}</div>
        </div>
        <div className="relative order-1 min-h-[25rem] overflow-hidden rounded-sm sm:min-h-[28rem] lg:order-2 lg:h-127.5 lg:min-h-0">
          {featuredPost?.coverAssetId && assetUrls.has(featuredPost.coverAssetId) ? <Photo src={assetUrls.get(featuredPost.coverAssetId)!} className="absolute inset-0" priority alt={assetAlts.get(featuredPost.coverAssetId) || featuredPost.title} /> : featuredPost?.featuredImage ? <Photo src={`https://images.unsplash.com/${featuredPost.featuredImage}?auto=format&fit=crop&w=1200&q=85`} className="absolute inset-0" priority alt={featuredPost.title} /> : <div className="absolute inset-0 bg-[#d9d8ce]" />}
          <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/15 to-black/20" />
          <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-[#30342d]/85 px-3 py-2 text-[9px] font-semibold uppercase tracking-[.15em] text-white sm:left-6 sm:top-6"><span className="h-1.5 w-1.5 rounded-full bg-[#d49b80]" /> Pilihan editor</div>
          <div className="absolute bottom-5 left-5 right-5 text-white sm:bottom-9 sm:left-9 sm:right-9"><p className="mb-2 inline-flex rounded-full border border-white/20 bg-[#30342d]/75 px-3 py-1.5 text-[9px] font-medium uppercase tracking-[.16em] text-white/90 sm:mb-3">{featuredPost?.publishedAt ? formatDate(featuredPost.publishedAt) : "FEATURED"}</p><h2 className="max-w-lg font-serif text-2xl leading-tight sm:text-4xl">{featuredPost?.title ?? site.featuredEmptyTitle}</h2><p className="mt-2 line-clamp-3 max-w-lg overflow-hidden text-ellipsis text-xs leading-5 text-white/80 sm:mt-3 sm:leading-6">{featuredPost?.excerpt ?? site.featuredEmptyDescription}</p>{featuredPost && <a href={`/cerita/${featuredPost.slug}`} className="mt-3 inline-flex items-center gap-2 text-xs sm:mt-5">Baca cerita <ArrowRight size={14} /></a>}</div>
          <div className="absolute bottom-8 right-8 hidden h-10 w-10 items-center justify-center rounded-full border border-white/50 lg:flex"><ArrowDown size={15} className="text-white" /></div>
        </div>
      </section>

      <section id="artikel" className="border-y border-[#e9e7e1] bg-[#f1f0eb]">
        <div className="mx-auto max-w-7xl px-6 py-16 lg:px-12 lg:py-20">
          <div className="mb-9 flex flex-wrap items-end justify-between gap-5"><div><p className="mb-3 text-[10px] font-semibold uppercase tracking-[.2em] text-[#bd6849]">DARI {site.name.toUpperCase()}</p><h2 className="font-serif text-4xl tracking-tight">{site.articlesHeading}</h2></div><Link href="/cerita" className="flex items-center gap-2 text-xs text-[#62645b] hover:text-[#bd6849]">Semua cerita <ArrowRight size={14} /></Link></div>
          {latestPosts.length ? <div className="grid gap-7 md:grid-cols-3">{latestPosts.map((article) => <article key={article.id} className="group"><a href={`/cerita/${article.slug}`} className="block"><div className="relative mb-5 aspect-[1.42] overflow-hidden bg-[#e9dfd2]">{article.coverAssetId && assetUrls.has(article.coverAssetId) ? <Photo src={assetUrls.get(article.coverAssetId)!} sizes="(max-width: 768px) 100vw, 33vw" className="absolute inset-0 transition duration-500 group-hover:scale-105" alt={assetAlts.get(article.coverAssetId) || article.title} /> : article.featuredImage && <Photo src={`https://images.unsplash.com/${article.featuredImage}?auto=format&fit=crop&w=1200&q=85`} sizes="(max-width: 768px) 100vw, 33vw" className="absolute inset-0 transition duration-500 group-hover:scale-105" alt={article.title} />}<span className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-[#f8f7f4]/90 text-[#353830]"><Bookmark size={15} /></span></div><div className="mb-3 flex items-center gap-2 text-[9px] font-semibold tracking-[.16em] text-[#bd6849]"><span>ARTIKEL</span><span className="text-[#b5b3aa]">·</span><span className="text-[#8b8b81]">{article.publishedAt ? formatDate(article.publishedAt) : ""}</span></div><h3 className="font-serif text-[22px] leading-snug tracking-tight transition group-hover:text-[#bd6849]">{article.title}</h3><p className="mt-2 line-clamp-3 overflow-hidden text-ellipsis text-xs leading-6 text-[#77786e]">{article.excerpt ?? "Baca cerita selengkapnya."}</p><div className="mt-4 flex items-center gap-1.5 text-[10px] text-[#8b8b81]"><Clock3 size={12} />Baslog</div></a></article>)}</div> : <div className="border border-dashed border-[#d9d7cf] px-6 py-12 text-center"><h3 className="font-serif text-2xl">{site.articlesEmptyTitle}</h3><p className="mt-2 text-xs text-[#77786e]">{site.articlesEmptyDescription}</p></div>}
        </div>
      </section>

      <section id="tentang" className="mx-auto grid max-w-7xl gap-10 px-6 py-16 lg:grid-cols-[1fr_1fr] lg:items-center lg:px-12 lg:py-24"><div className="relative h-75 overflow-hidden bg-[#e9dfd2] lg:h-95"><Photo src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=75" sizes="(max-width: 1024px) 100vw, 50vw" className="absolute inset-0" alt={`Suasana ruang editorial ${site.name}`} /></div><div className="lg:pl-12"><p className="mb-4 text-[10px] font-semibold uppercase tracking-[.2em] text-[#bd6849]">{site.aboutEyebrow.toUpperCase()}</p><h2 className="max-w-md font-serif text-4xl leading-tight tracking-tight sm:text-5xl">{site.aboutTitle} <em className="font-normal text-[#bd6849]">{site.aboutHighlight}</em></h2><p className="mt-5 max-w-md text-sm leading-7 text-[#77786e]">{site.aboutDescription}</p><a href="#tentang" className="mt-7 inline-flex items-center gap-2 border-b border-[#bd6849] pb-1 text-xs font-medium">Kenali {site.name} lebih dekat <ArrowRight size={14} /></a></div></section>

      <footer className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-7 text-[10px] text-[#85867d] sm:flex-row sm:items-center sm:justify-between lg:px-12"><a href="#top" className="font-serif text-lg font-semibold text-[#272923]">{site.name}<span className="text-[#bd6849]">.</span></a><span>{site.copyright}</span><Link href="/cerita" className="flex items-center gap-1 hover:text-[#bd6849]"><Search size={12} /> Cari cerita</Link></footer>
    </main>
  );
}
