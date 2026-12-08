'use client';

import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { FolderOpen, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { createCategory, deleteCategory, updateCategory } from './actions';
import { ConfirmCrudAlertDialog, FeedbackAlertDialog } from '../_components/crud-alert-dialog';
import type { ActionResult } from '../feedback';

type Category = { id: number; name: string; slug: string; postCount: number };
type CategoryFormValues = { name: string; slug: string };

const inputClass = 'mt-1.5 w-full rounded-lg border border-[#e5e7e4] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#bd6849] disabled:opacity-60';

function toSlug(value: string) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function CategoryTable({ categories }: { categories: Category[] }) {
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Category | null>(null);
  const [adding, setAdding] = useState(false);
  const [confirming, setConfirming] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState<ActionResult | null>(null);

  const filtered = useMemo(
    () =>
      categories.filter((category) =>
        `${category.name} ${category.slug}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [categories, query],
  );

  async function handleDeleteConfirm() {
    if (!confirming || deleting) return;
    setDeleting(true);
    try {
      const formData = new FormData();
      formData.set('id', String(confirming.id));
      const result = await deleteCategory(formData);
      if (result.success) setConfirming(null);
      setNotice(result);
    } catch {
      setNotice({
        success: false,
        message: 'Terjadi kendala saat menghapus kategori. Silakan coba lagi.',
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-[#e8eaeb] bg-white shadow-sm shadow-[#222722]/[.02]">
      <div className="flex flex-col justify-between gap-4 border-b border-[#eceeed] px-5 py-5 sm:flex-row sm:items-center sm:px-6">
        <div>
          <h2 className="text-sm font-semibold">Daftar kategori</h2>
          <p className="mt-1 text-[11px] text-[#929791]">Cari, tambah, dan perbarui kategori artikel.</p>
        </div>
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="inline-flex w-fit items-center gap-2 rounded-lg bg-[#30342d] px-4 py-2.5 text-xs font-medium text-white transition hover:bg-[#bd6849]"
        >
          <Plus size={15} /> Tambah kategori
        </button>
      </div>

      <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <label className="flex max-w-sm items-center gap-2 rounded-lg border border-[#e8eae8] px-3 py-2 text-[#929791]">
          <Search size={15} />
          <input
            aria-label="Cari kategori"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari nama atau slug..."
            className="w-full bg-transparent text-xs text-[#333] outline-none placeholder:text-[#a5aaa5]"
          />
        </label>
        <span className="text-[11px] text-[#929791]">{filtered.length} hasil ditemukan</span>
      </div>

      {filtered.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left">
            <thead>
              <tr className="bg-[#fafbf9] text-[10px] font-medium uppercase tracking-wider text-[#969c96]">
                <th className="px-6 py-3">Kategori</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Artikel</th>
                <th className="px-6 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((category) => (
                <tr key={category.id} className="border-t border-[#f0f1ef] text-xs">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f5f0e9] text-[#a87854]">
                        <FolderOpen size={16} />
                      </span>
                      <span className="font-medium text-[#353a35]">{category.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-[#777e78]">/{category.slug}</td>
                  <td className="px-4 py-4 text-[#777e78]">{category.postCount}</td>
                  <td className="px-6 py-4 text-right">
                    <div className="inline-flex gap-1">
                      <button
                        type="button"
                        aria-label={`Edit ${category.name}`}
                        onClick={() => setEditing(category)}
                        className="rounded-md p-2 text-[#858b86] hover:bg-[#f5f3ee] hover:text-[#bd6849]"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus ${category.name}`}
                        onClick={() => setConfirming(category)}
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
        <div className="px-6 py-14 text-center text-xs text-[#929791]">
          {categories.length
            ? 'Tidak ada kategori yang cocok.'
            : 'Belum ada kategori. Tambahkan kategori pertama Anda.'}
        </div>
      )}

      {(adding || editing) && (
        <CategoryDialog
          key={editing?.id ?? 'new'}
          category={editing}
          onClose={() => {
            setAdding(false);
            setEditing(null);
          }}
          onResult={setNotice}
        />
      )}

      <ConfirmCrudAlertDialog
        open={confirming !== null}
        onOpenChange={(open) => {
          if (!open) setConfirming(null);
        }}
        variant="destructive"
        title="Hapus kategori?"
        description={
          <>
            Kategori <strong>{confirming?.name}</strong> akan dihapus. Kategori yang masih digunakan
            artikel tidak dapat dihapus.
          </>
        }
        confirmLabel="Ya, hapus"
        pendingLabel="Menghapus…"
        pending={deleting}
        onConfirm={handleDeleteConfirm}
      />

      <FeedbackAlertDialog result={notice} onClose={() => setNotice(null)} />
    </section>
  );
}

function CategoryDialog({
  category,
  onClose,
  onResult,
}: {
  category: Category | null;
  onClose: () => void;
  onResult: (result: ActionResult) => void;
}) {
  const [slugCustomized, setSlugCustomized] = useState(Boolean(category));
  const {
    register,
    handleSubmit,
    setValue,
    formState: { isSubmitting },
  } = useForm<CategoryFormValues>({
    defaultValues: {
      name: category?.name ?? '',
      slug: category?.slug ?? '',
    },
  });

  const action = category ? updateCategory : createCategory;

  const onSubmit = handleSubmit(async (values) => {
    try {
      const formData = new FormData();
      if (category) formData.set('id', String(category.id));
      formData.set('name', values.name);
      formData.set('slug', values.slug);
      const result = await action(formData);
      if (result.success) onClose();
      onResult(result);
    } catch {
      onResult({
        success: false,
        message: `Terjadi kendala saat ${category ? 'memperbarui' : 'menambahkan'} kategori. Silakan coba lagi.`,
      });
    }
  });

  const nameField = register('name', { required: true, maxLength: 100 });
  const slugField = register('slug', { required: true });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#20231f]/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-dialog-title"
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl sm:p-7"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-[#bd6849]">
              Kategori artikel
            </p>
            <h2 id="category-dialog-title" className="mt-1 font-serif text-2xl">
              {category ? 'Edit kategori' : 'Tambah kategori'}
            </h2>
            <p className="mt-1 text-xs text-[#929791]">Tentukan nama kategori dan URL slug.</p>
          </div>
          <button
            type="button"
            aria-label="Tutup"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-md p-2 text-[#858b86] hover:bg-[#f5f5f2] disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <label className="block text-xs font-medium text-[#555b55]">
            Nama kategori<span className="text-[#bd6849]"> *</span>
            <input
              {...nameField}
              required
              maxLength={100}
              disabled={isSubmitting}
              onChange={(event) => {
                void nameField.onChange(event);
                if (!slugCustomized) {
                  setValue('slug', toSlug(event.target.value), { shouldDirty: true });
                }
              }}
              placeholder="Contoh: Teknologi"
              className={inputClass}
            />
          </label>

          <label className="block text-xs font-medium text-[#555b55]">
            Slug<span className="text-[#bd6849]"> *</span>
            <input
              {...slugField}
              required
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              disabled={isSubmitting}
              onChange={(event) => {
                setSlugCustomized(true);
                void slugField.onChange(event);
              }}
              placeholder="teknologi"
              className={inputClass}
            />
            <span className="mt-1 block text-[10px] font-normal text-[#929791]">
              Digunakan pada URL, misalnya /kategori/teknologi.
            </span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-lg border border-[#e5e7e4] px-4 py-2.5 text-xs disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-[#30342d] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#bd6849] disabled:opacity-50"
            >
              {isSubmitting
                ? 'Menyimpan…'
                : category
                  ? 'Simpan perubahan'
                  : 'Tambah kategori'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
