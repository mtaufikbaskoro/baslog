'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/app/lib/session';
import { db } from '@/src/prisma/db';

function readCategory(formData: FormData) {
  const name = String(formData.get('name') ?? '').trim();
  const slug = String(formData.get('slug') ?? '').trim().toLowerCase();
  if (!name || name.length > 100) throw new Error('Nama kategori wajib diisi (maksimal 100 karakter).');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung.');
  return { name, slug };
}

function refresh() {
  revalidatePath('/admin/kategori');
  revalidatePath('/admin');
  revalidatePath('/');
}

export async function createCategory(formData: FormData) {
  await requireAdmin();
  const input = readCategory(formData);
  await db.orm.public.Category.create(input);
  refresh();
}

export async function updateCategory(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get('id'));
  if (!Number.isInteger(id) || id < 1) throw new Error('Kategori tidak valid.');
  await db.orm.public.Category.where({ id }).update(readCategory(formData));
  refresh();
}

export async function deleteCategory(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get('id'));
  if (!Number.isInteger(id) || id < 1) throw new Error('Kategori tidak valid.');
  const usage = await db.orm.public.PostCategory.where({ categoryId: id }).first();
  if (usage) throw new Error('Kategori masih digunakan oleh artikel. Lepaskan kategori dari artikel terlebih dahulu.');
  await db.orm.public.Category.where({ id }).delete();
  refresh();
}
