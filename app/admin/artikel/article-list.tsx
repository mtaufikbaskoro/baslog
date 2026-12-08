'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Search, SlidersHorizontal, Trash2 } from 'lucide-react';
import { deleteArticle } from './actions';
import { ConfirmCrudAlertDialog, FeedbackAlertDialog } from '../_components/crud-alert-dialog';
import type { ActionResult } from '../feedback';

type Post = {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  publishedAt: string | null;
  updatedAt: string;
  categoryIds: number[];
};
type Category = { id: number; name: string };
const pageSize = 10;

export function ArticleList({ posts, categories }: { posts: Post[]; categories: Category[] }) {
  const [query, setQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [categoryIds, setCategoryIds] = useState<number[]>([]);
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState<ActionResult | null>(null);
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState<Post | null>(null);

  const filtered = useMemo(
    () =>
      posts.filter((post) => {
        const matchesQuery = `${post.title} ${post.slug}`
          .toLowerCase()
          .includes(query.trim().toLowerCase());
        const date = (post.publishedAt ?? post.updatedAt).slice(0, 10);
        const matchesDate = (!fromDate || date >= fromDate) && (!toDate || date <= toDate);
        const matchesCategory =
          categoryIds.length === 0 || categoryIds.some((id) => post.categoryIds.includes(id));
        return matchesQuery && matchesDate && matchesCategory;
      }),
    [posts, query, fromDate, toDate, categoryIds],
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visiblePosts = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const resetPage = () => setPage(1);

  async function handleDeleteConfirm() {
    if (!confirming || pending) return;
    setPending(true);
    try {
      const formData = new FormData();
      formData.set('id', String(confirming.id));
      const result = await deleteArticle(formData);
      if (result.success) setConfirming(null);
      setNotice(result);
    } catch {
      setNotice({
        success: false,
        message: 'Artikel gagal dihapus. Silakan coba lagi.',
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-xl border border-[#e8eaeb] bg-white">
      <div className="border-b border-[#eceeed] p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-sm font-semibold">Semua artikel</h2>
            <p className="mt-1 text-[11px] text-[#929791]">
              Cari dan saring artikel yang ingin Anda kelola.
            </p>
          </div>
          <span className="w-fit rounded-full bg-[#f5f3ee] px-3 py-1.5 text-[11px] text-[#777e78]">
            {posts.length} artikel tersimpan
          </span>
        </div>

        <div className="mt-5 grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-12">
          <label className="sm:col-span-2 lg:col-span-5">
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-[#858b86]">
              Cari artikel
            </span>
            <span className="flex h-10 items-center gap-2 rounded-lg border border-[#e8eae8] px-3 text-[#929791] focus-within:border-[#bd6849]">
              <Search size={15} />
              <input
                aria-label="Cari berdasarkan judul atau slug"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  resetPage();
                }}
                placeholder="Judul atau slug..."
                className="w-full bg-transparent text-xs text-[#333] outline-none placeholder:text-[#a5aaa5]"
              />
            </span>
          </label>

          <label className="lg:col-span-2">
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-[#858b86]">
              Tanggal awal
            </span>
            <input
              type="date"
              aria-label="Tanggal awal"
              value={fromDate}
              max={toDate || undefined}
              onChange={(event) => {
                setFromDate(event.target.value);
                resetPage();
              }}
              className="h-10 w-full rounded-lg border border-[#e8eae8] bg-white px-3 text-xs text-[#555b55] outline-none focus:border-[#bd6849]"
            />
          </label>

          <label className="lg:col-span-2">
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-[#858b86]">
              Tanggal akhir
            </span>
            <input
              type="date"
              aria-label="Tanggal akhir"
              value={toDate}
              min={fromDate || undefined}
              onChange={(event) => {
                setToDate(event.target.value);
                resetPage();
              }}
              className="h-10 w-full rounded-lg border border-[#e8eae8] bg-white px-3 text-xs text-[#555b55] outline-none focus:border-[#bd6849]"
            />
          </label>

          <fieldset className="min-w-0 sm:col-span-2 lg:col-span-3">
            <legend className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-[#858b86]">
              Kategori
            </legend>
            <details className="group relative">
              <summary
                aria-label="Pilih satu atau beberapa kategori"
                className="flex h-10 cursor-pointer list-none items-center justify-between rounded-lg border border-[#e8eae8] bg-white px-3 text-xs text-[#555b55] marker:hidden"
              >
                <span className="truncate">
                  {categoryIds.length ? `${categoryIds.length} kategori dipilih` : 'Semua kategori'}
                </span>
                <span aria-hidden="true" className="ml-2 text-[#929791]">
                  ⌄
                </span>
              </summary>
              <div className="absolute left-0 top-full z-20 mt-1 max-h-56 w-full min-w-48 overflow-y-auto rounded-lg border border-[#e8eae8] bg-white p-2 shadow-lg">
                {categories.length ? (
                  categories.map((category) => (
                    <label
                      key={category.id}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-xs text-[#555b55] hover:bg-[#f8f7f4]"
                    >
                      <input
                        type="checkbox"
                        aria-label={`Filter kategori ${category.name}`}
                        checked={categoryIds.includes(category.id)}
                        onChange={(event) => {
                          setCategoryIds((current) =>
                            event.target.checked
                              ? [...current, category.id]
                              : current.filter((id) => id !== category.id),
                          );
                          resetPage();
                        }}
                        className="accent-[#bd6849]"
                      />
                      {category.name}
                    </label>
                  ))
                ) : (
                  <p className="px-2 py-2 text-xs text-[#929791]">Belum ada kategori</p>
                )}
              </div>
            </details>
          </fieldset>

          <div className="flex items-end sm:col-span-2 lg:col-span-12">
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFromDate('');
                setToDate('');
                setCategoryIds([]);
                resetPage();
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-[#e8eae8] px-3 py-2.5 text-xs text-[#777e78] transition hover:bg-[#f7f8f6] hover:text-[#bd6849]"
            >
              <SlidersHorizontal size={14} /> Hapus filter
            </button>
          </div>
        </div>

        <p className="mt-4 text-[11px] text-[#929791]">
          Menampilkan{' '}
          <span className="font-medium text-[#555b55]">
            {filtered.length ? (currentPage - 1) * pageSize + 1 : 0}–
            {Math.min(currentPage * pageSize, filtered.length)}
          </span>{' '}
          dari {filtered.length} hasil
        </p>
      </div>

      {visiblePosts.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-xs">
            <thead className="bg-[#fafbf9] text-[10px] uppercase tracking-wider text-[#969c96]">
              <tr>
                <th className="px-5 py-3">Artikel</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Diubah</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {visiblePosts.map((post) => (
                <tr key={post.id} className="border-t border-[#f0f1ef]">
                  <td className="max-w-[330px] px-5 py-4">
                    <p className="truncate font-medium text-[#353a35]">{post.title}</p>
                    <p className="mt-1 truncate text-[10px] text-[#929791]">/{post.slug}</p>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap gap-1">
                      {post.categoryIds.length ? (
                        post.categoryIds.map((id) => (
                          <span
                            key={id}
                            className="rounded-full bg-[#f5f3ee] px-2 py-1 text-[10px] text-[#777e78]"
                          >
                            {categories.find((item) => item.id === id)?.name ?? 'Kategori'}
                          </span>
                        ))
                      ) : (
                        <span className="text-[#a5aaa5]">—</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] ${
                        post.publishedAt
                          ? 'bg-[#edf5ed] text-[#557a58]'
                          : 'bg-[#f4f1e9] text-[#95804f]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          post.publishedAt ? 'bg-[#6f9b71]' : 'bg-[#b99b54]'
                        }`}
                      />
                      {post.publishedAt ? 'Terbit' : 'Draft'}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-[#777e78]">
                    <time dateTime={post.updatedAt}>
                      {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(
                        new Date(post.updatedAt),
                      )}
                    </time>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <Link
                        aria-label={`Edit ${post.title}`}
                        className="rounded-md p-2 text-[#858b86] hover:bg-[#f5f3ee] hover:text-[#bd6849]"
                        href={`/admin/artikel/${post.id}`}
                      >
                        <Pencil size={15} />
                      </Link>
                      <button
                        type="button"
                        aria-label={`Hapus ${post.title}`}
                        onClick={() => setConfirming(post)}
                        className="rounded-md p-2 text-[#858b86] hover:bg-[#faeeee] hover:text-[#a84940]"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="px-6 py-14 text-center">
          <p className="text-sm font-medium text-[#555b55]">
            {posts.length ? 'Tidak ada artikel yang cocok' : 'Belum ada artikel'}
          </p>
          <p className="mt-1 text-xs text-[#929791]">
            {posts.length
              ? 'Coba ubah kata kunci atau filter yang dipilih.'
              : 'Artikel yang Anda buat akan muncul di sini.'}
          </p>
        </div>
      )}

      {filtered.length > 0 && (
        <div className="flex flex-col justify-between gap-3 border-t border-[#eceeed] px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-[11px] text-[#929791]">
            Halaman {currentPage} dari {pageCount}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Halaman sebelumnya"
              disabled={currentPage <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-[#e8eae8] px-3 py-2 text-[11px] text-[#636a64] hover:bg-[#f8f8f6] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={14} /> Sebelumnya
            </button>
            <button
              type="button"
              aria-label="Halaman berikutnya"
              disabled={currentPage >= pageCount}
              onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-[#e8eae8] px-3 py-2 text-[11px] text-[#636a64] hover:bg-[#f8f8f6] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Berikutnya <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      <ConfirmCrudAlertDialog
        open={confirming !== null}
        onOpenChange={(open) => {
          if (!open) setConfirming(null);
        }}
        variant="destructive"
        title="Hapus artikel?"
        description={
          <>
            Artikel <strong>{confirming?.title}</strong> akan dihapus.
          </>
        }
        confirmLabel="Ya, hapus"
        pendingLabel="Menghapus…"
        pending={pending}
        onConfirm={handleDeleteConfirm}
      />

      <FeedbackAlertDialog result={notice} onClose={() => setNotice(null)} />
    </section>
  );
}
