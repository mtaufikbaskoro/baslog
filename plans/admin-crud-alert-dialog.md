# Rencana: Penerapan Alert Dialog pada Seluruh Proses CRUD Admin & Penggantian Inline Alert

## Tujuan

Menerapkan komponen **Alert Dialog** (`AlertDialog` berbasis shadcn/ui dan `@base-ui/react/alert-dialog`) secara konsisten pada setiap proses CRUD di `app/admin/`, sekaligus mengubah seluruh penggunaan komponen inline `Alert` (`@/components/ui/alert`) menjadi **Dialog Alert** modal yang aksesibel. Setiap aksi Create, Update, dan Delete akan memiliki alur konfirmasi dan/atau dialog notifikasi hasil (sukses maupun gagal) yang seragam, aman, dan mematuhi aturan penanganan error proyek.

## Kondisi Proyek Saat Ini

1. **Fondasi UI & Dependensi**
   - Proyek dikonfigurasi dengan `shadcn` (`style: "base-rhea"`) dan `@base-ui/react` (`^1.9.0`) yang sudah menyediakan primitif `@base-ui/react/alert-dialog`.
   - Direktori `components/ui/` saat ini baru memiliki `button.tsx` dan `alert.tsx` (inline `<div role="alert">`), serta belum memiliki `components/ui/alert-dialog.tsx`.

2. **Penggunaan Inline `Alert` & Modal Manual di `app/admin/`**
   - **Kategori (`app/admin/kategori/category-table.tsx`)**:
     - Menggunakan inline `<Alert>` (`notice`) di bagian atas tabel untuk feedback tambah, edit, dan hapus.
     - Menggunakan `<div role="dialog">` manual untuk konfirmasi hapus kategori dan form tambah/edit, serta belum memiliki state `pending`/`disabled` maupun `try/catch` di batas klien.
   - **Pengguna (`app/admin/pengguna/user-table.tsx`)**:
     - Menggunakan inline `<Alert>` (`notice`) di bagian atas tabel untuk feedback tambah, edit, dan hapus.
     - Menggunakan `<div role="dialog">` manual untuk konfirmasi hapus pengguna dan form tambah/edit, serta belum memiliki state `pending`/`disabled` maupun `try/catch` di batas klien.
   - **Daftar Artikel (`app/admin/artikel/article-list.tsx`)**:
     - Menggunakan inline `<Alert>` (`notice`) di bagian atas tabel untuk feedback hapus artikel.
     - Menggunakan `<div role="dialog">` manual untuk konfirmasi hapus artikel (sudah memiliki state `pending` dan `try/catch`).
   - **Editor Artikel (`app/admin/artikel/article-editor.tsx`)**:
     - Menggunakan inline `<Alert>` (`notice`) untuk feedback `createArticle`, `updateArticle`, serta proses staging/validasi gambar (`stageImage`).
     - Pada saat simpan artikel berhasil, `router.push('/admin/artikel')` langsung dipanggil sehingga pesan sukses inline tidak sempat terbaca oleh pengguna.
   - **Pengaturan Situs (`app/admin/pengaturan/settings-form.tsx`)**:
     - Menggunakan inline `<Alert>` (`notice`) untuk feedback `saveSiteSettings`, dan pemanggilan Server Action di klien belum dibungkus `try/catch/finally`.

---

## Arsitektur Komponen yang Direncanakan

### 1. Komponen Primitif `components/ui/alert-dialog.tsx`

Tambahkan wrapper standar shadcn/ui berbasis `@base-ui/react/alert-dialog` (selaras dengan pola `components/ui/button.tsx` dan gaya visual Baslog Admin):

- `AlertDialog` (`AlertDialogPrimitive.Root`)
- `AlertDialogTrigger` (`AlertDialogPrimitive.Trigger`)
- `AlertDialogPortal` & `AlertDialogBackdrop` / `AlertDialogOverlay`
- `AlertDialogContent` (`AlertDialogPrimitive.Popup` dengan animasi, fokus terkunci, dan semantik `role="alertdialog"`)
- `AlertDialogHeader`, `AlertDialogFooter`
- `AlertDialogTitle` (`AlertDialogPrimitive.Title`)
- `AlertDialogDescription` (`AlertDialogPrimitive.Description`)
- `AlertDialogAction` & `AlertDialogCancel` (`AlertDialogPrimitive.Close` yang dipadukan dengan `buttonVariants` dari `components/ui/button.tsx`)

### 2. Komponen Bersama Admin CRUD Dialog (`app/admin/_components/crud-alert-dialog.tsx` atau di `components/ui/`)

Untuk menghindari duplikasi markup di setiap modul admin, sediakan dua komponen terstandar di atas `AlertDialog`:

