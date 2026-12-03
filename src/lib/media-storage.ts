import 'server-only';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

type StorageProvider = 'minio' | 'supabase';

const provider = (process.env.MEDIA_STORAGE_PROVIDER || 'minio') as StorageProvider;
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseBucket = process.env.SUPABASE_STORAGE_BUCKET;
const minioEndpoint = process.env.MINIO_ENDPOINT;
const minioBucket = process.env.MINIO_BUCKET;
const minioAccessKey = process.env.MINIO_ACCESS_KEY;
const minioSecretKey = process.env.MINIO_SECRET_KEY;

function getSupabase(): { url: string; key: string; bucket: string } {
  if (!supabaseUrl || !supabaseServiceRoleKey || !supabaseBucket) {
    throw new Error('Supabase Storage is not configured.');
  }
  return { url: supabaseUrl.replace(/\/$/, ''), key: supabaseServiceRoleKey, bucket: supabaseBucket };
}

function getMinio(): { client: S3Client; bucket: string } {
  if (!minioEndpoint || !minioBucket || !minioAccessKey || !minioSecretKey) {
    throw new Error('MinIO is not configured.');
  }
  return {
    client: new S3Client({ endpoint: minioEndpoint, region: process.env.MINIO_REGION || 'us-east-1', forcePathStyle: true, credentials: { accessKeyId: minioAccessKey, secretAccessKey: minioSecretKey } }),
    bucket: minioBucket,
  };
}

function ensureProvider() {
  if (provider !== 'minio' && provider !== 'supabase') throw new Error('Media storage provider is invalid.');
}

export function createMediaKey(postId: number, mimeType: string) {
  const extension = mimeType === 'image/jpeg' ? 'jpg' : mimeType.split('/')[1];
  return `posts/${postId}/${crypto.randomUUID()}.${extension}`;
}

export async function createUploadUrl(key: string, mimeType: string, sizeBytes: number) {
  ensureProvider();
  if (provider === 'supabase') {
    const { url, key: apiKey, bucket } = getSupabase();
    const response = await fetch(`${url}/storage/v1/object/upload/sign/${encodeURIComponent(bucket)}/${key.split('/').map(encodeURIComponent).join('/')}`, {
      method: 'POST', headers: { apikey: apiKey, Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ upsert: false }), cache: 'no-store',
    });
    const result = await response.json() as { url?: string };
    if (!response.ok || !result.url) throw new Error('Media upload URL creation failed.');
    return result.url.startsWith('http') ? result.url : `${url}/storage/v1${result.url}`;
  }
  const { client, bucket } = getMinio();
  return getSignedUrl(client, new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: mimeType, ContentLength: sizeBytes }), { expiresIn: 300 });
}

export async function uploadMediaFile(postId: number, file: File) {
  ensureProvider();
  const key = createMediaKey(postId, file.type);
  const body = new Uint8Array(await file.arrayBuffer());
  if (provider === 'supabase') {
    const { url, key: apiKey, bucket } = getSupabase();
    const response = await fetch(`${url}/storage/v1/object/${encodeURIComponent(bucket)}/${key.split('/').map(encodeURIComponent).join('/')}`, {
      method: 'POST',
      headers: { apikey: apiKey, Authorization: `Bearer ${apiKey}`, 'Content-Type': file.type, 'x-upsert': 'false' },
      body,
      cache: 'no-store',
    });
    if (!response.ok) throw new Error('Media upload failed.');
  } else {
    const { client, bucket } = getMinio();
    await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: file.type, ContentLength: file.size }));
  }
  return key;
}

export async function deleteMediaObject(key: string) {
  ensureProvider();
  if (provider === 'supabase') {
    const { url, key: apiKey, bucket } = getSupabase();
    const response = await fetch(`${url}/storage/v1/object/${encodeURIComponent(bucket)}`, {
      method: 'DELETE', headers: { apikey: apiKey, Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefixes: [key] }), cache: 'no-store',
    });
    if (!response.ok) throw new Error('Media deletion failed.');
  } else {
    const { client, bucket } = getMinio();
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  }
}

export async function downloadMediaObject(key: string) {
  ensureProvider();
  if (provider === 'supabase') {
    const { url, key: apiKey, bucket } = getSupabase();
    const response = await fetch(`${url}/storage/v1/object/${encodeURIComponent(bucket)}/${key.split('/').map(encodeURIComponent).join('/')}`, {
      headers: { apikey: apiKey, Authorization: `Bearer ${apiKey}` }, cache: 'no-store',
    });
    if (!response.ok) throw new Error('Media unavailable.');
    return new Uint8Array(await response.arrayBuffer());
  }
  const { client, bucket } = getMinio();
  const object = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  if (!object.Body) throw new Error('Media unavailable.');
  return object.Body.transformToByteArray();
}
