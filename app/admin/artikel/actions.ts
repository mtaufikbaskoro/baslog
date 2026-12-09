'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { requireAdmin } from '@/src/lib/session';
import { db } from '@/src/prisma/db';
import { unexpectedFailure, type ActionResult } from '../feedback';
import { deleteMediaObject, uploadMediaFile } from '@/src/lib/media-storage';

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
type EditorNode = { type: string; text?: string; marks?: { type: string; attrs?: { [key: string]: JsonValue } }[]; attrs?: { [key: string]: JsonValue }; content?: EditorNode[] };
type PendingImage = { token: string; file: File; originalName: string; mimeType: string; sizeBytes: number; width: number; height: number; altText: string; role: 'inline' | 'cover' };
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const allowedNodes = new Set(['doc', 'paragraph', 'text', 'heading', 'bulletList', 'orderedList', 'listItem', 'blockquote', 'horizontalRule', 'hardBreak', 'image', 'codeBlock']);
const allowedMarks = new Set(['bold', 'italic', 'strike', 'code', 'link', 'underline']);
const pendingUploadPrefix = 'pending-image:';

function validateDoc(value: unknown, depth = 0): EditorNode {
  if (depth > 40 || !value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Isi artikel tidak valid.');
  const node = value as Record<string, unknown>;
  if (typeof node.type !== 'string' || !allowedNodes.has(node.type)) throw new Error('Isi artikel memiliki format yang tidak didukung.');
  const content = node.content === undefined ? undefined : Array.isArray(node.content) ? node.content.map((child) => validateDoc(child, depth + 1)) : (() => { throw new Error('Isi artikel tidak valid.'); })();
  if (node.type === 'text' && typeof node.text !== 'string') throw new Error('Isi artikel tidak valid.');
  if (node.marks !== undefined && (!Array.isArray(node.marks) || node.marks.some((mark) => !mark || typeof mark !== 'object' || !allowedMarks.has((mark as { type?: string }).type ?? '')))) throw new Error('Isi artikel memiliki format yang tidak didukung.');
  const marks = Array.isArray(node.marks) ? node.marks.map((mark) => {
    const item = mark as Record<string, unknown>;
    return { type: item.type as string, ...(item.attrs && typeof item.attrs === 'object' && !Array.isArray(item.attrs) ? { attrs: item.attrs as { [key: string]: JsonValue } } : {}) };
  }) : undefined;
  if (node.type === 'image') {
    const attrs = node.attrs;
    if (!attrs || typeof attrs !== 'object' || (typeof (attrs as Record<string, unknown>).pendingToken !== 'string' && !Number.isInteger((attrs as Record<string, unknown>).assetId)) || typeof (attrs as Record<string, unknown>).alt !== 'string') throw new Error('Gambar dalam artikel tidak valid.');
  }
  return { type: node.type, ...(typeof node.text === 'string' ? { text: node.text } : {}), ...(marks ? { marks } : {}), ...(node.attrs && typeof node.attrs === 'object' ? { attrs: node.attrs as { [key: string]: JsonValue } } : {}), ...(content ? { content } : {}) };
}

function readInput(formData: FormData) {
  const title = String(formData.get('title') ?? '').trim();
  const slug = String(formData.get('slug') ?? '').trim().toLowerCase();
  const excerpt = String(formData.get('excerpt') ?? '').trim();
  const rawContent = String(formData.get('content') ?? '');
  const pendingImages: PendingImage[] = [];
  let totalPendingBytes = 0;
  for (const value of formData.getAll('pendingImages')) {
    if (typeof value !== 'string') throw new Error('Data gambar sementara tidak valid.');
    let item: unknown;
    try { item = JSON.parse(value); } catch { throw new Error('Data gambar sementara tidak valid.'); }
    if (!item || typeof item !== 'object') throw new Error('Data gambar sementara tidak valid.');
    const record = item as Record<string, unknown>;
    const file = formData.get(`pendingFile:${String(record.token ?? '')}`);
    if (!(file instanceof File) || !/^[a-zA-Z0-9_-]{1,80}$/.test(String(record.token)) || pendingImages.some((image) => image.token === record.token) || !['inline', 'cover'].includes(String(record.role)) || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size < 1 || file.size > 1024 * 1024 || !Number.isInteger(record.width) || Number(record.width) < 1 || Number(record.width) > 12000 || !Number.isInteger(record.height) || Number(record.height) < 1 || Number(record.height) > 12000) throw new Error('Data gambar sementara tidak valid.');
    pendingImages.push({ token: String(record.token), file, originalName: file.name.slice(0, 255), mimeType: file.type, sizeBytes: file.size, width: Number(record.width), height: Number(record.height), altText: String(record.altText ?? file.name).slice(0, 500), role: record.role as PendingImage['role'] });
    totalPendingBytes += file.size;
    if (totalPendingBytes > 24 * 1024 * 1024) throw new Error('Total ukuran gambar maksimal 24 MB per penyimpanan.');
  }
  if (!title || title.length > 200) throw new Error('Judul wajib diisi (maksimal 200 karakter).');
  if (!slugPattern.test(slug) || slug.length > 180) throw new Error('Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung.');
  if (excerpt.length > 500) throw new Error('Ringkasan maksimal 500 karakter.');
  if (!rawContent || rawContent.length > 30_000_000) throw new Error('Isi artikel wajib diisi (maksimal 30 MB).');
  let content: EditorNode;
  try { content = validateDoc(JSON.parse(rawContent)); } catch (error) { if (error instanceof Error && error.message.startsWith('Isi artikel')) throw error; throw new Error('Isi artikel tidak valid.'); }
  const pendingByToken = new Map(pendingImages.map((image) => [image.token, image]));
  const rewrite = (node: EditorNode) => {
    if (node.type === 'image' && typeof node.attrs?.pendingToken === 'string') {
      const image = pendingByToken.get(node.attrs.pendingToken);
      if (!image || image.role !== 'inline') throw new Error('Gambar dalam artikel tidak valid.');
      node.attrs.src = `${pendingUploadPrefix}${image.token}`;
    }
    node.content?.forEach(rewrite);
  };
  rewrite(content);
  if (content.type !== 'doc') throw new Error('Isi artikel tidak valid.');
  const imageIds: number[] = [];
  const visit = (node: EditorNode) => { const assetId = node.attrs?.assetId; if (node.type === 'image' && typeof node.attrs?.pendingToken !== 'string' && Number.isInteger(assetId)) imageIds.push(Number(assetId)); node.content?.forEach(visit); };
  visit(content);
  const coverAssetId = String(formData.get('coverAssetId') ?? '').trim();
  const rawCategories = String(formData.get('categoryIds') ?? '').split(',').filter(Boolean);
  const categoryIds = [...new Set(rawCategories.map(Number))];
  if (categoryIds.some((id) => !Number.isInteger(id) || id < 1)) throw new Error('Kategori tidak valid.');
  const coverToken = String(formData.get('pendingCoverToken') ?? '');
  const usedTokens = new Set<string>(coverToken ? [coverToken] : []);
  const collectTokens = (node: EditorNode) => { if (node.type === 'image' && typeof node.attrs?.pendingToken === 'string') usedTokens.add(node.attrs.pendingToken); node.content?.forEach(collectTokens); };
  collectTokens(content);
  const usedPendingImages = pendingImages.filter((image) => usedTokens.has(image.token));
  if (coverToken && (!usedPendingImages.some((image) => image.token === coverToken && image.role === 'cover'))) throw new Error('Gambar sampul tidak valid.');
  if (usedPendingImages.some((image) => image.role === 'inline' && !usedTokens.has(image.token))) throw new Error('Gambar dalam artikel tidak valid.');
  return { title, slug, excerpt: excerpt || null, content, imageIds, categoryIds, coverAssetId: coverAssetId ? Number(coverAssetId) : null, isFeatured: formData.get('isFeatured') === 'on', publish: formData.get('publish') === 'on', pendingImages: usedPendingImages, coverToken };
}

function safeError(error: unknown) {
  const allowed = ['Judul wajib diisi (maksimal 200 karakter).', 'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung.', 'Ringkasan maksimal 500 karakter.', 'Isi artikel wajib diisi (maksimal 30 MB).', 'Isi artikel tidak valid.', 'Isi artikel memiliki format yang tidak didukung.', 'Data gambar sementara tidak valid.', 'Gambar dalam artikel tidak valid.', 'Gambar sampul tidak valid.', 'Total ukuran gambar maksimal 24 MB per penyimpanan.', 'Untuk keamanan, simpan perubahan gambar sebagai draft dahulu sebelum menerbitkan ulang.', 'Slug sudah digunakan artikel lain.', 'Artikel tidak ditemukan.', 'Aset gambar tidak valid.', 'Kategori tidak valid.'];
  return error instanceof Error && allowed.includes(error.message) ? error.message : null;
}

async function run(action: 'menambahkan' | 'memperbarui' | 'menghapus', work: () => Promise<number | undefined | void>, slugs: string[] = []): Promise<ActionResult & { postId?: number }> {
  try {
    await requireAdmin();
    const postId = await work();
    revalidatePath('/'); revalidatePath('/admin'); revalidatePath('/admin/artikel'); revalidatePath('/artikel'); revalidatePath('/cerita');
    if (typeof postId === 'number') revalidatePath(`/admin/artikel/${postId}`);
    revalidateTag('sitemap', 'max');
    for (const slug of slugs) revalidatePath(`/cerita/${slug}`);
    const verb = action === 'menambahkan' ? 'ditambahkan' : action === 'menghapus' ? 'dihapus' : 'diperbarui';
    return { success: true, message: `Artikel berhasil ${verb}.`, ...(typeof postId === 'number' ? { postId } : {}) };
  } catch (error) {
    const message = safeError(error);
    if (message) return { success: false, message };
    return unexpectedFailure(error, `artikel ${action}`);
  }
}

async function persist(formData: FormData, postId?: number) {
  const user = await requireAdmin();
  const input = readInput(formData);
  const duplicate = await db.orm.public.Post.where({ slug: input.slug }).first();
  if (duplicate && duplicate.id !== postId) throw new Error('Slug sudah digunakan artikel lain.');
  const storedContent = structuredClone(input.content);
  const createdKeys: string[] = [];
  const pendingByToken = new Map(input.pendingImages.map((image) => [image.token, image]));
  let coverAssetId = input.coverAssetId;
  const replacePendingNodes = (node: EditorNode) => {
    if (node.type === 'image' && typeof node.attrs?.pendingToken === 'string') {
      const image = pendingByToken.get(node.attrs.pendingToken);
      if (image) { node.attrs.src = `${pendingUploadPrefix}${image.token}`; }
    }
    node.content?.forEach(replacePendingNodes);
  };
  replacePendingNodes(storedContent);
  const assetIds = [...new Set([...input.imageIds, ...(input.coverAssetId === null ? [] : [input.coverAssetId])])];
  const existingAssets = postId ? await db.orm.public.MediaAsset.where((asset) => asset.postId.eq(postId)).all() : [];
  const unknownAsset = assetIds.some((id) => !existingAssets.some((asset) => asset.id === id));
  if (unknownAsset) throw new Error('Aset gambar tidak valid.');
  const oldPost = postId ? await db.orm.public.Post.where({ id: postId }).first() : null;
  if (postId && !oldPost) throw new Error('Artikel tidak ditemukan.');
  if (postId && input.pendingImages.length && oldPost?.publishedAt && input.publish) throw new Error('Untuk keamanan, simpan perubahan gambar sebagai draft dahulu sebelum menerbitkan ulang.');
  const publishedAt = input.publish ? oldPost?.publishedAt ?? new Date() : null;
  const values = { title: input.title, slug: input.slug, excerpt: input.excerpt, content: storedContent, isFeatured: input.isFeatured, publishedAt, authorId: user.id, coverAssetId, featuredImage: null };
  const allCategories = input.categoryIds.length ? await db.orm.public.Category.all() : [];
  if (input.categoryIds.some((id) => !allCategories.some((category) => category.id === id))) throw new Error('Kategori tidak valid.');
  let savedPostId = postId;
  if (postId) await db.orm.public.Post.where({ id: postId }).update(values);
  else savedPostId = (await db.orm.public.Post.create(values)).id;
  if (savedPostId && input.pendingImages.length) {
    const replacements: { token: string; key: string; assetId: number }[] = [];
    try {
      for (const image of input.pendingImages) {
        const key = await uploadMediaFile(savedPostId, image.file);
        createdKeys.push(key);
        const asset = await db.orm.public.MediaAsset.create({ objectKey: key, originalName: image.originalName, mimeType: image.mimeType, sizeBytes: BigInt(image.sizeBytes), width: image.width, height: image.height, altText: image.altText, postId: savedPostId });
        replacements.push({ token: image.token, key, assetId: asset.id });
        if (image.token === input.coverToken) coverAssetId = asset.id;
      }
      const finalize = (node: EditorNode) => {
        if (node.type === 'image' && typeof node.attrs?.src === 'string' && node.attrs.src.startsWith(pendingUploadPrefix)) {
          const token = node.attrs.src.slice(pendingUploadPrefix.length);
          const replacement = replacements.find((item) => item.token === token);
          if (replacement) { node.attrs.src = `/api/media/${replacement.key.split('/').map(encodeURIComponent).join('/')}`; node.attrs.assetId = replacement.assetId; delete node.attrs.pendingToken; }
        }
        node.content?.forEach(finalize);
      };
      finalize(storedContent);
      await db.orm.public.Post.where({ id: savedPostId }).update({ content: storedContent, coverAssetId });
    } catch (error) {
      for (const key of createdKeys) { try { await deleteMediaObject(key); } catch { /* best-effort cleanup */ } }
      for (const item of replacements) { try { await db.orm.public.MediaAsset.where({ id: item.assetId }).delete(); } catch { /* best-effort cleanup */ } }
      throw error;
    }
  }
  if (savedPostId) {
    const oldLinks = await db.orm.public.PostCategory.where({ postId: savedPostId }).all();
    for (const link of oldLinks) if (!input.categoryIds.includes(link.categoryId)) await db.orm.public.PostCategory.where({ postId: savedPostId, categoryId: link.categoryId }).delete();
    for (const categoryId of input.categoryIds) if (!oldLinks.some((link) => link.categoryId === categoryId)) await db.orm.public.PostCategory.create({ postId: savedPostId, categoryId });
    const retainedIds = new Set([...input.imageIds, ...(coverAssetId === null ? [] : [coverAssetId])]);
    for (const asset of existingAssets) {
      if (!retainedIds.has(asset.id)) {
        await deleteMediaObject(asset.objectKey);
        await db.orm.public.MediaAsset.where({ id: asset.id }).delete();
      }
    }
  }
  return savedPostId;
}

export async function createArticle(formData: FormData) {
  return run('menambahkan', () => persist(formData), [String(formData.get('slug') ?? '')]);
}

export async function updateArticle(formData: FormData) {
  await requireAdmin();
  const newSlug = String(formData.get('slug') ?? '');
  const old = await db.orm.public.Post.where({ id: Number(formData.get('id')) }).first().catch(() => null);
  return run('memperbarui', async () => {
    const id = Number(formData.get('id'));
    if (!Number.isInteger(id) || id < 1) throw new Error('Artikel tidak ditemukan.');
    return persist(formData, id);
  }, [newSlug, ...(old ? [old.slug] : [])]);
}

export async function deleteArticle(formData: FormData) {
  await requireAdmin();
  const old = await db.orm.public.Post.where({ id: Number(formData.get('id')) }).first().catch(() => null);
  return run('menghapus', async () => {
    const id = Number(formData.get('id'));
    if (!Number.isInteger(id) || id < 1) throw new Error('Artikel tidak ditemukan.');
    const post = await db.orm.public.Post.where({ id }).first();
    if (!post) throw new Error('Artikel tidak ditemukan.');
    const assets = await db.orm.public.MediaAsset.where((asset) => asset.postId.eq(id)).all();
    for (const asset of assets) {
      await deleteMediaObject(asset.objectKey);
    }
    await db.orm.public.Post.where({ id }).delete();
    for (const asset of assets) await db.orm.public.MediaAsset.where({ id: asset.id }).delete();
  }, old ? [old.slug] : []);
}

export async function setArticlePublished(formData: FormData) {
  return run('memperbarui', async () => {
    const id = Number(formData.get('id'));
    if (!Number.isInteger(id) || id < 1) throw new Error('Artikel tidak ditemukan.');
    const post = await db.orm.public.Post.where({ id }).first();
    if (!post) throw new Error('Artikel tidak ditemukan.');
    await db.orm.public.Post.where({ id }).update({ publishedAt: formData.get('publish') === 'on' ? post.publishedAt ?? new Date() : null });
  });
}
