'use server';

import { unstable_rethrow } from 'next/navigation';
import { clientKey, rateLimit } from '@/src/lib/rate-limit';
import { evaluateComment, REJECTION_MESSAGES } from '@/src/lib/moderation/spam-filter';
import { destroySession, getSessionUser } from '@/src/lib/session';
import { verifyTurnstile } from '@/src/lib/turnstile';
import { clientIp } from '@/src/lib/rate-limit';
import { db } from '@/src/prisma/db';

export type CommentInput = { slug: string; body: string; parentId?: number | null; turnstileToken: string };
export type CommentResult = { success: true; flagged: boolean } | { success: false; message: string };

const MAX_STRIKES = 3;
const DAY = 24 * 60 * 60 * 1000;

function normalizeBody(raw: unknown) {
  return String(raw ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u200b-\u200f\u2060\ufeff]/g, '').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

async function loadExtraTerms() {
  const row = await db.orm.public.SiteSetting.where({ key: 'moderation.extraTerms' }).first();
  return (row?.value ?? '').split(/[\n,]/).map((term) => term.trim()).filter(Boolean);
}

/** Pembersihan oportunistik: komentar ditolak >7 hari dan sesi kedaluwarsa. */
async function cleanup() {
  if (!rateLimit('cleanup', 1, 10 * 60_000)) return;
  const cutoff = new Date(Date.now() - 7 * DAY);
  await db.orm.public.Comment.where((comment) => comment.status.eq('rejected')).where((comment) => comment.createdAt.lt(cutoff)).delete();
  await db.orm.public.Session.where((session) => session.expiresAt.lt(new Date())).delete();
}

export async function createComment(input: CommentInput): Promise<CommentResult> {
  try {
    const user = await getSessionUser();
    if (!user) return { success: false, message: 'Masuk terlebih dahulu untuk berkomentar.' };

    const body = normalizeBody(input.body);
    if (!body) return { success: false, message: 'Komentar tidak boleh kosong.' };
    if (body.length > 1000) return { success: false, message: 'Komentar maksimal 1000 karakter.' };
    if (typeof input.slug !== 'string' || input.slug.length > 200) return { success: false, message: 'Artikel tidak valid.' };

    if (!rateLimit(`comment:ip:${await clientKey()}`, 20, 10 * 60_000)) {
      return { success: false, message: 'Terlalu banyak komentar. Coba lagi beberapa menit lagi.' };
    }
    if (!(await verifyTurnstile(input.turnstileToken, await clientIp()))) {
      return { success: false, message: 'Verifikasi keamanan gagal. Muat ulang tantangan lalu coba lagi.' };
    }

    const post = await db.orm.public.Post.where({ slug: input.slug }).first();
    if (!post?.publishedAt) return { success: false, message: 'Artikel tidak ditemukan.' };

    let parentId: number | null = null;
    if (input.parentId != null) {
      const parent = await db.orm.public.Comment.where({ id: Number(input.parentId) }).first();
      if (!parent || parent.postId !== post.id || parent.parentId !== null || parent.status !== 'approved' || parent.deletedAt) {
        return { success: false, message: 'Komentar yang dibalas tidak ditemukan.' };
      }
      parentId = parent.id;
    }

    const recent = await db.orm.public.Comment.where({ userId: user.id }).orderBy((comment) => comment.createdAt.desc()).limit(30).all();
    const now = Date.now();
    if (recent.filter((comment) => now - comment.createdAt.getTime() < 60_000).length >= 3) {
      return { success: false, message: 'Terlalu cepat. Tunggu sebentar sebelum mengirim komentar lagi.' };
    }
    const fingerprint = body.toLowerCase().replace(/\s+/g, ' ');
    const isDuplicate = recent.some((comment) => now - comment.createdAt.getTime() < DAY && comment.body.toLowerCase().replace(/\s+/g, ' ') === fingerprint);

    const verdict = evaluateComment(body, {
      accountAgeMs: now - user.createdAt.getTime(),
      isDuplicate,
      extraTerms: await loadExtraTerms(),
    });
    const reasons = verdict.reasons.join(', ').slice(0, 500) || null;

    if (verdict.action === 'reject') {
      await db.orm.public.Comment.create({ postId: post.id, userId: user.id, parentId, body, status: 'rejected', spamScore: verdict.score, spamReason: reasons });
      const strikes = user.spamStrikes + 1;
      const banned = strikes >= MAX_STRIKES;
      await db.orm.public.User.where({ id: user.id }).update({ spamStrikes: strikes, isBanned: banned });
      void cleanup().catch(() => {});
      if (banned) {
        await destroySession();
        return { success: false, message: 'Akun Anda diblokir karena pelanggaran berulang pada komentar.' };
      }
      const warning = strikes === MAX_STRIKES - 1 ? ' Peringatan: pelanggaran berulang dapat membuat akun diblokir.' : '';
      return { success: false, message: `${REJECTION_MESSAGES[verdict.category ?? 'judi']}${warning}` };
    }

    await db.orm.public.Comment.create({ postId: post.id, userId: user.id, parentId, body, status: 'approved', spamScore: verdict.score, spamReason: reasons });
    void cleanup().catch(() => {});
    return { success: true, flagged: verdict.action === 'flag' };
  } catch (error) {
    unstable_rethrow(error);
    if (process.env.NODE_ENV === 'development') console.error('[comment:create]', error);
    return { success: false, message: 'Terjadi kendala saat mengirim komentar. Silakan coba lagi.' };
  }
}

export async function deleteOwnComment(id: number): Promise<{ success: boolean; message: string }> {
  try {
    const user = await getSessionUser();
    if (!user) return { success: false, message: 'Masuk terlebih dahulu.' };
    const comment = await db.orm.public.Comment.where({ id: Number(id) }).first();
    if (!comment || comment.userId !== user.id) return { success: false, message: 'Komentar tidak ditemukan.' };
    await db.orm.public.Comment.where({ id: comment.id }).update({ deletedAt: new Date() });
    return { success: true, message: 'Komentar dihapus.' };
  } catch (error) {
    unstable_rethrow(error);
    if (process.env.NODE_ENV === 'development') console.error('[comment:delete]', error);
    return { success: false, message: 'Terjadi kendala saat menghapus komentar. Silakan coba lagi.' };
  }
}
