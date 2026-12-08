'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/src/lib/session';
import { db } from '@/src/prisma/db';
import { unexpectedFailure, type ActionResult } from '../feedback';

class SafeError extends Error {}

async function run(action: string, success: string, work: () => Promise<void>): Promise<ActionResult> {
  try {
    await requireAdmin();
    await work();
    revalidatePath('/admin/komentar');
    return { success: true, message: success };
  } catch (error) {
    if (error instanceof SafeError) return { success: false, message: error.message };
    return unexpectedFailure(error, action);
  }
}

export async function setCommentStatus(id: number, status: 'approved' | 'hidden'): Promise<ActionResult> {
  return run('memperbarui komentar', status === 'hidden' ? 'Komentar disembunyikan.' : 'Komentar dipulihkan.', async () => {
    if (!Number.isInteger(id) || !['approved', 'hidden'].includes(status)) throw new SafeError('Komentar tidak valid.');
    const comment = await db.orm.public.Comment.where({ id }).first();
    if (!comment) throw new SafeError('Komentar tidak ditemukan.');
    await db.orm.public.Comment.where({ id }).update({ status });
  });
}

export async function deleteComment(id: number): Promise<ActionResult> {
  return run('menghapus komentar', 'Komentar dihapus.', async () => {
    if (!Number.isInteger(id)) throw new SafeError('Komentar tidak valid.');
    const comment = await db.orm.public.Comment.where({ id }).first();
    if (!comment) throw new SafeError('Komentar tidak ditemukan.');
    await db.orm.public.Comment.where({ id }).delete();
  });
}

export async function setUserBanned(userId: number, banned: boolean): Promise<ActionResult> {
  return run('memperbarui pengguna', banned ? 'Pengguna diblokir.' : 'Blokir pengguna dibuka.', async () => {
    if (!Number.isInteger(userId)) throw new SafeError('Pengguna tidak valid.');
    const user = await db.orm.public.User.where({ id: userId }).first();
    if (!user) throw new SafeError('Pengguna tidak ditemukan.');
    if (user.role === 'admin') throw new SafeError('Akun admin tidak dapat diblokir.');
    await db.orm.public.User.where({ id: userId }).update({ isBanned: banned, spamStrikes: banned ? user.spamStrikes : 0 });
    if (banned) await db.orm.public.Session.where({ userId }).delete();
  });
}

export async function saveExtraTerms(value: string): Promise<ActionResult> {
  return run('menyimpan istilah', 'Istilah tambahan disimpan.', async () => {
    const terms = String(value ?? '').split(/[\n,]/).map((term) => term.trim().toLowerCase()).filter(Boolean);
    if (terms.length > 500 || terms.some((term) => term.length > 60)) throw new SafeError('Maksimal 500 istilah dan 60 karakter per istilah.');
    const joined = [...new Set(terms)].join('\n');
    const existing = await db.orm.public.SiteSetting.where({ key: 'moderation.extraTerms' }).first();
    if (existing) await db.orm.public.SiteSetting.where({ key: 'moderation.extraTerms' }).update({ value: joined });
    else await db.orm.public.SiteSetting.create({ key: 'moderation.extraTerms', value: joined });
  });
}
