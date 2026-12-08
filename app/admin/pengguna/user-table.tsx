'use client';

import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Pencil, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { createUser, deleteUser, updateUser } from './actions';
import { ConfirmCrudAlertDialog, FeedbackAlertDialog } from '../_components/crud-alert-dialog';
import { LocalDate } from '@/components/local-date';
import type { ActionResult } from '../feedback';

type User = {
  id: number;
  name: string | null;
  username: string | null;
  email: string;
  role: string;
  createdAt: string;
};
type UserFormValues = {
  name: string;
  username: string;
  email: string;
  role: string;
  password: string;
};

const pageSize = 8;
const inputClass =
  'mt-1.5 w-full rounded-lg border border-[#e5e7e4] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#bd6849] disabled:opacity-60';

export function UserTable({ users, currentUserId }: { users: User[]; currentUserId: number }) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<User | null>(null);
  const [adding, setAdding] = useState(false);
  const [confirming, setConfirming] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState<ActionResult | null>(null);

  const filtered = useMemo(
    () =>
      users.filter((user) =>
        `${user.name ?? ''} ${user.username ?? ''} ${user.email}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [users, query],
  );
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  async function handleDeleteConfirm() {
    if (!confirming || deleting) return;
    setDeleting(true);
    try {
      const formData = new FormData();
      formData.set('id', String(confirming.id));
      const result = await deleteUser(formData);
      if (result.success) setConfirming(null);
      setNotice(result);
    } catch {
      setNotice({
        success: false,
        message: 'Terjadi kendala saat menghapus pengguna. Silakan coba lagi.',
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-[#e8eaeb] bg-white shadow-sm shadow-[#222722]/[.02]">
      <div className="flex flex-col justify-between gap-4 border-b border-[#eceeed] px-5 py-5 sm:flex-row sm:items-center sm:px-6">
        <div>
          <h2 className="text-sm font-semibold">Daftar pengguna</h2>
          <p className="mt-1 text-[11px] text-[#929791]">Cari, tambah, dan perbarui akun pengguna.</p>
        </div>
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="inline-flex w-fit items-center gap-2 rounded-lg bg-[#30342d] px-4 py-2.5 text-xs font-medium text-white transition hover:bg-[#bd6849]"
        >
          <Plus size={15} /> Tambah pengguna
        </button>
      </div>

      <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <label className="flex max-w-sm items-center gap-2 rounded-lg border border-[#e8eae8] px-3 py-2 text-[#929791]">
          <Search size={15} />
          <input
            aria-label="Cari pengguna"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Cari nama, username, email..."
            className="w-full bg-transparent text-xs text-[#333] outline-none placeholder:text-[#a5aaa5]"
          />
        </label>
        <span className="text-[11px] text-[#929791]">{filtered.length} hasil ditemukan</span>
      </div>

      {visible.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="bg-[#fafbf9] text-[10px] font-medium uppercase tracking-wider text-[#969c96]">
                <th className="px-6 py-3">Pengguna</th>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Peran</th>
                <th className="px-4 py-3">Tanggal bergabung</th>
                <th className="px-6 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((user) => (
                <tr key={user.id} className="border-t border-[#f0f1ef] text-xs">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f2ece5] text-xs font-semibold text-[#875d47]">
                        {(user.name || user.email).charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#353a35]">
                          {user.name || 'Tanpa nama'}
                          {user.id === currentUserId && (
                            <span className="ml-2 rounded-full bg-[#edf3ed] px-2 py-0.5 text-[9px] text-[#557a58]">
                              Anda
                            </span>
                          )}
                        </p>
                        <p className="mt-1 truncate text-[10px] text-[#a0a59f]">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-[#777e78]">
                    {user.username ? `@${user.username}` : <span className="text-[#b2b6b2]">—</span>}
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] ${
                        user.role === 'admin'
                          ? 'bg-[#f5f0e9] text-[#a87854]'
                          : 'bg-[#edf3ed] text-[#557a58]'
                      }`}
                    >
                      {user.role === 'admin' ? 'Admin' : 'User'}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-[#777e78]">
                    <LocalDate value={user.createdAt} />
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="inline-flex gap-1">
                      <button
                        type="button"
                        aria-label={`Edit ${user.email}`}
                        onClick={() => setEditing(user)}
                        className="rounded-md p-2 text-[#858b86] hover:bg-[#f5f3ee] hover:text-[#bd6849]"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus ${user.email}`}
                        disabled={user.id === currentUserId}
                        onClick={() => setConfirming(user)}
                        className="rounded-md p-2 text-[#858b86] hover:bg-[#fbefed] hover:text-[#b65c50] disabled:cursor-not-allowed disabled:opacity-30"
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
        <div className="px-6 py-16 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#f5f3ee] text-[#a58b75]">
            <Users size={18} />
          </span>
          <p className="mt-4 text-sm font-medium">
            {query ? 'Pengguna tidak ditemukan' : 'Belum ada pengguna'}
          </p>
          <p className="mt-1 text-xs text-[#929791]">
            {query
              ? 'Coba kata kunci pencarian lainnya.'
              : 'Tambahkan pengguna pertama ke workspace Anda.'}
          </p>
        </div>
      )}

      <div className="flex flex-col gap-3 border-t border-[#eceeed] px-5 py-4 text-[11px] text-[#929791] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <span>
          Menampilkan {filtered.length ? (currentPage - 1) * pageSize + 1 : 0}–
          {Math.min(currentPage * pageSize, filtered.length)} dari {filtered.length} pengguna
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage(currentPage - 1)}
            className="rounded-md border border-[#e8eae8] px-3 py-1.5 hover:bg-[#f8f8f6] disabled:opacity-40"
          >
            Sebelumnya
          </button>
          <span>
            Halaman {currentPage} / {pages}
          </span>
          <button
            type="button"
            disabled={currentPage >= pages}
            onClick={() => setPage(currentPage + 1)}
            className="rounded-md border border-[#e8eae8] px-3 py-1.5 hover:bg-[#f8f8f6] disabled:opacity-40"
          >
            Berikutnya
          </button>
        </div>
      </div>

      {(adding || editing) && (
        <UserDialog
          key={editing?.id ?? 'new'}
          user={editing}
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
        title="Hapus pengguna?"
        description={
          <>
            Akun <strong>{confirming?.email}</strong> akan dihapus. Pengguna yang memiliki artikel
            tidak bisa dihapus.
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

function UserDialog({
  user,
  onClose,
  onResult,
}: {
  user: User | null;
  onClose: () => void;
  onResult: (result: ActionResult) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<UserFormValues>({
    defaultValues: {
      name: user?.name ?? '',
      username: user?.username ?? '',
      email: user?.email ?? '',
      role: user?.role ?? 'user',
      password: '',
    },
  });

  const action = user ? updateUser : createUser;

  const onSubmit = handleSubmit(async (values) => {
    try {
      const formData = new FormData();
      if (user) formData.set('id', String(user.id));
      formData.set('name', values.name);
      formData.set('username', values.username);
      formData.set('email', values.email);
      formData.set('role', values.role);
      formData.set('password', values.password);
      const result = await action(formData);
      if (result.success) onClose();
      onResult(result);
    } catch {
      onResult({
        success: false,
        message: `Terjadi kendala saat ${user ? 'memperbarui' : 'menambahkan'} pengguna. Silakan coba lagi.`,
      });
    }
  });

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
        aria-labelledby="user-dialog-title"
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl sm:p-7"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-[#bd6849]">
              Akun workspace
            </p>
            <h2 id="user-dialog-title" className="mt-1 font-serif text-2xl">
              {user ? 'Edit pengguna' : 'Tambah pengguna'}
            </h2>
            <p className="mt-1 text-xs text-[#929791]">
              {user
                ? 'Perbarui informasi akun di bawah.'
                : 'Isi informasi untuk membuat akun baru.'}
            </p>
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
            Nama lengkap
            <input
              {...register('name')}
              maxLength={120}
              disabled={isSubmitting}
              placeholder="Nama pengguna"
              className={inputClass}
            />
          </label>

          <label className="block text-xs font-medium text-[#555b55]">
            Username
            <input
              {...register('username')}
              maxLength={60}
              disabled={isSubmitting}
              placeholder="username"
              className={inputClass}
            />
          </label>

          <label className="block text-xs font-medium text-[#555b55]">
            Email<span className="text-[#bd6849]"> *</span>
            <input
              {...register('email', { required: true })}
              type="email"
              required
              disabled={isSubmitting}
              placeholder="nama@email.com"
              className={inputClass}
            />
          </label>

          <label className="block text-xs font-medium text-[#555b55]">
            Peran
            <select {...register('role')} disabled={isSubmitting} className={inputClass}>
              <option value="user">User — akses pengguna biasa</option>
              <option value="admin">Admin — akses penuh ke dashboard</option>
            </select>
          </label>

          <label className="block text-xs font-medium text-[#555b55]">
            Kata sandi{!user && <span className="text-[#bd6849]"> *</span>}
            <input
              {...register('password')}
              type="password"
              required={!user}
              minLength={12}
              disabled={isSubmitting}
              autoComplete="new-password"
              placeholder={user ? 'Kosongkan jika tidak diubah' : 'Minimal 12 karakter'}
              className={inputClass}
            />
            {user && (
              <span className="mt-1 block text-[10px] font-normal text-[#929791]">
                Kosongkan jika tidak ingin mengganti kata sandi.
              </span>
            )}
          </label>

          <div className="flex justify-end gap-2 border-t border-[#eceeed] pt-4">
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
              {isSubmitting ? 'Menyimpan…' : user ? 'Simpan perubahan' : 'Buat pengguna'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
