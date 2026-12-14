import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { io } from 'next/cache';
import { Suspense } from 'react';
import { Fragment } from 'react';
import FadeImage from '@/components/fade-image';
import { Skeleton } from '@/components/ui/skeleton';
import { db } from '@/src/prisma/db';
import { getSite, getSiteUrl, resolveSiteUrl } from '@/src/lib/site';
import ReactionControls from './reaction-controls';
import { CommentSection } from './comment-section';
import { AccountMenu } from '@/components/account-menu';
import LoadingArticle from './loading';

type ResolvedCoverImage = {
  url: string;
  width?: number | null;
  height?: number | null;
  alt?: string | null;
};

async function resolvePostCoverImage(coverAssetId: number | null, featuredImage: string | null, fallback?: string): Promise<ResolvedCoverImage | undefined> {
  if (coverAssetId) {
    const asset = await db.orm.public.MediaAsset.where({ id: coverAssetId }).first();
    if (asset) {
      return {
        url: `/api/media/${encodeURIComponent(asset.objectKey)}`,
        width: asset.width,
        height: asset.height,
        alt: asset.altText,
      };
    }
  }
  if (featuredImage) {
    return {
      url: `https://images.unsplash.com/${featuredImage}?auto=format&fit=crop&w=1200&q=85`,
      width: 1200,
      height: 800,
    };
  }
  return fallback ? { url: fallback } : undefined;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  await io();
  const { slug } = await params;
  const [site, post] = await Promise.all([
    getSite(),
    db.orm.public.Post.where({ slug }).first(),
  ]);

  if (!post?.publishedAt) {
    return {
      title: `Cerita tidak ditemukan — ${site.name}`,
      robots: { index: false, follow: false },
    };
  }

  const canonical = `/cerita/${encodeURIComponent(post.slug)}`;
  const title = `${post.title} — ${site.name}`;
  const description = post.excerpt?.trim() || site.seo.description;
  const image = await resolvePostCoverImage(post.coverAssetId, post.featuredImage, site.seo.ogImage);

  return {
    metadataBase: getSiteUrl(),
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: site.name,
      type: 'article',
      locale: 'id_ID',
      publishedTime: post.publishedAt.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      ...(image
        ? {
            images: [
              {
                url: image.url,
                alt: image.alt || post.title,
                ...(image.width && image.height ? { width: image.width, height: image.height } : {}),
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(image ? { images: [image.url] } : {}),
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

type ContentNode = { type: string; text?: string; attrs?: Record<string, unknown>; content?: ContentNode[] };

function renderNode(node: ContentNode, index: number, fallbackAlt: string): React.ReactNode {
  const children = node.content?.map((child, childIndex) => <Fragment key={childIndex}>{renderNode(child, childIndex, fallbackAlt)}</Fragment>);
  switch (node.type) {
    case 'doc': return <div key={index}>{children}</div>;
    case 'paragraph': return <p key={index} className="my-6">{children?.length ? children : <br />}</p>;
    case 'text': {
      let text: React.ReactNode = node.text ?? '';
      const marks = (node as ContentNode & { marks?: { type: string; attrs?: Record<string, unknown> }[] }).marks ?? [];
      for (const mark of marks) {
        if (mark.type === 'bold') text = <strong>{text}</strong>;
        else if (mark.type === 'italic') text = <em>{text}</em>;
        else if (mark.type === 'strike') text = <s>{text}</s>;
        else if (mark.type === 'code') text = <code>{text}</code>;
        else if (mark.type === 'underline') text = <u>{text}</u>;
        else if (mark.type === 'link' && typeof mark.attrs?.href === 'string') {
          try {
            const url = new URL(mark.attrs.href);
            if (url.protocol === 'https:' || url.protocol === 'http:' || url.protocol === 'mailto:' || url.protocol === 'tel:') text = <a href={url.toString()} target={url.protocol === 'http:' || url.protocol === 'https:' ? '_blank' : undefined} rel="nofollow noopener noreferrer" className="relative z-10 inline text-[#8b5e49] underline decoration-[#bd6849] underline-offset-2 hover:text-[#bd6849]">{text}</a>;
          } catch { /* Invalid links are rendered as plain text. */ }
        }
      }
      return text;
    }
    case 'heading': { const level = Number(node.attrs?.level); return level === 1 ? <h2 key={index}>{children}</h2> : level === 3 ? <h4 key={index}>{children}</h4> : <h3 key={index}>{children}</h3>; }
    case 'bulletList': return <ul key={index}>{children}</ul>;
    case 'orderedList': return <ol key={index}>{children}</ol>;
    case 'listItem': return <li key={index}>{children}</li>;
    case 'blockquote': return <blockquote key={index}>{children}</blockquote>;
    case 'horizontalRule': return <hr key={index} />;
    case 'hardBreak': return <br key={index} />;
    case 'codeBlock': return <pre key={index}><code>{children}</code></pre>;
    case 'image': {
      const assetId = Number(node.attrs?.assetId);
      const alt = typeof node.attrs?.alt === 'string' ? node.attrs.alt : '';
      return Number.isInteger(assetId) && assetId > 0 ? (
        <Suspense key={index} fallback={<Skeleton className="my-6 aspect-[3/2] w-full rounded-lg" />}>
          <ArticleImage id={assetId} alt={alt} fallbackAlt={fallbackAlt} />
        </Suspense>
      ) : null;
    }
    default: return children ?? null;
  }
}

async function ArticleImage({ id, alt, fallbackAlt }: { id: number; alt: string; fallbackAlt: string }) {
  const asset = await db.orm.public.MediaAsset.where({ id }).first();
  if (!asset) return null;
  const width = asset.width ?? 1200;
  const height = asset.height ?? 800;
  return (
    <FadeImage
      src={`/api/media/${encodeURIComponent(asset.objectKey)}`}
      alt={alt || asset.altText || fallbackAlt}
      width={width}
      height={height}
      sizes="(max-width: 768px) 100vw, 768px"
      quality={75}
      className="my-6 h-auto max-w-full rounded-lg"
    />
  );
}

export default function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  return <Suspense fallback={<LoadingArticle />}><ArticleContent params={params} /></Suspense>;
}

async function ArticleContent({ params }: { params: Promise<{ slug: string }> }) {
  await io();
  const { slug } = await params;
  const post = await db.orm.public.Post.where({ slug }).first();
  if (!post?.publishedAt) notFound();
  const [site, categoryLinks, author, coverImage] = await Promise.all([
    getSite(),
    db.orm.public.PostCategory.where({ postId: post.id }).all(),
    db.orm.public.User.where({ id: post.authorId }).first(),
    resolvePostCoverImage(post.coverAssetId, post.featuredImage),
  ]);
  const categories = categoryLinks.length
    ? await db.orm.public.Category.where((category) => category.id.in(categoryLinks.map(({ categoryId }) => categoryId))).orderBy((category) => category.name.asc()).all()
    : [];
  const siteUrl = getSiteUrl();
  const canonicalPath = `/cerita/${encodeURIComponent(post.slug)}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    ...(post.excerpt ? { description: post.excerpt } : {}),
    datePublished: post.publishedAt.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    inLanguage: 'id-ID',
    ...(siteUrl
      ? {
          url: resolveSiteUrl(canonicalPath, siteUrl),
          mainEntityOfPage: resolveSiteUrl(canonicalPath, siteUrl),
        }
      : {}),
    author: author?.name
      ? { '@type': 'Person', name: author.name }
      : { '@type': 'Organization', name: site.name },
    publisher: { '@type': 'Organization', name: site.name },
    ...(coverImage
      ? {
          image: {
            '@type': 'ImageObject',
            url: resolveSiteUrl(coverImage.url, siteUrl),
            ...(coverImage.width ? { width: coverImage.width } : {}),
            ...(coverImage.height ? { height: coverImage.height } : {}),
            ...(coverImage.alt ? { caption: coverImage.alt } : {}),
          },
        }
      : {}),
    ...(categories.length ? { articleSection: categories.map((category) => category.name), keywords: categories.map((category) => category.name).join(', ') } : {}),
  };
  const breadcrumbJsonLd = siteUrl
    ? {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Beranda', item: siteUrl.origin },
          { '@type': 'ListItem', position: 2, name: 'Cerita', item: resolveSiteUrl('/cerita', siteUrl) },
          { '@type': 'ListItem', position: 3, name: post.title, item: resolveSiteUrl(canonicalPath, siteUrl) },
        ],
      }
    : null;
  const content = post.content as ContentNode | null;
  return <main className="mx-auto max-w-3xl px-6 py-12"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />{breadcrumbJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\\u003c') }} />}<div className="sticky top-4 z-20 flex items-center justify-between gap-3"><Link href="/" className="inline-flex rounded-full border border-[#e9e7e1] bg-[#f8f7f4]/95 px-4 py-2 text-xs text-[#8b5e49] shadow-sm backdrop-blur">← Baslog</Link><Suspense fallback={null}><AccountMenu next={canonicalPath} /></Suspense></div><article className="mt-8"><div className="flex flex-wrap items-center gap-2">{categories.map((category) => <span key={category.id} className="rounded-full bg-[#f1f0eb] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#8b5e49]">{category.name}</span>)}<p className="text-xs uppercase tracking-wider text-[#bd6849]">{new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(post.publishedAt)}</p></div><h1 className="mt-3 font-serif text-4xl leading-tight">{post.title}</h1>{post.excerpt && <p className="mt-4 text-lg leading-7 text-[#77786e]">{post.excerpt}</p>}<div className="prose prose-stone mt-10 max-w-none [&_a]:pointer-events-auto [&_a]:cursor-pointer [&_a]:text-[#8b5e49] [&_a]:underline [&_a]:decoration-[#bd6849] [&_a:hover]:text-[#bd6849] [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-1">{content ? renderNode(content, 0, post.title) : null}</div></article><ReactionControls slug={slug} initial={{ likes: 0, dislikes: 0, mine: null, authenticated: false }} /><Suspense fallback={<div className="mt-6 h-32 animate-pulse rounded-xl bg-[#eeede7]" aria-label="Memuat komentar" />}><CommentSection postId={post.id} slug={post.slug} /></Suspense></main>;
}
