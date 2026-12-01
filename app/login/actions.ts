'use server';

import { compare } from 'bcryptjs';
import { redirect } from 'next/navigation';
import { createSession, destroySession } from '@/src/lib/session';
import { db } from '@/src/prisma/db';

export type LoginState = { error?: string } | undefined;

export async function login(_state: LoginState, formData: FormData): Promise<LoginState> {
  const email = formData.get('email');
  const password = formData.get('password');
  if (typeof email !== 'string' || typeof password !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || password.length === 0) {
    return { error: 'Masukkan email dan kata sandi yang valid.' };
  }

  const user = await db.orm.public.User.where({ email: email.trim().toLowerCase() }).first();
  const valid = user?.passwordHash ? await compare(password, user.passwordHash) : false;
  if (!user || !valid) return { error: 'Email atau kata sandi tidak sesuai.' };

  await createSession(user.id);
  redirect('/admin');
}

export async function logout() {
  await destroySession();
  redirect('/login');
}
