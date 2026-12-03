import { NextResponse } from 'next/server';
import { getSessionUser } from '@/src/lib/session';
import { db } from '@/src/prisma/db';
import { createMediaKey, createUploadUrl } from '@/src/lib/media-storage';

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== 'admin') return NextResponse.json({ message: 'Anda tidak memiliki izin untuk mengunggah gambar.' }, { status: 401 });
    const body: unknown = await request.json();
    if (!body || typeof body !== 'object') return NextResponse.json({ message: 'Data upload tidak valid.' }, { status: 400 });
    const data = body as Record<string, unknown>;
    const postId = Number(data.postId);
    const mimeType = data.mimeType;
    const sizeBytes = Number(data.sizeBytes);
    const width = data.width == null ? null : Number(data.width);
    const height = data.height == null ? null : Number(data.height);
    const originalName = typeof data.originalName === 'string' ? data.originalName.slice(0, 255) : null;
    const altText = typeof data.altText === 'string' ? data.altText.slice(0, 500) : null;
    if (!Number.isInteger(postId) || postId < 1 || typeof mimeType !== 'string' || !['image/jpeg', 'image/png', 'image/webp'].includes(mimeType) || !Number.isInteger(sizeBytes) || sizeBytes < 1 || sizeBytes > 1024 * 1024) {
      return NextResponse.json({ message: 'Gunakan gambar JPEG, PNG, atau WebP dengan ukuran maksimal 1 MB.' }, { status: 400 });
    }
    if (![width, height].every((value) => value === null || (Number.isInteger(value) && value > 0 && value <= 12000))) return NextResponse.json({ message: 'Dimensi gambar tidak valid.' }, { status: 400 });
    const post = await db.orm.public.Post.where({ id: postId }).first();
    if (!post) return NextResponse.json({ message: 'Simpan artikel sebagai draft sebelum mengunggah gambar.' }, { status: 404 });
    const key = createMediaKey(postId, mimeType);
    const uploadUrl = await createUploadUrl(key, mimeType, sizeBytes);
    const asset = await db.orm.public.MediaAsset.create({ objectKey: key, originalName, mimeType, sizeBytes: BigInt(sizeBytes), width, height, altText, postId });
    return NextResponse.json({ assetId: asset.id, key, uploadUrl });
  } catch (error) {
    if (error instanceof Error && ['MinIO is not configured.', 'Supabase Storage is not configured.'].includes(error.message)) {
      return NextResponse.json({ message: 'Penyimpanan gambar belum dikonfigurasi.' }, { status: 503 });
    }
    return NextResponse.json({ message: 'Upload gambar gagal disiapkan. Silakan coba lagi.' }, { status: 500 });
  }
}
