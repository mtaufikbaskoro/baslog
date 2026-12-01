'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal } from 'lucide-react';
import { deleteArticle } from './actions';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import type { ActionResult } from '../feedback';

type Post = { id: number; title: string; slug: string; excerpt: string | null; publishedAt: string | null; updatedAt: string; categoryIds: number[] };
type Category = { id: number; name: string };
const pageSize = 10;

export function ArticleList({ posts, categories }: { posts: Post[]; categories: Category[] }) {
  const [query, setQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState<ActionResult | null>(null);
  const [pending, setPending] = useState(false);
  const filtered = useMemo(() => posts.filter((post) => {
    const matchesQuery = `${post.title} ${post.slug}`.toLowerCase().includes(query.trim().toLowerCase());
    const date = (post.publishedAt ?? post.updatedAt).slice(0, 10);
    const matchesDate = (!fromDate || date >= fromDate) && (!toDate || date <= toDate);
    const matchesCategory = !categoryId || post.categoryIds.includes(Number(categoryId));
    return matchesQuery && matchesDate && matchesCategory;
  }), [posts, query, fromDate, toDate, categoryId]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visiblePosts = filtered.slice((page - 1) * pageSize, page * pageSize);
  const resetPage = () => setPage(1);

  return <section className="overflow-hidden rounded-xl border border-[#e8eaeb] bg-white">
    {notice && <div className="p-4"><Alert variant={notice.success ? 'success' : 'destructive'}><AlertTitle>{notice.success ? 'Berhasil' : 'Gagal'}</AlertTitle><AlertDescription>{notice.message}</AlertDescription></Alert></div>}
    <div className="border-b border-[#eceeed] p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><h2 className="text-sm font-semibold">Semua artikel</h2><p className="mt-1 text-[11px] text-[#929791]">Cari dan saring artikel yang ingin Anda kelola.</p></div><span className="w-fit rounded-full bg-[#f5f3ee] px-3 py-1.5 text-[11px] text-[#777e78]">{posts.length} artikel tersimpan</span></div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="sm:col-span-2"><span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-[#858b86]">Cari artikel</span><span className="flex items-center gap-2 rounded-lg border border-[#e8eae8] px-3 py-2.5 text-[#929791]"><Search size={15}/><input aria-label="Cari berdasarkan judul atau slug" value={query} onChange={(event) => { setQuery(event.target.value); resetPage(); }} placeholder="Judul atau slug..." className="w-full bg-transparent text-xs text-[#333] outline-none placeholder:text-[#a5aaa5]" /></span></label>
        <label><span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-[#858b86]">Tanggal awal</span><input type="date" aria-label="Tanggal awal" value={fromDate} max={toDate || undefined} onChange={(event) => { setFromDate(event.target.value); resetPage(); }} className="w-full rounded-lg border border-[#e8eae8] bg-white px-3 py-2.5 text-xs text-[#555b55] outline-none focus:border-[#bd6849]" /></label>
        <label><span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-[#858b86]">Tanggal akhir</span><input type="date" aria-label="Tanggal akhir" value={toDate} min={fromDate || undefined} onChange={(event) => { setToDate(event.target.value); resetPage(); }} className="w-full rounded-lg border border-[#e8eae8] bg-white px-3 py-2.5 text-xs text-[#555b55] outline-none focus:border-[#bd6849]" /></label>
        <label className="sm:col-span-2 lg:col-span-1"><span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-[#858b86]">Kategori</span><select aria-label="Filter kategori" value={categoryId} onChange={(event) => { setCategoryId(event.target.value); resetPage(); }} className="w-full rounded-lg border border-[#e8eae8] bg-white px-3 py-2.5 text-xs text-[#555b55] outline-none focus:border-[#bd6849]"><option value="">Semua kategori</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <div className="flex items-end"><button type="button" onClick={() => { setQuery(''); setFromDate(''); setToDate(''); setCategoryId(''); resetPage(); }} className="inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs text-[#777e78] transition hover:bg-[#f7f8f6] hover:text-[#bd6849]"><SlidersHorizontal size={14}/> Hapus filter</button></div>
      </div>
      <p className="mt-4 text-[11px] text-[#929791]">Menampilkan <span className="font-medium text-[#555b55]">{filtered.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filtered.length)}</span> dari {filtered.length} hasil</p>
    </div>
    {visiblePosts.length ? <div className="overflow-x-auto"><table className="w-full min-w-[740px] text-left text-xs"><thead className="bg-[#fafbf9] text-[10px] uppercase tracking-wider text-[#969c96]"><tr><th className="px-5 py-3">Artikel</th><th className="px-4 py-3">Kategori</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Diubah</th><th className="px-5 py-3 text-right">Aksi</th></tr></thead><tbody>{visiblePosts.map((post) => <tr key={post.id} className="border-t border-[#f0f1ef]"><td className="max-w-[330px] px-5 py-4"><p className="truncate font-medium text-[#353a35]">{post.title}</p><p className="mt-1 truncate text-[10px] text-[#929791]">/{post.slug}</p></td><td className="px-4 py-4"><div className="flex flex-wrap gap-1">{post.categoryIds.length ? post.categoryIds.map((id) => <span key={id} className="rounded-full bg-[#f5f3ee] px-2 py-1 text-[10px] text-[#777e78]">{categories.find((item) => item.id === id)?.name ?? 'Kategori'}</span>) : <span className="text-[#a5aaa5]">—</span>}</div></td><td className="px-4 py-4"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] ${post.publishedAt ? 'bg-[#edf5ed] text-[#557a58]' : 'bg-[#f4f1e9] text-[#95804f]'}`}><span className={`h-1.5 w-1.5 rounded-full ${post.publishedAt ? 'bg-[#6f9b71]' : 'bg-[#b99b54]'}`} />{post.publishedAt ? 'Terbit' : 'Draft'}</span></td><td className="whitespace-nowrap px-4 py-4 text-[#777e78]"><time dateTime={post.updatedAt}>{new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(post.updatedAt))}</time></td><td className="px-5 py-4 text-right"><div className="inline-flex items-center gap-3"><Link className="font-medium text-[#8b5e49] hover:underline" href={`/admin/artikel/${post.id}`}>Edit</Link><form action={async (data) => { if (!window.confirm(`Hapus artikel “${post.title}”?`)) return; setPending(true); const result = await deleteArticle(data); setNotice(result); setPending(false); }}>{/* Confirmation intentionally happens before invoking the server action. */}<input type="hidden" name="id" value={post.id} /><button disabled={pending} className="text-red-700 disabled:opacity-50">{pending ? 'Menghapus…' : 'Hapus'}</button></form></div></td></tr>)}</tbody></table></div> : <div className="px-6 py-14 text-center"><p className="text-sm font-medium text-[#555b55]">{posts.length ? 'Tidak ada artikel yang cocok' : 'Belum ada artikel'}</p><p className="mt-1 text-xs text-[#929791]">{posts.length ? 'Coba ubah kata kunci atau filter yang dipilih.' : 'Artikel yang Anda buat akan muncul di sini.'}</p></div>}
    {filtered.length > 0 && <div className="flex flex-col justify-between gap-3 border-t border-[#eceeed] px-5 py-4 sm:flex-row sm:items-center"><p className="text-[11px] text-[#929791]">Halaman {page} dari {pageCount}</p><div className="flex items-center gap-2"><button type="button" aria-label="Halaman sebelumnya" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="inline-flex items-center gap-1 rounded-lg border border-[#e8eae8] px-3 py-2 text-[11px] text-[#636a64] hover:bg-[#f8f8f6] disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft size={14}/> Sebelumnya</button><button type="button" aria-label="Halaman berikutnya" disabled={page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))} className="inline-flex items-center gap-1 rounded-lg border border-[#e8eae8] px-3 py-2 text-[11px] text-[#636a64] hover:bg-[#f8f8f6] disabled:cursor-not-allowed disabled:opacity-40">Berikutnya <ChevronRight size={14}/></button></div></div>}
  </section>;
}