1. **`FeedbackAlertDialog` (Pengganti seluruh inline `<Alert>`)**
   - Menerima `result: ActionResult | null`, `onOpenChange` / `onClose`, dan callback opsional `onConfirmSuccess` (misalnya untuk redirect setelah pengguna menekan tombol `Mengerti` / `Tutup`).
   - Menampilkan indikator visual yang jelas berdasarkan `result.success`:
     - **Sukses**: ikon centang hijau, judul `"Berhasil"`, deskripsi `result.message`, tombol aksi utama `"Tutup"` / `"Mengerti"`.
     - **Gagal**: ikon peringatan merah/destruktif, judul `"Gagal"`, deskripsi `result.message` (pesan Bahasa Indonesia yang aman), tombol `"Tutup"` yang mengembalikan fokus ke form/halaman asal tanpa mereset isian.
   - Mendukung penumpukan dialog (*nested dialog* dari Base UI) sehingga ketika submit form di dalam dialog Tambah/Edit gagal, `FeedbackAlertDialog` tampil di atas dialog form tanpa menutup atau mengosongkan input form.

2. **`ConfirmCrudAlertDialog` (Konfirmasi Aksi CRUD)**
   - Digunakan untuk konfirmasi sebelum mutasi dijalankan—terutama seluruh aksi **Delete** (Hapus Kategori, Hapus Pengguna, Hapus Artikel) serta konfirmasi aksi **Create/Update** bila diperlukan.
   - Menerima `open`, `onOpenChange`, `title`, `description`, `confirmLabel`, `cancelLabel = "Batal"`, `variant = "default" | "destructive"`, `pending`, dan handler `onConfirm`.
   - Selama `pending === true`:
     - Tombol `Batal` dan tombol konfirmasi berstatus `disabled`.
     - Penutupan dialog melalui klik backdrop atau tombol `Escape` dicegah hingga proses selesai.
     - Label tombol menampilkan status proses (mis. `"Menghapus…"` / `"Menyimpan…"`).

---

## Rencana Implementasi per Modul `app/admin/`

### Tahap 1 — Penyiapan Komponen `AlertDialog` & Pembersihan `Alert`

1. Buat `components/ui/alert-dialog.tsx` menggunakan `@base-ui/react/alert-dialog` tanpa menambah dependensi eksternal baru.
2. Buat komponen bersama `FeedbackAlertDialog` dan `ConfirmCrudAlertDialog` untuk area `app/admin/`.
3. Audit penggunaan `components/ui/alert.tsx`:
   - Setelah seluruh penggunaan inline `Alert` di `app/admin/` dimigrasikan ke `FeedbackAlertDialog`, pastikan tidak ada lagi impor `@/components/ui/alert`.
   - Deprekasi, hapus, atau alihkan `components/ui/alert.tsx` sesuai kebutuhan agar tidak terjadi penggunaan ulang inline alert secara tidak sengaja.

### Tahap 2 — Kategori (`app/admin/kategori/category-table.tsx` & `actions.ts`)

1. **Hapus inline `<Alert>`** pada `CategoryTable` dan ganti state `notice` agar merender `FeedbackAlertDialog`.
2. **Create & Update Kategori (`CategoryDialog`)**:
   - Tambahkan state `pending` dan bungkus pemanggilan `createCategory` / `updateCategory` dengan `try/catch/finally` di batas klien.
   - Nonaktifkan input/tombol submit & batal selama `pending`.
   - Jika `result.success === true`: tutup dialog form, lalu tampilkan `FeedbackAlertDialog` sukses (`"Kategori berhasil ditambahkan."` / `"Kategori berhasil diperbarui."`).
   - Jika `result.success === false` atau terjadi error jaringan: **pertahankan dialog form beserta nilai `name` dan `slug`**, lalu tampilkan `FeedbackAlertDialog` gagal di atas form.
3. **Delete Kategori**:
   - Ganti `<div role="dialog">` manual (`confirming`) dengan `ConfirmCrudAlertDialog` (`variant="destructive"`).
   - Tambahkan state `pending` (`"Menghapus…"`) dan `try/catch/finally`.
   - Jika sukses: tutup dialog konfirmasi hapus dan buka `FeedbackAlertDialog` sukses.
   - Jika gagal (misalnya kategori masih dipakai artikel): tampilkan `FeedbackAlertDialog` gagal dengan pesan aturan bisnis yang ramah tanpa membocorkan error database.
4. **Audit `actions.ts`**:
   - Pastikan konflik constraint unik (mis. nama atau slug kategori duplikat) dipetakan ke pesan ramah Bahasa Indonesia (mis. `"Nama atau slug kategori sudah digunakan."`) sebelum jatuh ke `unexpectedFailure`.

### Tahap 3 — Pengguna (`app/admin/pengguna/user-table.tsx` & `actions.ts`)

