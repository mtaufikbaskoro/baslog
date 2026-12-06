import { NextResponse } from 'next/server';
import { connection } from 'next/server';
import { db } from '@/src/prisma/db';
import { getSessionUser } from '@/src/lib/session';
import { downloadMediaObject } from '@/src/lib/media-storage';

export async function GET(_request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  try {
    await connection();
    const { key: parts } = await params;
    const key = parts.join('/');
    if (!key.startsWith('posts/') || key.includes('..')) return new Response('Not found', { status: 404 });
    const asset = await db.orm.public.MediaAsset.where({ objectKey: key }).first();
    if (!asset) return new Response('Not found', { status: 404 });
    const post = await db.orm.public.Post.where({ id: asset.postId }).first();
    if (!post) return new Response('Not found', { status: 404 });
    if (!post.publishedAt) {
      const user = await getSessionUser();
      if (!user || user.role !== 'admin') return new Response('Not found', { status: 404 });
    }
    const body = await downloadMediaObject(key);
    const arrayBuffer = new Uint8Array(body).buffer as ArrayBuffer;
    return new NextResponse(arrayBuffer, { headers: { 'Content-Type': asset.mimeType, 'Content-Length': String(body.byteLength), 'Cache-Control': post.publishedAt ? 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' : 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
  } catch {
    return new Response('Media unavailable', { status: 503 });
  }
}
