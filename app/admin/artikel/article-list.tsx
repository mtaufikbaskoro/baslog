'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { deleteArticle, setArticlePublished } from './actions';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import type { ActionResult } from '../feedback';

type Post = { id: number; title: string; slug: string; excerpt: string | null; publishedAt: string | null; updatedAt: string };

export function ArticleList({ posts }: { posts: Post[] }) {
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState<ActionResult | null>(null);
  const [pending, setPending] = useState(false);
  const filtered = useMemo(() => posts.filter((post) => `${post.title} ${post.slug}`.toLowerCase().includes(query.toLowerCase())), [posts, query]);
  return <section className="overflow-hidden rounded-xl border border-[#e8eaeb] bg-white">{notice && <div className="p-4"><Alert variant={notice.success ? 'success' : 'destructive'}><AlertTitle>{notice.success ? 'Berhasil' : 'Gagal'}</AlertTitle><AlertDescription>{notice.message}</AlertDescription></Alert></div>}<div className="border-b p-4"><label className="text-xs">Cari artikel<input aria-label="Cari artikel" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Judul atau slug" className="ml-3 rounded border px-3 py-2" /></label></div>{filtered.length ? <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-xs"><thead className="bg-[#fafbf9] text-[10px] uppercase text-[#969c96]"><tr><th className="px-5 py-3">Artikel</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Diubah</th><th className="px-5 py-3 text-right">Aksi</th></tr></thead><tbody>{filtered.map((post) => <tr key={post.id} className="border-t"><td className="px-5 py-4"><p className="font-medium">{post.title}</p><p className="mt-1 text-[10px] text-[#929791]">/{post.slug} · {post.excerpt ?? 'Tanpa ringkasan'}</p></td><td className="px-4 py-4">{post.publishedAt ? 'Terbit' : 'Draft'}</td><td className="px-4 py-4"><time dateTime={post.updatedAt}>{post.updatedAt.slice(0, 10)}</time></td><td className="px-5 py-4 text-right"><div className="inline-flex gap-3"><Link className="text-[#8b5e49]" href={`/admin/artikel/${post.id}`}>Edit</Link><form action={async (data) => { if (!window.confirm(`Hapus artikel “${post.title}”?`)) return; setPending(true); const result = await deleteArticle(data); setNotice(result); setPending(false); }}>{/* Confirmation intentionally happens before invoking the server action. */}<input type="hidden" name="id" value={post.id} /><button disabled={pending} className="text-red-700 disabled:opacity-50">{pending ? 'Menghapus…' : 'Hapus'}</button></form></div></td></tr>)}</tbody></table></div> : <p className="p-12 text-center text-sm text-[#929791]">{posts.length ? 'Tidak ada artikel yang cocok.' : 'Belum ada artikel.'}</p>}</section>;
}