1. **Hapus inline `<Alert>`** pada `UserTable` dan ganti dengan `FeedbackAlertDialog`.
2. **Create & Update Pengguna (`UserDialog`)**:
   - Tambahkan state `pending` dan `try/catch/finally` di batas klien (atau selaraskan dengan `react-hook-form` agar nilai input tetap terjaga penuh saat submit gagal tanpa reset otomatis React `<form action>`).
   - Nonaktifkan tombol selama proses berjalan (`"Menyimpan…"`).
   - Jika sukses: tutup `UserDialog` dan tampilkan `FeedbackAlertDialog` sukses.
   - Jika gagal (validasi email/password, penurunan role admin sendiri, atau email/username duplikat): pertahankan `UserDialog` beserta input pengguna dan tampilkan `FeedbackAlertDialog` gagal.
3. **Delete Pengguna**:
   - Ganti modal konfirmasi manual (`confirming`) dengan `ConfirmCrudAlertDialog` (`variant="destructive"`).
   - Tambahkan state `pending` (`"Menghapus…"`) dan `try/catch/finally`.
   - Jika sukses: tutup dialog konfirmasi dan tampilkan `FeedbackAlertDialog` sukses.
   - Jika gagal (mis. pengguna memiliki artikel atau mencoba menghapus akun sendiri): tampilkan `FeedbackAlertDialog` gagal.
4. **Audit `actions.ts`**:
   - Pastikan duplikasi email/username dipetakan ke pesan aman (mis. `"Email atau username sudah terdaftar."`).

### Tahap 4 — Artikel (`app/admin/artikel/article-list.tsx`, `article-editor.tsx`, & `actions.ts`)

1. **Daftar Artikel (`ArticleList`)**:
   - Hapus inline `<Alert>` dan ganti dengan `FeedbackAlertDialog`.
   - Ganti modal konfirmasi hapus manual (`confirming`) dengan `ConfirmCrudAlertDialog` (`variant="destructive"`, menampilkan judul artikel yang akan dihapus serta status `"Menghapus…"`).
   - Jika `setArticlePublished` di kemudian hari diekspos pada daftar artikel, gunakan pola `ConfirmCrudAlertDialog` + `FeedbackAlertDialog` yang sama.
2. **Editor Artikel (`ArticleEditor`) — Create & Update**:
   - Hapus inline `<Alert>` di atas form editor dan ganti dengan `FeedbackAlertDialog`.
   - **Create / Update Artikel (Draft maupun Terbit)**:
     - Opsional konfirmasi melalui `ConfirmCrudAlertDialog` saat menerbitkan artikel, atau langsung eksekusi dengan `pending` state yang menonaktifkan tombol `"Simpan sebagai draft"` & `"Terbitkan artikel"` / `"Simpan & terbitkan"`.
     - Bungkus pemanggilan `createArticle` / `updateArticle` dalam `try/catch/finally` agar kegagalan jaringan/payload besar tetap menangkap error secara aman dan mengembalikan `saving` ke `false`.
     - **Saat sukses**: tampilkan `FeedbackAlertDialog` sukses terlebih dahulu (jangan langsung memanggil `router.push` sebelum dialog tampil). Ketika pengguna menekan tombol `"Mengerti"` / menutup `FeedbackAlertDialog`, bersihkan object URL preview gambar dan jalankan `router.push('/admin/artikel')`.
     - **Saat gagal**: pertahankan seluruh isi editor Tiptap, pilihan kategori, gambar sampul/inline yang sudah di-stage, serta input form, lalu tampilkan `FeedbackAlertDialog` gagal.
   - **Staging Gambar (`stageImage`)**:
     - Ubah notifikasi inline `setNotice` pada validasi tipe gambar, error kompresi/penyisipan gambar, maupun info preview gambar menjadi `FeedbackAlertDialog` (atau pisahkan indikator teks kecil `"belum disimpan"` untuk status file sementara dan gunakan `FeedbackAlertDialog` untuk seluruh pesan alert/error) sehingga tidak ada lagi komponen `Alert` inline.

### Tahap 5 — Pengaturan Situs (`app/admin/pengaturan/settings-form.tsx`)

1. **Hapus inline `<Alert>`** pada `SettingsForm` dan ganti dengan `FeedbackAlertDialog`.
2. **Update Pengaturan (`saveSiteSettings`)**:
   - Tambahkan konfirmasi `ConfirmCrudAlertDialog` sebelum menyimpan perubahan pengaturan situs (atau langsung tampilkan `FeedbackAlertDialog` hasil penyimpanan setelah submit) dengan tombol submit berstatus `disabled` (`"Menyimpan…"`) selama request berlangsung.
   - Bungkus `saveSiteSettings(data)` dalam `try/catch/finally` di batas klien agar `pending` selalu di-reset dan kegagalan tak terduga menampilkan pesan Bahasa Indonesia generik yang aman melalui `FeedbackAlertDialog`, tanpa me-reset nilai textarea/input yang sedang diedit.

