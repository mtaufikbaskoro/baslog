'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { requireAdmin } from '@/app/lib/session';
import { db } from '@/src/prisma/db';
import { defaultSite, type SiteModel } from '@/src/lib/site';

const contentFields = Object.keys(defaultSite).filter((key) => key !== 'seo') as (keyof Omit<SiteModel, 'seo'>)[];

export async function saveSiteSettings(formData: FormData) {
  await requireAdmin();
  const settings: Record<string, string> = {};
  for (const field of contentFields) {
    const value = String(formData.get(field) ?? '').trim();
    if (!value || value.length > 2000) throw new Error(`Kolom ${field} wajib diisi (maksimal 2000 karakter).`);
    settings[field] = value;
  }

  const seo = {
    title: String(formData.get('seo.title') ?? '').trim(),
    description: String(formData.get('seo.description') ?? '').trim(),
    keywords: String(formData.get('seo.keywords') ?? '').split(',').map((keyword) => keyword.trim()).filter(Boolean),
    ogImage: String(formData.get('seo.ogImage') ?? '').trim(),
  };
  if (!seo.title || !seo.description) throw new Error('Judul dan deskripsi SEO wajib diisi.');
  if (seo.title.length > 200 || seo.description.length > 500) throw new Error('Judul SEO maksimal 200 karakter dan deskripsi maksimal 500 karakter.');
  settings.seo = JSON.stringify(seo);

  for (const [key, value] of Object.entries(settings)) {
    const existing = await db.orm.public.SiteSetting.where({ key }).first();
    if (existing) await db.orm.public.SiteSetting.where({ key }).update({ value });
    else await db.orm.public.SiteSetting.create({ key, value });
  }

  revalidatePath('/');
  revalidatePath('/admin/pengaturan');
  revalidateTag('site-settings', 'max');
}
