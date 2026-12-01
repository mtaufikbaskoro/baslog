'use server';

import { hash } from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/app/lib/session';
import { db } from '@/src/prisma/db';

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

export async function createUser(formData: FormData) {
  await requireAdmin();
  const input = readUser(formData);
  if (input.password.length < 12) throw new Error('Kata sandi minimal 12 karakter.');
  await db.orm.public.User.create({ email: input.email, name: input.name || null, username: input.username || null, role: input.role, passwordHash: await hash(input.password, 12) });
  revalidatePath('/admin/pengguna');
  revalidatePath('/admin');
}

export async function updateUser(formData: FormData) {
  const admin = await requireAdmin();
  const input = readUser(formData);
  if (!Number.isInteger(input.id)) throw new Error('Pengguna tidak valid.');
  if (input.id === admin.id && input.role !== 'admin') throw new Error('Anda tidak dapat menghapus peran admin dari akun sendiri.');
  const values = { email: input.email, name: input.name || null, username: input.username || null, role: input.role };
  if (input.password) {
    if (input.password.length < 12) throw new Error('Kata sandi minimal 12 karakter.');
    await db.orm.public.User.where({ id: input.id }).update({ ...values, passwordHash: await hash(input.password, 12) });
  } else {
    await db.orm.public.User.where({ id: input.id }).update(values);
  }
  revalidatePath('/admin/pengguna');
  revalidatePath('/admin');
  if (input.id === admin.id) revalidatePath('/admin');
}

export async function deleteUser(formData: FormData) {
  const admin = await requireAdmin();
  const id = Number(formData.get('id'));
  if (!Number.isInteger(id) || id === admin.id) throw new Error('Akun Anda sendiri tidak dapat dihapus.');
  const user = await db.orm.public.User.where({ id }).first();
  if (!user) throw new Error('Pengguna tidak ditemukan.');
  const post = await db.orm.public.Post.where({ authorId: id }).first();
  if (post) throw new Error('Pengguna yang memiliki artikel tidak dapat dihapus.');
  await db.orm.public.User.where({ id }).delete();
  revalidatePath('/admin/pengguna');
  revalidatePath('/admin');
}
