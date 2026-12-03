# Rencana Mengaktifkan Supabase untuk Baslog

## Tujuan

Mendukung penggunaan Supabase pada Baslog sebagai PostgreSQL terkelola dan object storage untuk media, sambil mempertahankan Prisma 8 dan autentikasi sesi buatan aplikasi. Peralihan storage direncanakan bertahap agar media yang sudah ada tetap dapat diakses.

## Kondisi proyek saat ini

- Database PostgreSQL diakses melalui Prisma 8 (`@prisma/orm-postgres`) dan variabel server `DATABASE_URL`.
- Kontrak sumber skema berada di `src/prisma/contract.prisma`; model mencakup `User`, `Session`, `Post`, `MediaAsset`, `Category`, `SiteSetting`, dan `PostCategory`.
- Koneksi dibuat di `src/prisma/db.ts`.
- Login dan sesi dikelola aplikasi sendiri melalui `src/lib/session.ts`; tabel `User` dan `Session` menjadi bagian dari alur tersebut.
- Compose saat ini menerima `DATABASE_URL` eksternal dan memiliki service `db-init` untuk inisialisasi skema.
- Media saat ini menggunakan storage S3-compatible/MinIO. Integrasi Supabase Storage akan menggantikannya setelah alur upload, akses, dan migrasi media tervalidasi.

## Keputusan yang diterapkan

Gunakan **Supabase sebagai host PostgreSQL** dan Supabase Storage sebagai opsi media, tanpa mengganti Prisma 8 atau autentikasi sesi aplikasi. Aplikasi kini memilih provider media melalui `MEDIA_STORAGE_PROVIDER` (`minio` sebagai default kompatibel atau `supabase`). Supabase Storage bukan pengganti drop-in untuk MinIO; credentials tetap server-only. Supabase Auth tidak termasuk lingkup.

## Rencana pengerjaan

### Tahap 1 — Validasi teknis dan akses

- [x] Aplikasi tetap menggunakan `DATABASE_URL`, sehingga koneksi PostgreSQL Supabase dapat dikonfigurasi tanpa mengganti query aplikasi.
- [ ] Pemilik proyek membuat Supabase development/staging dan memvalidasi URL koneksi, pooler, SSL, dan batas koneksi dengan environment deployment.

- Buat proyek Supabase development/staging dan catat versi PostgreSQL, batas koneksi, persyaratan SSL, dan pilihan koneksi yang tersedia.
- Verifikasi Prisma 8 versi proyek dapat beroperasi dengan koneksi PostgreSQL Supabase dan opsi koneksi yang dipilih.
- Pilih URL koneksi sesuai lingkungan runtime. Evaluasi koneksi langsung dan session pooler; gunakan pooler bila deployment memerlukan akses IPv4 atau pola koneksi aplikasi membutuhkannya, dengan mode yang sesuai untuk driver Prisma.
- Pastikan koneksi tetap berupa rahasia server-side. Jangan menaruh `DATABASE_URL` pada variabel `NEXT_PUBLIC_*` atau mengirimkannya ke browser.

### Tahap 2 — Schema setup dan migration workflow

- [ ] Jalankan contract-first schema setup pada Supabase staging, review perubahan, dan dokumentasikan prosedur production.

- Provision schema pada database Supabase kosong menggunakan alur contract-first Prisma 8 proyek.
- Emit/review artefak yang diperlukan dari `src/prisma/contract.prisma`, lalu tinjau SQL/perubahan skema sebelum menerapkannya.
- Verifikasi tabel, tipe data (termasuk JSONB dan BigInt), indeks, foreign key, unique constraint, serta perilaku cascade sesuai kontrak.
- Dokumentasikan proses perubahan skema yang disetujui untuk lingkungan development, staging, dan production. Jangan menjalankan inisialisasi atau perubahan skema otomatis setiap kali aplikasi start.
- Pastikan penggunaan `db-init` tidak dapat mengubah production tanpa tindakan yang disengaja. Jelaskan bahwa service tersebut opsional bila database sudah disiapkan.

### Tahap 3 — Konfigurasi aplikasi dan Docker

- [x] Tambahkan `MEDIA_STORAGE_PROVIDER`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, dan `SUPABASE_STORAGE_BUCKET` ke konfigurasi service Docker.
- [x] Dokumentasikan konfigurasi Supabase/MinIO dan cara menjalankan app tanpa `db-init` pada database yang sudah diprovision.

