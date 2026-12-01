import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { NextResponse } from 'next/server';
import { connection } from 'next/server';
import { db } from '@/src/prisma/db';
import { getSessionUser } from '@/app/lib/session';

const client = () => {
  const { MINIO_ENDPOINT, MINIO_BUCKET, MINIO_ACCESS_KEY, MINIO_SECRET_KEY } = process.env;
  if (!MINIO_ENDPOINT || !MINIO_BUCKET || !MINIO_ACCESS_KEY || !MINIO_SECRET_KEY) throw new Error('Media storage unavailable.');
  return { s3: new S3Client({ endpoint: MINIO_ENDPOINT, region: process.env.MINIO_REGION || 'us-east-1', forcePathStyle: true, credentials: { accessKeyId: MINIO_ACCESS_KEY, secretAccessKey: MINIO_SECRET_KEY } }), bucket: MINIO_BUCKET };
};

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
    const { s3, bucket } = client();
    const object = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    if (!object.Body) return new Response('Not found', { status: 404 });
    const body = await object.Body.transformToByteArray();
    const arrayBuffer = new Uint8Array(body).buffer as ArrayBuffer;
    return new NextResponse(arrayBuffer, { headers: { 'Content-Type': asset.mimeType, 'Content-Length': String(body.byteLength), 'Cache-Control': 'public, max-age=3600', 'X-Content-Type-Options': 'nosniff' } });
  } catch {
    return new Response('Media unavailable', { status: 503 });
  }
}
