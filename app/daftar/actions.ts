'use server';

import { hash } from 'bcryptjs';
import { clientIp, clientKey, rateLimit } from '@/src/lib/rate-limit';
import { evaluateComment } from '@/src/lib/moderation/spam-filter';
import { createSession } from '@/src/lib/session';
import { verifyTurnstile } from '@/src/lib/turnstile';
import { db } from '@/src/prisma/db';

export type RegisterInput = { name: string; email: string; password: string; turnstileToken: string };
export type RegisterResult = { success: true } | { success: false; message: string };

export async function register(input: RegisterInput): Promise<RegisterResult> {
  const name = String(input.name ?? '').trim().replace(/\s+/g, ' ');
  const email = String(input.email ?? '').trim().toLowerCase();
  const password = String(input.password ?? '');
  if (name.length < 2 || name.length > 40) return { success: false, message: 'Nama tampilan harus 2–40 karakter.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return { success: false, message: 'Masukkan alamat email yang valid.' };
  if (password.length < 12) return { success: false, message: 'Kata sandi minimal 12 karakter.' };
  if (password.length > 200) return { success: false, message: 'Kata sandi terlalu panjang.' };
  if (evaluateComment(name).action !== 'allow') return { success: false, message: 'Nama tampilan tidak dapat digunakan. Pilih nama lain.' };

  if (!rateLimit(`register:ip:${await clientKey()}`, 5, 60 * 60_000)) {
    return { success: false, message: 'Terlalu banyak pendaftaran dari jaringan ini. Coba lagi nanti.' };
  }
  if (!(await verifyTurnstile(input.turnstileToken, await clientIp()))) {
    return { success: false, message: 'Verifikasi keamanan gagal. Muat ulang tantangan lalu coba lagi.' };
  }

  try {
    const existing = await db.orm.public.User.where({ email }).first();
    if (existing) return { success: false, message: 'Pendaftaran tidak dapat diproses. Coba masuk atau gunakan email lain.' };
    const user = await db.orm.public.User.create({ email, name, role: 'reader', passwordHash: await hash(password, 12) });
    await createSession(user.id);
    return { success: true };
  } catch (error) {
    if (process.env.NODE_ENV === 'development') console.error('[register]', error);
    return { success: false, message: 'Terjadi kendala saat mendaftar. Silakan coba lagi.' };
  }
}
