# Rencana Implementasi CRUD Artikel dengan Editor Rich Text dan MinIO

## Tujuan

Menyediakan alur admin untuk membuat, melihat, mengedit, menerbitkan, dan menghapus artikel. Admin dapat menulis isi artikel dengan editor rich-text serta memilih gambar sampul dan menyisipkan gambar di isi artikel. Berkas gambar disimpan di MinIO; credential MinIO akan diisi pemilik proyek melalui environment variables dan tidak ditanam di source code.

## Kondisi proyek saat ini

- Skema `src/prisma/contract.prisma` sudah memiliki `Post` dengan `title`, `slug`, `excerpt`, `content`, `featuredImage`, `isFeatured`, `publishedAt`, relasi `author` dan `categories`.
- `featuredImage` berupa string nullable, sedangkan `content` berupa string nullable. Keduanya belum menyimpan metadata file gambar sebagai data terstruktur.
- Dashboard `app/admin/page.tsx` menampilkan ringkasan dan beberapa artikel, tetapi belum menyediakan daftar lengkap maupun form CRUD artikel.
- Pola admin yang sudah ada: Server Actions, otorisasi `requireAdmin()`, hasil `ActionResult` dengan pesan aman, dan komponen client untuk form serta status feedback. Ikuti pola tersebut.
- Tak ditemukan integrasi MinIO atau upload gambar saat ini.

## Keputusan teknis yang direkomendasikan

### Editor: Tiptap

Gunakan Tiptap dengan ekstensi yang dibutuhkan (StarterKit, Link, Image, dan placeholder; tabel opsional bila memang dibutuhkan). Rekomendasi ini mengutamakan editor React yang fleksibel, ekstensi modular, serta kemudahan membangun tombol/toolbar yang sesuai dengan UI admin. Integrasikan secara client-only agar library editor yang memakai DOM tidak dieksekusi saat render server.

Simpan isi sebagai **Tiptap JSON** pada `Post.content` agar gambar inline memiliki node bertipe image dan metadata terstruktur (termasuk referensi aset dan alt text), serta konten dapat di-round-trip ke editor. Tambahkan validasi bentuk dokumen dan allowlist node/mark di server. Saat menampilkan artikel, gunakan renderer React terkontrol yang mengeluarkan hanya elemen aman; jangan memasukkan JSON/HTML mentah ke `dangerouslySetInnerHTML`. Ini memerlukan penyesuaian skema kolom `content` ke JSONB.

### Object storage: MinIO melalui S3-compatible API

Gunakan SDK S3-compatible di server (misalnya AWS SDK v3 S3 client dan presigner), dengan endpoint MinIO configurable. Jangan pernah mengirim secret key ke browser. Untuk upload besar/berulang dari editor, backend mengautentikasi admin lalu membuat presigned PUT URL berumur pendek; browser mengunggah langsung ke MinIO. Untuk file kecil atau opsi deployment yang membatasi CORS, sediakan alternatif proxy upload server-side. Objek disimpan dengan key acak yang aman, bukan nama file dari user.

