import 'server-only';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { io } from 'next/cache';
import { db } from '@/src/prisma/db';

const secret = process.env.SESSION_SECRET;
const key = new TextEncoder().encode(secret ?? '');
const cookieName = 'baslog_session';

export async function createSession(userId: number) {
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET must be set to a random value of at least 32 characters.');
  }
  const id = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await db.orm.public.Session.create({ id, userId, expiresAt });
  const token = await new SignJWT({ sessionId: id })
    .setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('7d').sign(key);
  (await cookies()).set(cookieName, token, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax',
    expires: expiresAt, path: '/',
  });
}

export async function getSessionUser() {
  await io();
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ['HS256'] });
    if (typeof payload.sessionId !== 'string') return null;
    const session = await db.orm.public.Session.where({ id: payload.sessionId }).first();
    if (!session || session.expiresAt <= new Date()) return null;
    const user = await db.orm.public.User.where({ id: session.userId }).first();
    return user && !user.isBanned ? user : null;
  } catch {
    return null;
  }
}

export async function requireAdmin() {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  if (user.role !== 'admin') redirect('/');
  return user;
}

export async function requireUser(next?: string) {
  const user = await getSessionUser();
  if (!user) redirect(next ? `/login?next=${encodeURIComponent(next)}` : '/login');
  return user;
}

export async function destroySession() {
  const token = (await cookies()).get(cookieName)?.value;
  if (token) {
    try {
      const { payload } = await jwtVerify(token, key, { algorithms: ['HS256'] });
      if (typeof payload.sessionId === 'string') {
        await db.orm.public.Session.where({ id: payload.sessionId }).delete();
      }
    } catch { /* Expired or invalid session; clear its cookie either way. */ }
  }
  (await cookies()).delete(cookieName);
}