---

## Keamanan Pesan Error, Diagnostik Mode, & Aksesibilitas

1. **Keamanan Pesan di Klien (Sesuai `AGENTS.md`)**
   - Dilarang menggunakan `window.alert` atau `window.confirm`.
   - Jangan pernah merender, men-serialisasi, atau mengekspos error mentah Prisma/database, SQL, kode internal database, atau stack trace ke dalam `AlertDialog`.
   - Jangan menambahkan `console.error` / `console.log` di sisi browser untuk kegagalan CRUD/database.
2. **Pemisahan Diagnostik Development vs Production**
   - Pertahankan fungsi `unexpectedFailure` di `app/admin/feedback.ts`: saat `NODE_ENV === 'development'`, diagnostik dicatat di server console (tanpa mencetak secret/password hash); saat `production` (`next start`), UI dan output browser bersih sepenuhnya dari detail internal.
3. **Pentingnya Menjaga State Form Saat Gagal**
   - Perhatikan perilaku bawaan React 19 `<form action={...}>` yang dapat me-reset uncontrolled input setelah action selesai. Gunakan `onSubmit` terkontrol + `startTransition` atau `react-hook-form` pada form CRUD agar ketika Server Action mengembalikan `{ success: false }`, nilai yang baru diketik pengguna **tidak ter-reset**.
4. **Aksesibilitas (`a11y`)**
   - Setiap dialog menggunakan semantik `role="alertdialog"`, `aria-modal="true"`, `aria-labelledby` (`AlertDialogTitle`), dan `aria-describedby` (`AlertDialogDescription`) yang disediakan oleh `@base-ui/react/alert-dialog`.
   - Fokus otomatis berpindah ke tombol aksi aman (`Batal` pada dialog konfirmasi destruktif, atau `Tutup` pada dialog notifikasi) dan dikembalikan ke elemen pemicu setelah dialog ditutup.

---

## Rencana Verifikasi

1. **Uji Fungsional per Modul (`app/admin/`)**
   - **Kategori**: Tambah kategori baru (sukses & slug duplikat), Edit kategori (sukses & validasi gagal), Hapus kategori kosong (konfirmasi → sukses) dan kategori yang dipakai artikel (konfirmasi → dialog gagal).
   - **Pengguna**: Tambah pengguna (sukses, password < 12 karakter, email duplikat), Edit pengguna (sukses, coba turunkan role admin sendiri → dialog gagal, input tidak hilang), Hapus pengguna (konfirmasi → sukses, dan gagal jika punya artikel).
   - **Artikel**: Tulis artikel baru + gambar (sukses → dialog sukses muncul → klik tutup mengarahkan ke `/admin/artikel`), Edit artikel dengan slug duplikat (dialog gagal muncul, isi editor & gambar staged tetap utuh), Unggah file non-gambar (dialog gagal muncul), Hapus artikel dari daftar (konfirmasi → sukses/gagal lewat dialog alert).
   - **Pengaturan**: Simpan pengaturan valid (dialog sukses) dan uji kegagalan validasi/server (dialog gagal, perubahan input tidak hilang).
2. **Audit Penghapusan Inline `Alert`**
   - Pastikan pencarian kode untuk `@/components/ui/alert` di seluruh `app/admin/` tidak menyisakan pemakaian inline `Alert`.
3. **Verifikasi Mode `dev` dan `build` / `start`**
   - Jalankan `npm run lint` dan `npm run build` tanpa error TypeScript maupun ESLint.
   - Uji pada `npm run dev` (pastikan log server tetap membantu saat simulasi kegagalan DB) dan `npm run start` (pastikan browser console & UI bebas dari kebocoran error internal).

## Kriteria Selesai

- [x] Komponen `components/ui/alert-dialog.tsx` berbasis `@base-ui/react/alert-dialog` tersedia dan mengikuti konvensi shadcn/ui proyek.
- [x] Seluruh penggunaan inline `Alert` di `app/admin/` telah diubah menjadi `AlertDialog` (`FeedbackAlertDialog`).
- [x] Seluruh proses Create, Update, dan Delete pada Kategori, Pengguna, Artikel, dan Pengaturan menggunakan `AlertDialog` untuk konfirmasi dan/atau notifikasi hasil.
- [x] Kegagalan aksi CRUD tidak menutup atau me-reset form yang sedang diisi, menyediakan state `pending`/`disabled`, dan hanya menampilkan pesan Bahasa Indonesia yang aman.
- [x] Tidak ada `window.alert`, `window.confirm`, logging error CRUD di browser console, atau kebocoran pesan mentah Prisma/SQL di UI.
- [x] `npm run lint` dan `npm run build` lulus sepenuhnya.