- Dokumentasikan bahwa Supabase cukup dikonfigurasi melalui `DATABASE_URL` yang sudah digunakan aplikasi.
- Perbarui `.env.example` bila tersedia agar mencantumkan nama variabel yang diperlukan tanpa credential nyata.
- Perbarui `README.md` dengan instruksi membuat proyek, mengambil connection string, memilih URL koneksi, mengatur secret, dan menjalankan schema setup.
- Perbarui panduan Docker di `docker-compose.yml`/README agar pengguna dapat memilih Supabase sebagai PostgreSQL eksternal; PostgreSQL lokal tidak menjadi prasyarat untuk opsi ini.
- Pertahankan kompatibilitas dengan PostgreSQL eksternal lain. Integrasi Supabase tidak boleh membuat aplikasi terkunci ke satu provider.

### Tahap 4 — Data migration (hanya bila ada database lama)

- [ ] Putuskan apakah data PostgreSQL lama perlu dimigrasikan; tidak ada live database yang disentuh dalam implementasi kode ini.

- Tentukan apakah perlu memindahkan data produksi yang sudah ada. Jika tidak, tahap ini tidak diperlukan.
- Jika perlu, inventarisasi volume, ukuran data, sequence/identity, tipe JSON, encoding, dan foreign key.
- Rencanakan dump/restore atau proses transfer yang kompatibel dan uji dahulu pada Supabase staging.
- Verifikasi jumlah baris, relasi, akun admin, password hash, sesi (putuskan apakah sesi lama dipertahankan atau harus login ulang), artikel, kategori, pengaturan, serta metadata aset.
- Tentukan jendela cutover, freeze penulisan, backup sebelum cutover, dan prosedur rollback ke database sebelumnya. Jangan menghapus database sumber sampai verifikasi dan periode rollback selesai.

### Tahap 5 — Validasi keamanan dan operasi

- [x] Storage service key hanya dibaca dari server environment; tidak menggunakan Supabase client/browser.

- Pertahankan akses database melalui server dan Prisma. Tidak perlu menambahkan Supabase client browser atau service-role key untuk tahap database-only.
- Jangan mengaktifkan akses browser ke tabel. Jika kebutuhan tersebut muncul kemudian, desain dan uji Row Level Security (RLS) serta policy sebelum mengekspos tabel.
- Atur backup, retensi, restore drill, pemantauan kapasitas/koneksi, dan alert sesuai kebutuhan deployment dan paket Supabase.
- Pastikan production tidak menampilkan connection string maupun error database mentah; pertahankan pesan UI aman dan diagnostik server yang tidak memuat rahasia.

### Tahap 6 — Integrasi Supabase Storage

- [x] Tambahkan adapter server-only untuk unggah file, signed upload URL, unduh media melalui route aplikasi, dan penghapusan object; MinIO tetap tersedia sebagai provider default.
- [ ] Buat bucket, tentukan kebijakan publik/privat dan kuota paket, lalu validasi alur dengan proyek Supabase staging.

- Periksa batasan paket Supabase yang akan digunakan: kapasitas storage, ukuran file, bandwidth/egress, dan kebijakan retensi. Pastikan kuota memadai; siapkan opsi upgrade atau storage alternatif jika aplikasi melampauinya.
- Buat bucket yang sesuai untuk media artikel dan tetapkan apakah aset publik atau privat. Jangan mengasumsikan semua media boleh diakses publik.
- Ganti abstraksi MinIO/S3 yang dipakai aplikasi dengan integrasi server-side Supabase Storage. Evaluasi SDK Supabase yang sesuai untuk versi Next.js proyek dan gunakan URL/object key stabil sebagai referensi di database, bukan URL bertanda tangan yang kedaluwarsa.
- Pertahankan otorisasi admin pada pembuatan upload, perubahan metadata, dan penghapusan. Bila upload dilakukan langsung dari browser, gunakan kebijakan Storage yang membatasi akses dan kredensial browser yang aman; jangan pernah mengirim service-role key ke client.
- Rancang alur upload, penyajian URL publik atau signed URL privat, penghapusan object, penamaan key yang aman, batas ukuran/tipe file, dan penanganan kegagalan parsial. Operasi database dan storage tidak berada dalam satu transaksi, sehingga cleanup harus dapat diulang.
- Migrasikan object MinIO yang masih digunakan ke bucket Supabase Storage bila ada data lama. Petakan object key lama ke key baru, salin dan verifikasi file serta metadata, lalu perbarui referensi hanya setelah salinan tervalidasi.
- Jalankan periode transisi yang disepakati (misalnya baca dari lokasi lama dan baru, atau migrasi penuh dengan cutover terjadwal). Jangan menghapus object MinIO sampai referensi baru diverifikasi dan rollback tidak lagi diperlukan.
- Hapus konfigurasi MinIO dari deployment/dokumentasi hanya setelah seluruh environment menggunakan Supabase Storage dan proses rollback selesai.

