import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/src/prisma/db";

/** Central site identity/content model. Update this object to rebrand the site. */
export type SiteModel = {
  name: string;
  tagline: string;
  announcement: string;
  heroTitle: string;
  heroHighlight: string;
  heroEnding: string;
  heroDescription: string;
  heroButton: string;
  authorNote: string;
  featuredEmptyTitle: string;
  featuredEmptyDescription: string;
  articlesHeading: string;
  articlesEmptyTitle: string;
  articlesEmptyDescription: string;
  aboutEyebrow: string;
  aboutTitle: string;
  aboutHighlight: string;
  aboutDescription: string;
  newsletterTitle: string;
  newsletterDescription: string;
  copyright: string;
  seo: {
    title: string;
    description: string;
    keywords: string[];
    ogImage?: string;
  };
};

export const defaultSite: SiteModel = {
  name: "Baslog",
  tagline: "Tentang semua yang sedang saya pikirkan",
  announcement: "Kadang, lebih baik untuk mengingat daripada diingat.",
  heroTitle: "Hidup baik,",
  heroHighlight: "dimulai",
  heroEnding: "dari hal sederhana.",
  heroDescription: "Ruang kecil untuk cerita tentang keseharian, perjalanan, dan menemukan makna di antara keduanya.",
  heroButton: "Baca cerita terbaru",
  authorNote: "Ditulis dengan hati, dibaca dengan tenang",
  featuredEmptyTitle: "Cerita pilihan berikutnya sedang disiapkan",
  featuredEmptyDescription: "Artikel yang ditandai featured akan tampil di sini.",
  articlesHeading: "Cerita terbaru",
  articlesEmptyTitle: "Belum ada cerita yang terbit",
  articlesEmptyDescription: "Cerita terbaru akan muncul di sini setelah dipublikasikan.",
  aboutEyebrow: "Sedikit tentang Baslog",
  aboutTitle: "Tempat singgah untuk pikiran yang",
  aboutHighlight: "penuh.",
  aboutDescription: "Kami percaya cerita yang baik tak harus selalu tentang hal besar. Kadang, satu momen kecil cukup untuk mengubah cara kita melihat hari.",
  newsletterTitle: "Sedikit jeda di tengah ramainya minggu.",
  newsletterDescription: "Tulisan pilihan, rekomendasi bacaan, dan hal-hal sederhana yang ingin kami bagikan. Setiap Minggu, langsung ke inbox-mu.",
  copyright: "© 2026 Baslog. Dibuat dengan sepenuh hati.",
  seo: {
    title: "Baslog — Cerita tentang keseharian dan perjalanan",
    description: "Tentang semua yang sedang saya pikirkan. Ruang kecil untuk cerita keseharian, perjalanan, dan menemukan makna di antara keduanya.",
    keywords: ["Baslog", "blog", "cerita", "keseharian", "perjalanan"],
    ogImage: "/opengraph-image.png",
  },
};

export async function getSite(): Promise<SiteModel> {
  'use cache';
  cacheLife('hours');
  cacheTag('site-settings');
  try {
    const rows = await db.orm.public.SiteSetting.all();
    const stored = Object.fromEntries(rows.map(({ key, value }) => [key, value]));
    const { seo: defaultSeo, ...defaultContent } = defaultSite;
    const { seo: storedSeo, ...storedContent } = stored;
    return {
      ...defaultContent,
      ...storedContent,
      seo: { ...defaultSeo, ...(storedSeo ? JSON.parse(storedSeo) as SiteModel["seo"] : {}) },
    };
  } catch {
    // Keep the public site usable before the new settings table is migrated.
    return defaultSite;
  }
}

export function getSiteUrl(): URL | undefined {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!siteUrl) return undefined;
  try {
    return new URL(siteUrl);
  } catch {
    return undefined;
  }
}

export function resolveSiteUrl(path: string, siteUrl: URL | undefined = getSiteUrl()): string {
  if (!siteUrl) return path;
  try {
    return new URL(path, siteUrl).toString();
  } catch {
    return path;
  }
}

export function getSiteMetadata(site: SiteModel = defaultSite, options?: { canonical?: string }): Metadata {
  const metadataBase = getSiteUrl();

  return {
    metadataBase,
    title: site.seo.title,
    description: site.seo.description,
    applicationName: site.name,
    keywords: site.seo.keywords,
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
        { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      ],
      shortcut: "/favicon.ico",
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
    ...(options?.canonical ? { alternates: { canonical: options.canonical } } : {}),
    openGraph: {
      title: site.seo.title,
      description: site.seo.description,
      siteName: site.name,
      type: "website",
      locale: "id_ID",
      ...(site.seo.ogImage
        ? {
            images: [
              {
                url: site.seo.ogImage,
                width: 1200,
                height: 630,
                alt: site.seo.title,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: site.seo.title,
      description: site.seo.description,
      ...(site.seo.ogImage ? { images: [site.seo.ogImage] } : {}),
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
  };
}
