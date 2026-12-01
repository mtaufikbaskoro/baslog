# Rencana: Alert shadcn untuk seluruh CRUD Admin

## Tujuan

 Menerapkan feedback yang konsisten untuk setiap proses create, read, update, dan delete di area `app/admin/`, dengan pesan sukses/gagal yang jelas dan aman. Mode development tetap menyediakan diagnostik untuk membantu pengembangan; mode production tidak boleh membocorkan detail error database/server pada frontend atau log yang terlihat pengguna.

## Cakupan saat ini

- **Kategori** — `app/admin/kategori/`: tambah, edit, hapus (`actions.ts`, `category-table.tsx`).
- **Pengguna** — `app/admin/pengguna/`: tambah, edit, hapus (`actions.ts`, `user-table.tsx`).
- **Pengaturan** — `app/admin/pengaturan/`: simpan/update seluruh pengaturan situs (`actions.ts`, `page.tsx`).
- **Admin dashboard** — `app/admin/` dan layout: audit operasi CRUD lain atau pembacaan data yang memerlukan feedback error.

## Rencana implementasi

1. **Audit komponen dan pola shadcn yang tersedia**
   - Periksa komponen UI yang sudah terpasang/digunakan serta pola provider/layout.
   - Gunakan kembali Alert/AlertDialog/sonner atau mekanisme shadcn yang sudah ada; tambahkan dependensi/komponen hanya bila belum tersedia dan memang diperlukan.
   - Tempatkan provider dan komponen bersama di lokasi yang konsisten, bukan membuat implementasi berbeda per halaman.

2. **Tentukan kontrak hasil Server Action**
   - Tangani kegagalan operasi database dan validasi pada batas Server Action.
   - Kembalikan hasil terstruktur dengan status sukses/gagal serta pesan yang aman, atau gunakan mekanisme error terkontrol yang dipetakan di sisi klien.
   - Daftar pesan bisnis yang perlu dipertahankan secara ramah: kategori masih dipakai artikel, akun yang punya artikel tidak dapat dihapus, tidak dapat menghapus akun sendiri/menurunkan role admin sendiri, validasi input, dan duplikasi data.
   - Error tak terduga (termasuk Prisma/SQL) harus menghasilkan pesan generik sesuai tindakan, bukan `error.message` mentah.
   - Bedakan diagnostik berdasarkan mode: pada `dev`, pertahankan log/overlay diagnostik yang berguna untuk developer (utamakan log server dan redaksi data sensitif); pada `start`/production, jangan kirim detail mentah ke browser atau output yang dapat dilihat pengguna. Jangan membuat error produksi lebih sulit ditelusuri; simpan diagnostik aman di sisi server bila mekanisme logging tersedia.

3. **Implementasi feedback semua aksi CRUD**
   - Kategori: sukses/gagal tambah, edit, dan hapus.
   - Pengguna: sukses/gagal tambah, edit, dan hapus.
   - Pengaturan situs: sukses/gagal simpan.
   - Tampilkan pesan sukses hanya sesudah action berhasil; saat gagal, pertahankan dialog/form dan input agar dapat diperbaiki/dicoba kembali.
   - Tambahkan status pending, cegah submit berulang, dan tutup dialog/reset state hanya setelah sukses.
   - Untuk hapus, pertahankan konfirmasi dan tampilkan feedback yang tidak menghilangkan konteks ketika operasi gagal.

4. **Keamanan error dan aksesibilitas**
   - Jangan merender stack trace, SQL, pesan mentah Prisma/database, maupun detail internal di UI pengguna pada mode apa pun.
   - Hilangkan `window.alert`. Hindari meneruskan error mentah ke browser; diagnostik development boleh tersedia melalui mekanisme dev server/framework, tetapi jangan mencetak data sensitif atau menambahkan logging browser yang membocorkan detail database.
   - Gunakan role/semantik status-alert yang dapat dibaca screen reader, judul/deskripsi singkat, dan gaya visual sukses/gagal konsisten.
   - Hindari menyertakan data sensitif dalam pesan atau log server.

5. **Verifikasi**
   - Uji manual setiap create/update/delete dan simpan pengaturan pada sukses, validasi gagal, aturan bisnis gagal, serta error database tak terduga.
   - Pastikan sukses menutup dialog bila relevan dan memperbarui data; gagal mempertahankan form/konfirmasi dan hanya menampilkan pesan aman.
   - Dalam `dev`, pastikan diagnostik yang berguna tetap tersedia bagi developer tanpa data sensitif.
   - Dalam `start`/production, periksa UI, browser console, dan output yang terlihat pengguna untuk memastikan tidak ada detail mentah database/server; pesan aman tetap tersedia dan diagnostik server yang aman tetap dapat ditelusuri.
   - Jalankan lint/build dan perbaiki regresi yang ditemukan.

## Kriteria selesai

- Seluruh aksi mutasi admin di atas menampilkan feedback sukses dan gagal yang konsisten melalui pola shadcn.
- Tidak ada `window.alert` atau pesan exception database mentah yang terlihat di UI pengguna pada mode apa pun.
- Diagnostik developer tetap berguna pada `dev`, sedangkan `start`/production tidak membocorkan detail internal ke browser atau output pengguna.
- Error tak terduga aman, validasi/aturan bisnis tetap dapat dipahami, dan form dapat dicoba ulang setelah gagal.
- Tidak ada error CRUD/database yang dicetak ke console browser.
- Lint dan build berhasil.

## Catatan

Dokumen ini adalah rencana implementasi; perubahan pada tahap ini hanya menambahkan rencana dan aturan repository untuk pekerjaan CRUD admin berikutnya. Perbedaan mode penting: jangan mematikan diagnostik development demi menyamarkan error production.
