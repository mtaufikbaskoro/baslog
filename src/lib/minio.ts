import 'server-only';
import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const endpoint = process.env.MINIO_ENDPOINT;
const bucket = process.env.MINIO_BUCKET;
const accessKeyId = process.env.MINIO_ACCESS_KEY;
const secretAccessKey = process.env.MINIO_SECRET_KEY;

function client() {
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    throw new Error('MinIO is not configured.');
  }
  return new S3Client({
    endpoint,
    region: process.env.MINIO_REGION || 'us-east-1',
    forcePathStyle: true,
    credentials: { accessKeyId, secretAccessKey },
  });
}

export function createMediaKey(postId: number, mimeType: string) {
  const extension = mimeType === 'image/jpeg' ? 'jpg' : mimeType.split('/')[1];
  return `posts/${postId}/${crypto.randomUUID()}.${extension}`;
}

export async function createUploadUrl(key: string, mimeType: string, sizeBytes: number) {
  const s3 = client();
  const command = new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: mimeType, ContentLength: sizeBytes });
  return getSignedUrl(s3, command, { expiresIn: 300 });
}

export async function deleteMediaObject(key: string) {
  await client().send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

export async function uploadMediaFile(postId: number, file: File) {
  const key = createMediaKey(postId, file.type);
  await client().send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: new Uint8Array(await file.arrayBuffer()), ContentType: file.type, ContentLength: file.size }));
  return key;
}

export function mediaUrl(key: string) {
  const base = process.env.MINIO_PUBLIC_BASE_URL;
  if (!base) throw new Error('MinIO public URL is not configured.');
  return `${base.replace(/\/$/, '')}/${key.split('/').map(encodeURIComponent).join('/')}`;
}
