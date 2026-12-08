'use server';

import { hash } from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/src/lib/session';
import { db } from '@/src/prisma/db';
import { unexpectedFailure, type ActionResult } from '../feedback';

function readUser(formData: FormData) {
  const id = Number(formData.get('id'));
  const name = String(formData.get('name') ?? '').trim();
  const username = String(formData.get('username') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const password = String(formData.get('password') ?? '');
  const role = String(formData.get('role') ?? 'user');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Email tidak valid.');
  if (name.length > 120 || username.length > 60) throw new Error('Nama atau username terlalu panjang.');
  if (role !== 'admin' && role !== 'user') throw new Error('Peran tidak valid.');
  return { id, name, username, email, password, role };
}

const allowedMessages = new Set([
  'Email tidak valid.',
  'Email sudah terdaftar.',
  'Username sudah digunakan.',
  'Nama atau username terlalu panjang.',
  'Peran tidak valid.',
  'Kata sandi minimal 12 karakter.',
  'Pengguna tidak valid.',
  'Anda tidak dapat menghapus peran admin dari akun sendiri.',
  'Akun Anda sendiri tidak dapat dihapus.',
  'Pengguna tidak ditemukan.',
  'Pengguna yang memiliki artikel tidak dapat dihapus.',
]);

function safeError(error: unknown): string | null {
  if (error instanceof Error && allowedMessages.has(error.message)) return error.message;
  return null;
}

async function ensureUniqueUser(email: string, username: string, excludeId?: number) {
  const byEmail = await db.orm.public.User.where({ email }).first();
  if (byEmail && byEmail.id !== excludeId) throw new Error('Email sudah terdaftar.');
  if (username) {
    const byUsername = await db.orm.public.User.where({ username }).first();
    if (byUsername && byUsername.id !== excludeId) throw new Error('Username sudah digunakan.');
  }
}

async function runUserAction(
  action: 'menambahkan' | 'memperbarui' | 'menghapus',
  work: () => Promise<void>,
): Promise<ActionResult> {
  try {
    await work();
    revalidatePath('/admin/pengguna');
    revalidatePath('/admin');
    const verb =
      action === 'menambahkan' ? 'ditambahkan' : action === 'menghapus' ? 'dihapus' : 'diperbarui';
    return { success: true, message: `Pengguna berhasil ${verb}.` };
  } catch (error) {
    const message = safeError(error);
    return message ? { success: false, message } : unexpectedFailure(error, `pengguna ${action}`);
  }
}

export async function createUser(formData: FormData): Promise<ActionResult> {
  return runUserAction('menambahkan', async () => {
    await requireAdmin();
    const input = readUser(formData);
    if (input.password.length < 12) throw new Error('Kata sandi minimal 12 karakter.');
    await ensureUniqueUser(input.email, input.username);
    await db.orm.public.User.create({
      email: input.email,
      name: input.name || null,
      username: input.username || null,
      role: input.role,
      passwordHash: await hash(input.password, 12),
    });
  });
}

export async function updateUser(formData: FormData): Promise<ActionResult> {
  return runUserAction('memperbarui', async () => {
    const admin = await requireAdmin();
    const input = readUser(formData);
    if (!Number.isInteger(input.id) || input.id < 1) throw new Error('Pengguna tidak valid.');
    const existing = await db.orm.public.User.where({ id: input.id }).first();
    if (!existing) throw new Error('Pengguna tidak ditemukan.');
    if (input.id === admin.id && input.role !== 'admin') {
      throw new Error('Anda tidak dapat menghapus peran admin dari akun sendiri.');
    }
    await ensureUniqueUser(input.email, input.username, input.id);
    const values = {
      email: input.email,
      name: input.name || null,
      username: input.username || null,
      role: input.role,
    };
    if (input.password) {
      if (input.password.length < 12) throw new Error('Kata sandi minimal 12 karakter.');
      await db.orm.public.User.where({ id: input.id }).update({
        ...values,
        passwordHash: await hash(input.password, 12),
      });
    } else {
      await db.orm.public.User.where({ id: input.id }).update(values);
    }
  });
}

export async function deleteUser(formData: FormData): Promise<ActionResult> {
  return runUserAction('menghapus', async () => {
    const admin = await requireAdmin();
    const id = Number(formData.get('id'));
    if (!Number.isInteger(id) || id < 1) throw new Error('Pengguna tidak valid.');
    if (id === admin.id) throw new Error('Akun Anda sendiri tidak dapat dihapus.');
    const user = await db.orm.public.User.where({ id }).first();
    if (!user) throw new Error('Pengguna tidak ditemukan.');
    const post = await db.orm.public.Post.where({ authorId: id }).first();
    if (post) throw new Error('Pengguna yang memiliki artikel tidak dapat dihapus.');
    await db.orm.public.User.where({ id }).delete();
  });
}
