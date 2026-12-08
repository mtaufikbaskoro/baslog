'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/src/lib/session';
import { db } from '@/src/prisma/db';
import { unexpectedFailure, type ActionResult } from '../feedback';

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

const allowedMessages = new Set([
  'Nama kategori wajib diisi (maksimal 100 karakter).',
  'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung.',
  'Kategori tidak valid.',
  'Kategori tidak ditemukan.',
  'Nama kategori sudah digunakan.',
  'Slug kategori sudah digunakan.',
  'Kategori masih digunakan oleh artikel. Lepaskan kategori dari artikel terlebih dahulu.',
]);

function safeError(error: unknown): string | null {
  if (error instanceof Error && allowedMessages.has(error.message)) return error.message;
  return null;
}

async function ensureUniqueCategory(name: string, slug: string, excludeId?: number) {
  const [byName, bySlug] = await Promise.all([
    db.orm.public.Category.where({ name }).first(),
    db.orm.public.Category.where({ slug }).first(),
  ]);
  if (byName && byName.id !== excludeId) throw new Error('Nama kategori sudah digunakan.');
  if (bySlug && bySlug.id !== excludeId) throw new Error('Slug kategori sudah digunakan.');
}

async function runCategoryAction(action: 'tambah' | 'memperbarui' | 'menghapus', work: () => Promise<void>): Promise<ActionResult> {
  try {
    await requireAdmin();
    await work();
    refresh();
    return {
      success: true,
      message: `Kategori berhasil ${action === 'tambah' ? 'ditambahkan' : action === 'menghapus' ? 'dihapus' : 'diperbarui'}.`,
    };
  } catch (error) {
    const message = safeError(error);
    return message ? { success: false, message } : unexpectedFailure(error, `kategori ${action}`);
  }
}

export async function createCategory(formData: FormData): Promise<ActionResult> {
  return runCategoryAction('tambah', async () => {
    const input = readCategory(formData);
    await ensureUniqueCategory(input.name, input.slug);
    await db.orm.public.Category.create(input);
  });
}

export async function updateCategory(formData: FormData): Promise<ActionResult> {
  return runCategoryAction('memperbarui', async () => {
    const id = Number(formData.get('id'));
    if (!Number.isInteger(id) || id < 1) throw new Error('Kategori tidak valid.');
    const existing = await db.orm.public.Category.where({ id }).first();
    if (!existing) throw new Error('Kategori tidak ditemukan.');
    const input = readCategory(formData);
    await ensureUniqueCategory(input.name, input.slug, id);
    await db.orm.public.Category.where({ id }).update(input);
  });
}

export async function deleteCategory(formData: FormData): Promise<ActionResult> {
  return runCategoryAction('menghapus', async () => {
    const id = Number(formData.get('id'));
    if (!Number.isInteger(id) || id < 1) throw new Error('Kategori tidak valid.');
    const existing = await db.orm.public.Category.where({ id }).first();
    if (!existing) throw new Error('Kategori tidak ditemukan.');
    const usage = await db.orm.public.PostCategory.where({ categoryId: id }).first();
    if (usage) throw new Error('Kategori masih digunakan oleh artikel. Lepaskan kategori dari artikel terlebih dahulu.');
    await db.orm.public.Category.where({ id }).delete();
  });
}