### Tahap 7 — Pengujian dan rilis

- [x] Lint, TypeScript, dan production build berhasil; lint melaporkan dua warning `<img>` yang sudah ada.
- [ ] Jalankan integration/smoke tests terhadap Supabase staging dan migrasikan data/object bila diperlukan.

- Uji koneksi dari environment yang menyerupai deployment production menggunakan URL Supabase yang dipilih.
- Uji login, pembuatan/validasi/penghapusan sesi, pembacaan halaman publik, serta CRUD admin untuk artikel, kategori, pengguna, dan pengaturan.
- Uji upload, pembacaan, signed/public URL sesuai kebijakan, penggantian, dan penghapusan media pada Supabase Storage; uji pula kegagalan upload dan cleanup.
- Jika migrasi media dilakukan, verifikasi jumlah object, ukuran/checksum bila memungkinkan, metadata, dan seluruh referensi artikel sebelum cutover.
- Jalankan lint, type-check, build, dan smoke test dengan konfigurasi Supabase staging.
- Untuk cutover production, lakukan backup, deploy secret, verifikasi koneksi/schema, alihkan aplikasi, pantau error dan koneksi, lalu pertahankan jalur rollback yang sudah diuji.

## Hal yang tidak termasuk fase awal

- Mengganti login/sesi aplikasi dengan Supabase Auth. Perubahan ini membutuhkan pemetaan akun, password/reset flow, role admin, cookie/session, dan strategi transisi pengguna.
- Mengakses tabel langsung dari browser atau menambahkan Supabase client publik.

## Risiko dan mitigasi

- **Koneksi/pooler tidak sesuai runtime:** verifikasi Prisma 8 dan mode pooler terhadap pola koneksi deployment sebelum cutover.
- **Schema drift atau perubahan tak sengaja:** gunakan alur contract-first, review perubahan, dan jangan menjalankan schema initialization otomatis di production.
- **Kebocoran credential:** simpan URL database hanya di secret manager/environment server dan redaksi log.
- **Kegagalan atau kehilangan data saat migrasi:** lakukan backup, latihan transfer, verifikasi data, dan uji rollback.
- **Keterbatasan kuota Storage:** pantau penggunaan dan egress; verifikasi paket yang dipilih sesuai volume media dan trafik, serta siapkan rencana upgrade/alternatif.
- **Kesalahan policy atau URL media:** uji akses bucket publik/privat dan pastikan object privat tidak bocor lewat URL permanen.
- **Kegagalan migrasi object:** salin dan verifikasi sebelum mengubah referensi; pertahankan MinIO selama periode rollback.
- **Kesalahpahaman cakupan Supabase:** PostgreSQL dan Storage termasuk dalam rencana ini; Supabase Auth tidak termasuk.

## Kriteria selesai

- [x] Aplikasi dapat memakai Supabase PostgreSQL melalui `DATABASE_URL` tanpa perubahan pada query bisnis Prisma.
- Schema proyek dapat dibuat dan diperbarui melalui prosedur yang terdokumentasi serta direview.
- Alur login, sesi, halaman publik, dan admin CRUD lulus pengujian pada Supabase staging.
- [ ] Upload/penayangan media terverifikasi pada Supabase Storage dengan policy dan URL sesuai kebutuhan; migrasi object lama diverifikasi bila berlaku.
- [x] Konfigurasi dan panduan Docker/README menjelaskan penggunaan Supabase tanpa credential di repo.
- Production memiliki backup/restore dan prosedur cutover/rollback yang disepakati bila migrasi data diperlukan.
