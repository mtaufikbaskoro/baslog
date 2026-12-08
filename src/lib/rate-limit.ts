import 'server-only';
import { createHash } from 'node:crypto';
import { headers } from 'next/headers';

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

/** Hash IP agar IP mentah tidak disimpan, bahkan di memori. */
export async function clientKey(): Promise<string> {
  const list = await headers();
  const ip = list.get('x-forwarded-for')?.split(',')[0]?.trim() || list.get('x-real-ip') || 'unknown';
  return createHash('sha256').update(`${process.env.SESSION_SECRET ?? ''}:${ip}`).digest('hex').slice(0, 24);
}

export async function clientIp(): Promise<string | undefined> {
  const list = await headers();
  return list.get('x-forwarded-for')?.split(',')[0]?.trim() || list.get('x-real-ip') || undefined;
}

/**
 * Pembatas laju sederhana di memori proses (best-effort; pada serverless/multi-instance
 * batasnya per instance). Mengembalikan false bila batas terlampaui.
 */
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (buckets.size > 5000) for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}

/** Hanya path internal relatif yang diizinkan untuk parameter `next`. */
export function safeNext(value: unknown, fallback = '/'): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return fallback;
  return value;
}
