'use client';

import FadeImage from '@/components/fade-image';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Clock3, Search } from 'lucide-react';

type Post = { id: number; title: string; slug: string; excerpt: string | null; publishedAt: string | null; coverAssetId: number | null; featuredImage: string | null; categoryIds: number[] };
type Category = { id: number; name: string };
const pageSize = 12;

function formatDate(date: string) {
  return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date(date));
}

export default function StoriesList({ posts, categories, assetUrls, assetAlts }: { posts: Post[]; categories: Category[]; assetUrls: Record<string, string>; assetAlts?: Record<string, string> }) {
  const [query, setQuery] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [categoryIds, setCategoryIds] = useState<number[]>([]);
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const filtered = useMemo(() => posts.filter((post) => {
    const textMatch = `${post.title} ${post.slug}`.toLocaleLowerCase('id-ID').includes(query.trim().toLocaleLowerCase('id-ID'));
    const published = post.publishedAt ? new Date(post.publishedAt).toISOString().slice(0, 10) : '';
    return textMatch && (!from || published >= from) && (!to || published <= to) && (!categoryIds.length || categoryIds.some((id) => post.categoryIds.includes(id)));
  }), [posts, query, from, to, categoryIds]);

  return <>
    <div className="mb-7 grid gap-3 rounded-xl border border-[#e9e7e1] bg-white/70 p-4 sm:grid-cols-2 lg:grid-cols-5">
      <label className="lg:col-span-2"><span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-[#858b86]">Cari cerita</span><span className="flex items-center gap-2 rounded-lg border border-[#e8eae8] px-3 py-2.5 text-[#929791]"><Search size={15}/><input aria-label="Cari berdasarkan judul atau slug" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Judul atau slug..." className="w-full bg-transparent text-xs text-[#333] outline-none placeholder:text-[#a5aaa5]" /></span></label>
      <label><span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-[#858b86]">Dari tanggal</span><input aria-label="Tanggal mulai" type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="w-full rounded-lg border border-[#e8eae8] bg-white px-3 py-2.5 text-xs text-[#555b55]" /></label>
      <label><span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-[#858b86]">Sampai tanggal</span><input aria-label="Tanggal akhir" type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} className="w-full rounded-lg border border-[#e8eae8] bg-white px-3 py-2.5 text-xs text-[#555b55]" /></label>
      <fieldset className="min-w-0"><legend className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-[#858b86]">Kategori</legend><details className="group relative"><summary aria-label="Pilih satu atau beberapa kategori" className="flex min-h-[38px] cursor-pointer list-none items-center justify-between rounded-lg border border-[#e8eae8] bg-white px-3 py-2.5 text-xs text-[#555b55] marker:hidden"><span className="truncate">{categoryIds.length ? `${categoryIds.length} kategori dipilih` : 'Semua kategori'}</span><span aria-hidden="true" className="ml-2 text-[#929791]">⌄</span></summary><div className="absolute left-0 top-full z-20 mt-1 max-h-56 w-full min-w-48 overflow-y-auto rounded-lg border border-[#e8eae8] bg-white p-2 shadow-lg">{categories.length ? categories.map((category) => <label key={category.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-xs text-[#555b55] hover:bg-[#f8f7f4]"><input type="checkbox" checked={categoryIds.includes(category.id)} onChange={(event) => setCategoryIds((current) => event.target.checked ? [...current, category.id] : current.filter((id) => id !== category.id))} />{category.name}</label>) : <p className="px-2 py-2 text-xs text-[#929791]">Belum ada kategori</p>}</div></details></fieldset>
    </div>
    {filtered.length ? <>
      <p className="mb-6 text-xs text-[#85867d]">{filtered.length} cerita</p>
      <div className="grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.slice(0, visibleCount).map((post, index) => <article key={post.id} className="group"><Link href={`/cerita/${post.slug}`} className="block">
          <div className="relative mb-5 aspect-[1.42] overflow-hidden bg-[#e9dfd2]">
            {post.coverAssetId && assetUrls[post.coverAssetId] ? <FadeImage fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" quality={75} loading={index < 3 ? 'eager' : 'lazy'} fetchPriority={index === 0 ? 'high' : 'auto'} src={assetUrls[post.coverAssetId]} alt={assetAlts?.[post.coverAssetId] || post.title} className="object-cover transition duration-500 group-hover:scale-105" /> : post.featuredImage ? <FadeImage fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" quality={75} loading={index < 3 ? 'eager' : 'lazy'} fetchPriority={index === 0 ? 'high' : 'auto'} src={`https://images.unsplash.com/${post.featuredImage}?auto=format&fit=crop&w=1200&q=85`} alt={post.title} className="object-cover transition duration-500 group-hover:scale-105" /> : <div className="absolute inset-0 bg-[#e9dfd2]" />}
          </div>
          <div className="mb-3 flex flex-wrap items-center gap-2 text-[9px] font-semibold tracking-[.16em] text-[#bd6849]"><span>CERITA</span><span className="text-[#b5b3aa]">·</span><time className="text-[#8b8b81]" dateTime={post.publishedAt ?? undefined}>{post.publishedAt ? formatDate(post.publishedAt) : ''}</time></div>
          {post.categoryIds.length > 0 && <div className="mb-2 flex flex-wrap gap-1.5">{post.categoryIds.map((id) => <span key={id} className="rounded-full bg-[#f1f0eb] px-2.5 py-1 text-[9px] font-medium text-[#8b5e49]">{categories.find((category) => category.id === id)?.name ?? 'Kategori'}</span>)}</div>}
          <h2 className="font-serif text-[22px] leading-snug tracking-tight transition group-hover:text-[#bd6849]">{post.title}</h2><p className="mt-2 text-xs leading-6 text-[#77786e]">{post.excerpt ?? 'Baca cerita selengkapnya.'}</p><div className="mt-4 flex items-center gap-1.5 text-[10px] text-[#8b8b81]"><Clock3 size={12}/>Baslog</div>
        </Link></article>)}
      </div>
      {visibleCount < filtered.length && <div className="mt-10 text-center"><button type="button" onClick={() => setVisibleCount((count) => count + pageSize)} className="rounded-full border border-[#d9d7cf] px-5 py-3 text-xs font-medium transition hover:bg-[#eeede7]">Muat cerita lainnya</button></div>}
    </> : <div className="border border-dashed border-[#d9d7cf] px-6 py-16 text-center"><h2 className="font-serif text-2xl">{posts.length ? 'Tidak ada cerita yang cocok' : 'Belum ada cerita yang terbit'}</h2><p className="mt-2 text-xs text-[#77786e]">{posts.length ? 'Coba ubah kata kunci atau pilihan filter.' : 'Cerita terbaru akan muncul di sini setelah dipublikasikan.'}</p></div>}
  </>;
}