Konfigurasi yang perlu disediakan pemilik proyek melalui environment, tanpa nilai credential dalam repo: `MINIO_ENDPOINT`, `MINIO_REGION`, `MINIO_BUCKET`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`, serta `MINIO_PUBLIC_BASE_URL` atau strategi URL akses privat yang disepakati. Tambahkan contoh nama variabel kosong ke dokumentasi/env example jika tersedia. Pastikan bucket dan kebijakan akses diatur sesuai kebutuhan; bucket publik tidak boleh diasumsikan.

Simpan **object key**, bukan URL presigned yang kedaluwarsa, di `featuredImage` dan atribut image dalam konten. Tentukan URL publik/CDN atau endpoint media aplikasi untuk menyajikan objek. Jika akses privat diperlukan, rencanakan endpoint/proxy atau pembuatan URL bertanda tangan saat render. Rute gambar dan konfigurasi `next/image` harus konsisten dengan strategi tersebut.

## Cakupan fitur

1. **Daftar artikel admin**
   - Daftar lengkap dengan pencarian judul/slug, status draft/terbit, tanggal update, dan aksi tambah/edit/hapus.
   - Filter status dan pagination bila jumlah artikel menuntutnya; jangan memuat seluruh tabel tanpa batas untuk daftar produksi.
2. **Buat dan edit artikel**
   - Judul, slug, ringkasan, isi rich-text, gambar sampul, kategori, status draft/terbit, dan pilihan artikel unggulan.
   - Slug dibuat dari judul secara default tetapi dapat diedit; validasi format dan keunikan di server. Saat judul berubah, jangan menimpa slug yang sudah dikustomisasi tanpa persetujuan.
   - `publishedAt` diisi saat pertama kali menerbitkan; saat unpublish menjadi null. Sepakati apakah publish ulang mempertahankan atau memperbarui timestamp.
3. **Upload/pilih gambar**
   - Upload sampul dan gambar inline melalui toolbar editor ke bucket MinIO.
   - Simpan metadata sampul serta metadata setiap gambar inline sebagai aset terstruktur yang terhubung dengan artikel: object key stabil, nama file asli bila diperlukan, MIME type, ukuran byte, lebar/tinggi, alt text, dan waktu unggah. Jangan menyimpan secret atau URL presigned.
   - Validasi autentikasi, MIME yang diizinkan, ukuran maksimum, ekstensi, dan ukuran/dimensi gambar bila relevan. Jangan percaya filename atau Content-Type dari client tanpa validasi.
   - Tampilkan progress, preview, pesan gagal yang aman, serta opsi mengganti/menghapus gambar sampul sebelum menyimpan artikel.
4. **Hapus artikel dan media**
   - Konfirmasi delete artikel dan tampilkan feedback accessible.
   - Rencanakan pembersihan objek MinIO yang tidak lagi direferensikan; jangan menghapus objek lama sebelum perubahan konten berhasil. Untuk menjaga konsistensi lintas Postgres dan MinIO, gunakan urutan aman, dan idealnya mekanisme cleanup/retry untuk kegagalan parsial.
5. **Halaman publik**
   - Pastikan route detail artikel tersedia/ditambahkan dan hanya menampilkan artikel terbit.
   - Render konten dengan sanitasi/allowlist HTML untuk mencegah XSS; gambar inline harus menggunakan URL dari object key yang valid dan alt text.
   - Revalidasi halaman daftar, homepage, detail artikel lama/baru, dan route terkait setelah mutation.

## Rencana pengerjaan bertahap

### Tahap 1 — Finalisasi keputusan produk dan storage

- Pastikan apakah artikel memerlukan gambar inline, selain gambar sampul (rencana ini mengasumsikan keduanya).
- Tetapkan batas ukuran upload, format gambar (mis. JPEG/PNG/WebP), batas jumlah kategori/gambar, kebijakan bucket privat/publik, domain publik/CDN, serta kebijakan penghapusan media.
- Konfirmasi pilihan format konten JSON Tiptap dan renderer yang aman.
- Putuskan metadata file yang perlu disimpan (rencana awal: object key, MIME, ukuran byte, dimensi, alt text; nama file asli opsional dan tidak digunakan sebagai object key).
- Credential akan diisi oleh pemilik proyek setelah implementasi; sediakan validasi konfigurasi yang memberi pesan server-side jelas tanpa membocorkan nilai rahasia.

### Tahap 2 — Infrastruktur MinIO

- Tambahkan modul server-only untuk konfigurasi S3 client, pembentukan object key, presigned upload, pemeriksaan konfigurasi, dan penghapusan objek.
- Buat Route Handler upload-signature dan/atau proxy upload yang memeriksa sesi admin pada setiap request.
- Batasi tipe/ukuran file, waktu berlaku URL, prefix key, CORS bucket, dan header yang harus ditandatangani.
- Tentukan cara menyajikan file (URL publik/CDN atau route media/private URL) dan konfigurasikan remote image domain bila `next/image` digunakan.
- Dokumentasikan environment variables yang dibutuhkan. Jangan mencatat credential atau memunculkan error internal MinIO di UI.

### Tahap 2a — Perubahan kontrak dan migrasi database

- Ubah kontrak sumber `src/prisma/contract.prisma` agar mendukung metadata aset secara terstruktur. Rekomendasi: tambah model `MediaAsset` dengan relasi ke `Post`, object key unik, MIME type, ukuran byte, dimensi opsional, alt text, dan timestamp unggah.
- Tambahkan relasi peran aset pada artikel agar sampul dapat dirujuk secara jelas (misalnya relasi opsional `Post.coverAssetId` ke `MediaAsset`) dan aset isi artikel dapat dirujuk dari dokumen Tiptap JSON melalui ID aset.
- Ubah `Post.content` dari teks ke tipe JSON/JSONB yang didukung oleh kontrak Prisma 8 versi terpasang; jika tidak didukung dengan baik, gunakan teks berisi JSON yang divalidasi sebagai fallback dan dokumentasikan alasannya.
- Tentukan aturan relasi/penghapusan: penghapusan artikel tidak boleh meninggalkan referensi database yatim; pembersihan objek MinIO dilakukan melalui alur terpisah yang aman dan dapat diulang. Penghapusan aset yang masih direferensikan harus dicegah atau ditangani melalui aksi yang menghapus referensinya terlebih dahulu.
- Periksa dukungan tipe JSON dan pola relasi/constraint sesuai referensi Prisma 8 proyek sebelum mengedit kontrak. Jangan mengubah file kontrak hasil generate secara manual.
- Jalankan alur kontrak-first Prisma 8: emit artefak kontrak, rencanakan dan review migrasi, lalu apply pada lingkungan yang sesuai. Migrasi produksi harus mengikuti kebijakan migration-only proyek; jangan reset database.
- Tambahkan strategi transisi untuk data yang sudah ada: `featuredImage` lama (jika berisi URL/key) harus dipertahankan atau dimigrasikan ke aset baru tanpa kehilangan referensi. Rencanakan dual-read/ backfill dan pembersihan field lama setelah verifikasi.

### Tahap 3 — UI CRUD dan editor

- Tambahkan route admin artikel, misalnya `/admin/artikel`, `/admin/artikel/baru`, dan `/admin/artikel/[id]`; sambungkan navigasi/dashboard.
- Bangun tabel daftar dan form artikel sesuai gaya shadcn/ui/pola yang sudah ada.
- Integrasikan Tiptap client-only dengan toolbar dasar, upload gambar inline, preview, dan kontrol aksesibilitas.
- Gunakan React Hook Form bila sesuai dengan pola validasi form; pertahankan input ketika aksi gagal.
- Sediakan status pending/disabled, notifikasi sukses/gagal yang accessible, konfirmasi hapus, dan pesan Indonesia yang ramah.

### Tahap 4 — Server Actions dan persistensi

- Implementasikan create/update/delete dengan `requireAdmin()` di setiap action dan validasi input di server.
- Pastikan authorId berasal dari sesi admin, bukan input form.
- Periksa konflik slug dan hubungan kategori; tangani perubahan kategori dengan cara yang atomik/aman sesuai kemampuan transaksi Prisma 8 yang dipakai.
- Simpan relasi `coverAssetId` dan dokumen Tiptap JSON. Referensi gambar inline diikat ke aset milik post tersebut.
- Atur perubahan status draft/terbit dan timestamp secara konsisten.
- Kembalikan `ActionResult` berisi pesan aman; log diagnostik server-side hanya untuk kegagalan tak terduga dan tanpa secret/data sensitif.
- Revalidate path/tag publik dan admin setelah aksi sukses saja.

### Tahap 5 — Halaman baca dan pengelolaan media

- Implementasikan/perbarui halaman detail artikel dan daftar publik agar merender dokumen Tiptap JSON dengan renderer React yang membatasi node, mark, link, dan referensi gambar.
- Pastikan sampul dan gambar inline yang berasal dari MinIO dapat diakses sesuai strategi bucket, termasuk pada server/browser dan deployment.
- Bersihkan media yang tidak lagi direferensikan dengan urutan aman. Jika diperlukan, tambahkan mekanisme cleanup tertunda agar kegagalan storage tidak merusak data artikel.

### Tahap 6 — Verifikasi dan rilis

- Unit test validasi slug, payload artikel, sanitizer, MIME/size, object key, serta pembentukan URL.
- Integration test Server Actions dan storage dengan MinIO lokal/test bucket: upload, edit/ganti gambar, delete artikel, kegagalan upload, dan retry cleanup.
- Uji bahwa non-admin tidak dapat memanggil Server Actions/Route Handlers secara langsung.
- Uji XSS payload, file palsu dengan MIME salah, file terlalu besar, slug duplikat, artikel draft pada route publik, dan URL presigned kedaluwarsa.
- Jalankan lint, type-check, build, dan smoke test di development serta production mode.
- Sebelum deployment, pemilik proyek memasukkan credential MinIO melalui secret manager/environment deployment dan memastikan bucket, endpoint, CORS, serta akses publik/private sudah disiapkan.

## Perubahan skema database yang direncanakan

Perubahan skema **termasuk dalam lingkup implementasi**:

- Tambahkan model `MediaAsset` untuk metadata file di MinIO: ID, object key unik, MIME type, ukuran byte, dimensi opsional, alt text opsional, dan tanggal unggah. Bucket dapat menjadi konfigurasi global; simpan nama bucket per aset hanya bila aplikasi akan mendukung lebih dari satu bucket.
- Hubungkan aset sampul ke artikel dengan relasi eksplisit (`Post.coverAssetId` nullable), sehingga sampul menyimpan metadata file melalui relasi, bukan hanya string `featuredImage`.
- Ubah konten artikel menjadi dokumen Tiptap JSON. Node image pada dokumen merujuk aset berdasarkan ID/key stabil dan menyimpan alt text/caption yang diperlukan. Aset gambar inline tercatat dalam tabel `MediaAsset`, sehingga metadata file tersimpan di database dan dapat dikelola/di-audit.
- Tetapkan constraint/index yang sesuai: object key unik; index foreign key; aturan penghapusan yang tidak meninggalkan referensi invalid. Penghapusan objek fisik MinIO tetap dikoordinasikan di application layer karena operasi database dan object storage bukan satu transaksi.
- Tentukan perilaku jika satu gambar dipakai beberapa kali atau di beberapa artikel: aset yang direferensikan bersama tidak boleh dihapus ketika satu referensi dihapus. Jika penggunaan ulang tidak diperlukan, validasi ownership dan gunakan aset per artikel.
- Rencanakan migrasi data dari `featuredImage` lama dan konten lama sebelum menghapus/meninggalkan kolom lama. Gunakan backfill bertahap dan verifikasi hasil; jangan mengasumsikan format URL lama sama dengan object key.
- Konfirmasi tipe JSON/JSONB yang didukung Prisma 8 versi proyek. Jika belum tersedia/layak di contract DSL, gunakan `String` berisi JSON tervalidasi sementara dengan batasan dan rencana migrasi terdokumentasi.

Ikuti alur kontrak-first Prisma 8 (`contract.prisma` → emit → rencana/review migrasi → apply); jangan mengedit file contract hasil generate manual dan jangan reset database.

## Risiko dan mitigasi

- **Konten berbahaya/tautan tidak aman:** validasi struktur JSON dan allowlist node/mark di server; renderer React tidak mengeluarkan HTML mentah dan hanya menerima URL link dengan protokol http/https.
- **Kebocoran credential:** SDK hanya server-side, rahasia hanya di env/secret manager, redaksi log.
- **Upload file berbahaya/besar:** allowlist format, limit byte dan dimensi, key acak, URL singkat, otorisasi pada pembuatan URL.
- **Orphaned media / delete parsial:** jangan menghapus lama sebelum update sukses; gunakan retry/cleanup yang idempotent.
- **Endpoint MinIO tidak dapat diakses browser:** bedakan endpoint internal server dari base URL publik; validasi konfigurasi CORS dan domain deployment.
- **URL bertanda tangan tersimpan di konten:** simpan object key stabil saja, bangun URL saat penyajian.
- **Editor SSR / bundle:** muat editor secara client-only dan pastikan hasil build Next.js.

## Kriteria selesai

- Admin dapat membuat, membaca, memperbarui, menerbitkan/unpublish, dan menghapus artikel dengan feedback dan konfirmasi yang konsisten.
- Admin dapat mengunggah gambar sampul dan gambar inline ke MinIO; gambar tampil pada halaman publik setelah artikel diterbitkan.
- Aksi terlindungi dari akses non-admin, konten aman dari XSS, dan kegagalan tidak mengekspos detail internal.
- Secret MinIO tidak pernah dimasukkan ke repo atau dikirim ke browser; semua path publik/admin ter-revalidate setelah perubahan yang berhasil.
- Verifikasi lint, tipe, build, serta test yang disepakati berhasil.
