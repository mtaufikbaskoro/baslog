import type { MetadataRoute } from 'next';
import { cacheLife, cacheTag } from 'next/cache';
import { db } from '@/src/prisma/db';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  'use cache';
  cacheLife('hours');
  cacheTag('sitemap');

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!siteUrl) {
    throw new Error('NEXT_PUBLIC_SITE_URL must be set to the production site URL.');
  }

  const baseUrl = new URL(siteUrl).origin;
  const posts = await db.orm.public.Post.where((post) => post.publishedAt.isNotNull()).all();
  const coverAssetIds = [...new Set(posts.map((post) => post.coverAssetId).filter((id): id is number => id !== null))];
  const assets = coverAssetIds.length
    ? await db.orm.public.MediaAsset.where((asset) => asset.id.in(coverAssetIds)).all()
    : [];
  const assetUrlMap = new Map(
    assets.map((asset) => [asset.id, `${baseUrl}/api/media/${encodeURIComponent(asset.objectKey)}`]),
  );

  return [
    {
      url: baseUrl,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${baseUrl}/cerita`,
      changeFrequency: 'daily',
      priority: 0.8,
    },
    ...posts.map((post) => {
      const coverUrl =
        (post.coverAssetId ? assetUrlMap.get(post.coverAssetId) : undefined) ??
        (post.featuredImage
          ? `https://images.unsplash.com/${post.featuredImage}?auto=format&fit=crop&w=1200&q=85`
          : undefined);

      return {
        url: `${baseUrl}/cerita/${encodeURIComponent(post.slug)}`,
        lastModified: post.updatedAt,
        changeFrequency: 'monthly' as const,
        priority: 0.7,
        ...(coverUrl ? { images: [coverUrl] } : {}),
      };
    }),
  ];
}
