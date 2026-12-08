'use server';

import { compare } from 'bcryptjs';
import { redirect } from 'next/navigation';
import { clientIp, clientKey, rateLimit, safeNext } from '@/src/lib/rate-limit';
import { createSession, destroySession } from '@/src/lib/session';
import { verifyTurnstile } from '@/src/lib/turnstile';
import { db } from '@/src/prisma/db';

export type LoginState = { error?: string; nonce?: number } | undefined;

export async function login(_state: LoginState, formData: FormData): Promise<LoginState> {
  const fail = (error: string): LoginState => ({ error, nonce: Date.now() });
  const email = formData.get('email');
  const password = formData.get('password');
  if (typeof email !== 'string' || typeof password !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || password.length === 0 || password.length > 200) {
    return fail('Masukkan email dan kata sandi yang valid.');
  }
  const normalized = email.trim().toLowerCase();
  const key = await clientKey();
  if (!rateLimit(`login:ip:${key}`, 15, 10 * 60_000) || !rateLimit(`login:email:${normalized}`, 8, 10 * 60_000)) {
    return fail('Terlalu banyak percobaan masuk. Coba lagi beberapa menit lagi.');
  }
  if (!(await verifyTurnstile(formData.get('turnstileToken'), await clientIp()))) {
    return fail('Verifikasi keamanan gagal. Muat ulang tantangan lalu coba lagi.');
  }

  const user = await db.orm.public.User.where({ email: normalized }).first();
  const valid = user?.passwordHash ? await compare(password, user.passwordHash) : false;
  if (!user || !valid || user.isBanned) return fail('Email atau kata sandi tidak sesuai.');

  await createSession(user.id);
  redirect(user.role === 'admin' ? safeNext(formData.get('next'), '/admin') : safeNext(formData.get('next'), '/'));
}

export async function logout() {
  await destroySession();
  redirect('/login');
}

export async function logoutReader(formData: FormData) {
  await destroySession();
  redirect(safeNext(formData.get('next'), '/'));
}
