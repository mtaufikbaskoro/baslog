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
    ...posts.map((post) => ({
      url: `${baseUrl}/cerita/${encodeURIComponent(post.slug)}`,
      lastModified: post.updatedAt,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ];
}
