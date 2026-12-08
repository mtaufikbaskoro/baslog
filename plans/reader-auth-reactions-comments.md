# Rencana: Login pembaca, like/dislike, dan komentar (revisi 2)

## Keputusan final

| Topik | Keputusan |
|---|---|
| Reaksi anonim | **Dihapus.** Like/dislike dan komentar wajib login. |
| Login | Hanya email + kata sandi. Tanpa OAuth. |
| Anti-bot | **Cloudflare Turnstile** pada daftar, login, dan kirim komentar. |
| Komentar | **Default langsung `approved`** dan tampil. Hanya ditolak otomatis bila memuat kata/kalimat terlarang dari kamus. Admin tetap dapat menyembunyikan komentar setelah tampil (moderasi pasca-terbit). |
| Spam judi/slot | Penyaring berbasis kamus + skor: tolak otomatis bila terkena kamus; selain itu langsung tayang. Penulis diberi tahu alasan penolakan. |
| Struktur | **Berutas (satu tingkat balasan)** — hasil estimasi di bawah, aman untuk free plan Supabase (500 MB). |

## Estimasi ukuran database (thread vs datar)

Asumsi PostgreSQL: header baris ±24 B, teks komentar rata-rata ±250 B (batas 1000 karakter), kolom `int/timestamp` ±4–8 B.

| Komponen | Per baris (termasuk indeks) |
|---|---|
| `Comment` datar | ±250 B body + ±60 B kolom + 2 indeks ≈ **±0,5 KB** |
| `Comment` berutas | + `parentId` (4 B) + 1 indeks tambahan (±30–40 B) ≈ **±0,54 KB** (+ sekitar 7%) |
| `PostReaction` | ±100 B termasuk indeks |
| `User` | ±250 B termasuk indeks `email` unik |
| `Session` | ±150 B (7 hari, dibersihkan) |

Proyeksi kasar:

| Jumlah komentar | Datar | Berutas |
|---|---|---|
| 10 ribu | ±5 MB | ±5,4 MB |
| 100 ribu | ±50 MB | ±54 MB |
| 500 ribu | ±250 MB | ±270 MB |

Kesimpulan: **thread hanya menambah ±7%**, jadi bukan penentu. Yang menentukan adalah volume komentar dan spam. Batas 500 MB baru terancam di sekitar >800 ribu komentar, jauh di atas skala blog pribadi. Karena itu thread **dipertahankan** (satu tingkat). Syarat penjaga ukuran:
- Komentar `rejected` karena spam dihapus permanen otomatis setelah 7 hari (job pembersihan).
- Batas 1000 karakter dan tanpa lampiran/gambar.
- Sesi kedaluwarsa dibersihkan berkala.
- Pantau ukuran DB (`pg_database_size`) di halaman pengaturan admin; peringatkan di 70% kuota.

Catatan: free plan Supabase juga menjeda project yang tidak aktif ±1 minggu dan tidak punya backup harian. Itu bukan soal ukuran, tapi layak diketahui.

## Skema (`src/prisma/contract.prisma`)

```prisma
model User {
  // ... field existing
  emailVerifiedAt DateTime?
  isBanned        Boolean   @default(false)
  spamStrikes     Int       @default(0)
  comments        Comment[]
  reactions       PostReaction[]
}

// PostReaction dibuat ulang: browserId dihapus, userId wajib
model PostReaction {
  id        Int      @id @default(autoincrement())
  post      Post     @relation(fields: [postId], references: [id], onDelete: Cascade)
  postId    Int
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  userId    Int
  reaction  String   // like | dislike
  createdAt DateTime @default(now()) @onCreate(now())
  updatedAt temporal.UpdatedAt

  @@unique([postId, userId])
  @@index([postId, reaction])
}

model Comment {
  id         Int       @id @default(autoincrement())
  post       Post      @relation(fields: [postId], references: [id], onDelete: Cascade)
  postId     Int
  user       User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  userId     Int
  parent     Comment?  @relation("CommentReplies", fields: [parentId], references: [id], onDelete: Cascade)
  parentId   Int?
  replies    Comment[] @relation("CommentReplies")
  body       String
  status     String    @default("approved") // approved | hidden | rejected
  spamScore  Int       @default(0)
  spamReason String?   // kode internal, tidak ditampilkan ke pembaca
  createdAt  DateTime  @default(now()) @onCreate(now())
  updatedAt  temporal.UpdatedAt
  deletedAt  DateTime?

  @@index([postId, status, createdAt])
  @@index([userId])
  @@index([parentId])
  @@index([status, createdAt])
}
```

Migrasi reaksi anonim: karena anonim dihilangkan, **hapus data `PostReaction` lama** (tidak bisa dipetakan ke akun). **Keputusan: hitungan like/dislike lama di-reset ke nol** (tanpa kolom warisan). Jumlah yang tampil murni dari reaksi akun.

## Tahapan

### Fase 1 — Akun pembaca + Turnstile
1. Env: `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` (jangan di-commit). Buat `src/lib/turnstile.ts` yang memverifikasi token ke `https://challenges.cloudflare.com/turnstile/v0/siteverify` di server; gagal verifikasi = tolak dengan pesan umum. Widget client diberi `data-sitekey`; tangani bila skrip gagal dimuat (tombol nonaktif + pesan).
2. Halaman `app/daftar` + perluas `app/login` (`react-hook-form`, komponen shadcn). Server action `register`: validasi email, kata sandi ≥12 karakter, hash `bcryptjs`, `role: 'reader'`, pesan netral untuk email duplikat.
3. `login`: wajib Turnstile; redirect per role (`admin` → `/admin`, `reader` → `next` yang divalidasi path relatif internal). Tolak `isBanned`.
4. Rate limit login/daftar/komentar (tabel kecil `RateLimit(key, count, windowStart)` atau memori bila single instance) — hashing IP, tanpa menyimpan IP mentah.
5. Pastikan seluruh `app/admin/**` dan `app/api/admin/**` memakai `requireAdmin`. Header publik: tombol Masuk/Daftar atau menu akun + Keluar.
6. Cookie consent diperbarui: cookie sesi `baslog_session` (first-party, HttpOnly) dan cookie Turnstile pihak ketiga (Cloudflare); jelaskan di banner/halaman privasi.

### Fase 2 — Reaksi wajib login
1. Migrasi (lihat skema); `npm run contract:emit`; ikuti workflow skill `prisma-8`.
2. Ubah `app/api/reactions/route.ts`: wajib sesi (401 bila tidak), upsert/hapus per `(postId, userId)`, hanya artikel terbit, kembalikan agregat.
3. Hapus kode cookie ID browser anonim dan logika consent yang hanya melayani reaksi anonim (consent tetap untuk cookie lain).
4. UI: pembaca belum login melihat jumlah, tombol mengarah ke `/login?next=…`. Pengguna login melihat reaksinya aktif.

### Fase 3 — Komentar berutas satu tingkat
1. Server action `createComment` / `deleteOwnComment` (soft delete). Syarat: login, tidak banned, Turnstile, artikel terbit, 1–1000 karakter, teks polos (render sebagai teks, bukan HTML), balasan hanya ke komentar tingkat atas yang `approved`.
2. Pipeline saat kirim: normalisasi → skor spam (lihat bawah) → tentukan `status` → simpan.
3. Tampilan publik: hanya `approved`, terbaru dulu, balasan dikelompokkan di bawah induk, paginasi "muat lebih banyak".
4. Komentar lolos filter langsung `approved` dan tampil (terbaru di atas). Komentar yang ditolak otomatis **tidak tampil** dan penulis diberi tahu alasannya (lihat Fase 4); form tidak di-reset agar bisa diperbaiki.
5. Umpan balik sukses/gagal memakai pola alert/toast shadcn yang sudah ada, bahasa Indonesia aman, form tidak reset saat gagal.

### Fase 4 — Filter slot judi (kamus + skor)

Lokasi: `src/lib/moderation/spam-dictionary.ts` (daftar dan bobot) dan `src/lib/moderation/spam-filter.ts` (logika). Tambahan istilah yang dapat diatur admin disimpan di `SiteSetting` (`moderation.extraTerms`), digabung saat runtime.

**Normalisasi sebelum pencocokan** (agar tidak lolos dengan trik penulisan):
- huruf kecil, Unicode NFKC (menangani huruf fullwidth/matematis), hapus karakter zero-width;
- peta homoglif/leet: `0→o, 1→i/l, 3→e, 4→a, 5→s, 7→t, @→a, $→s, !→i`;
- varian tanpa pemisah (`s.l.o.t`, `s l o t`, `s_l_o_t` → `slot`) dan pengurangan huruf berulang (`gaaacor` → `gacor`);
- ekstrak URL/domain dan nomor kontak (WA/Telegram) untuk pemeriksaan terpisah.

**Tingkat kamus awal** (dapat diperluas; pencocokan batas kata atau substring pada teks tanpa pemisah):

| Tingkat | Aksi | Contoh istilah |
|---|---|---|
| A — Pasti judi (skor 100, auto **rejected**) | tolak otomatis | `judi online`, `judol`, `slot gacor`, `slot online`, `situs slot`, `agen slot`, `link slot`, `slot88`, `slot777`, `slot pulsa`, `slot dana`, `slot receh`, `maxwin`, `maxwin slot`, `rtp slot`, `rtp live`, `bocoran slot`, `pola slot`, `togel`, `toto macau`, `togel online`, `bandar togel`, `bandar bola`, `bandarq`, `bandar judi`, `judi bola`, `judi poker`, `poker online`, `sbobet`, `pkv games`, `domino qq`, `dominoqq`, `joker123`, `situs gacor`, `slot demo gratis daftar` |
| B — Kuat (skor 50 per kemunculan) | tandai | `gacor`, `jackpot`, `jp paus`, `scatter`, `zeus`, `gates of olympus`, `sweet bonanza`, `starlight princess`, `mahjong ways`, `pragmatic play`, `pg soft`, `deposit pulsa`, `depo 5k`, `depo 10k`, `depo 25k`, `tanpa potongan`, `bonus new member`, `bonus deposit`, `bonus 100%`, `freebet`, `free spin`, `cashback slot`, `rollingan`, `wd cepat`, `wd lancar`, `withdraw cepat`, `link alternatif`, `link resmi`, `anti rungkad`, `anti lag`, `server thailand`, `server kamboja` |
| C — Lemah (skor 15) | tambah skor saja | `slot`, `bet`, `spin`, `cuan`, `hoki`, `menang besar`, `modal receh`, `daftar sekarang`, `klik link`, `hubungi wa`, `chat telegram`, `bio`, `jam gacor` |

**Sinyal tambahan:**
- tautan/domain di komentar: +40; domain berpola judi (`slot`, `gacor`, `toto`, `bet`, `win`, `jp`, `88`, `777`, TLD murah `.xyz/.top/.site/.online/.vip/.club/.icu`): +60;
- nomor WA/Telegram, `t.me/`, `wa.me/`: +50;
- emoji uang/dadu berlebih (≥4) atau huruf kapital >60%: +20;
- akun baru (<24 jam) dengan tautan: +30;
- komentar identik/mirip dengan komentar lain dari pengguna sama dalam 24 jam: +50.

**Keputusan:**
| Skor | Status | Tindakan |
|---|---|---|
| ≥100 | `rejected` (auto-reject) | simpan 7 hari untuk audit lalu dihapus; `spamStrikes + 1`; ≥3 strike → akun `isBanned` |
| 40–99 | `approved` + tanda "diduga spam" | tetap tayang, masuk daftar tinjauan admin untuk disembunyikan bila perlu |
| <40 | `approved` | tayang langsung |

**Pemberitahuan alasan ke penulis** (pesan aman, tanpa membocorkan daftar kamus lengkap):
- Terkena tingkat A / skor ≥100 karena istilah judi: "Komentar ditolak karena mengandung istilah yang terkait judi online/slot. Hapus kata tersebut lalu kirim ulang."
- Karena tautan/kontak: "Komentar ditolak karena memuat tautan atau kontak (WA/Telegram). Hapus tautan tersebut lalu kirim ulang."
- Karena duplikat: "Komentar yang sama sudah Anda kirim. Mohon tidak mengulang."
- Kode alasan internal (`A:judi online`) tetap hanya di server/admin; klien hanya menerima kategori (`judi`, `tautan`, `duplikat`). Kata spesifik yang cocok tidak disebut agar kamus tidak mudah dihindari.
- Strike tetap bertambah; peringatkan di pesan setelah strike ke-2 bahwa akun bisa diblokir.

Penting:
- Hindari pemblokiran kata tunggal yang punya makna sah (`slot` waktu, `bet`, `toto` sebagai nama). Itu sebabnya kata umum hanya menambah skor, bukan menolak.
- Simpan `spamScore` dan `spamReason` (kode seperti `A:judi online`) hanya di server/admin; jangan dikirim ke klien.
- Sediakan skrip uji `scripts/test-spam-filter.ts` dengan kumpulan contoh positif (judi) dan negatif (kalimat blog normal) untuk mencegah false positive saat kamus diubah.
- Pembaruan kamus rutin: judi online sering berganti istilah; buat admin dapat menambah istilah tanpa deploy lewat `moderation.extraTerms`.

### Fase 5 — Moderasi admin (pasca-terbit)
1. Halaman `app/admin/komentar`: tab `Diduga spam` (approved dengan skor 40–99), `Semua`, `Disembunyikan`, `Ditolak otomatis`. Aksi: sembunyikan, pulihkan, hapus, blokir pengguna, sembunyikan massal. Tampilkan skor/alasan spam.
2. Pola CRUD admin sesuai `AGENTS.md`: dialog konfirmasi, pending/disabled state, pesan Indonesia aman, tanpa error mentah Prisma.
3. Setelan di admin: istilah tambahan filter, ambang skor, ukuran DB saat ini.
4. Hitungan komentar menunggu di dasbor admin.

### Fase 6 — Pembersihan dan privasi
1. Job pembersihan: komentar `rejected` >7 hari, sesi kedaluwarsa.
2. Halaman kebijakan privasi singkat; opsi hapus akun (cascade menghapus komentar/reaksi).
3. Tautan di komentar tidak dijadikan hyperlink (tampil teks biasa).

## Panduan UI (harus senada dengan desain saat ini)

Sumber acuan: `app/login/page.tsx` + `login-form.tsx`, `app/cerita/[slug]/page.tsx` + `reaction-controls.tsx`, `app/cookie-consent.tsx`, dan `app/admin/_components/crud-alert-dialog.tsx`. Jangan memperkenalkan gaya baru; salin pola yang sudah ada.

**Token visual yang dipakai sekarang**
| Elemen | Nilai yang dipakai |
|---|---|
| Latar halaman | `#f8f7f4`; teks `#272923` |
| Kartu/panel | `bg-[#fffdfa]`, `border-[#e9e7e1]`/`#e8e1d8`, `rounded-xl`, `p-5` |
| Aksen (terakota) | `#bd6849` (hover/fokus/label), `#8b5e49` (tautan, teks aksen), `#d49b80` di panel gelap |
| Tombol utama | `h-12 rounded-xl bg-[#30342d] text-white hover:bg-[#bd6849]`, `disabled:opacity-60` |
| Tombol sekunder | `rounded-lg border border-[#d9d7cf] text-[#55584f] hover:bg-[#f5f3ee]` |
| Input | pembungkus `rounded-xl border border-[#e5e3dc] bg-white px-4 focus-within:border-[#bd6849]`, ikon lucide 16px `#96958b`, `h-12`, label `text-xs font-medium text-[#505149]` |
| Pesan galat | `role="alert"`, `rounded-lg bg-red-50 px-4 py-3 text-xs text-red-700` |
| Judul | `font-serif`; label kecil `text-[10px] font-semibold uppercase tracking-[.2em] text-[#bd6849]` |
| Fokus | `focus-visible:outline-2 outline-offset-2 outline-[#8b5e49]` |
| Ikon | `lucide-react`; teks Indonesia |

**Penerapan per komponen baru**
1. **`app/daftar`**: salin tata letak `app/login/page.tsx` (dua kolom, panel gelap `#30342d` di desktop, form di kanan), ubah label kecil menjadi "BERGABUNG" dan judul "Buat akunmu." Pakai gaya input/tombol/galat yang sama. Teks login diubah dari "Masuk Admin / kredensial admin" menjadi netral untuk admin dan pembaca. Tautan silang "Belum punya akun? Daftar" / "Sudah punya akun? Masuk" bergaya `text-[#8b5e49] hover:text-[#bd6849]`.
2. **Turnstile**: dibungkus pada blok bergaya input (`rounded-xl border border-[#e5e3dc] bg-white`), `theme: 'light'`, ukuran `flexible` agar rapi di mobile; sediakan placeholder skeleton `animate-pulse bg-[#eeede7]` seperti Suspense di login saat widget memuat.
3. **Reaksi (`reaction-controls.tsx`)**: pertahankan kartu `mt-12 rounded-xl border bg-[#fffdfa] p-5`; hapus logika consent/cookie anonim; tombol thumbs tetap pakai ikon + label + jumlah. Untuk pembaca belum login, tombol tetap tampil dan mengarah ke `/login?next=…` dengan teks bantu kecil "Masuk untuk memberi reaksi".
4. **Komentar**: bagian baru di bawah reaksi dengan kartu bergaya sama. Judul `font-serif text-xl` ("Komentar (n)"); form: textarea bergaya input (`rounded-xl`, tinggi minimal 3 baris), penghitung karakter `text-[10px] text-[#96958b]`, tombol utama "Kirim komentar" gaya tombol utama versi `h-10`. Item komentar: avatar inisial bulat `bg-[#f1f0eb] text-[#8b5e49]`, nama `text-sm font-medium`, tanggal `text-xs text-[#96958b]` lewat `components/local-date.tsx`, isi `text-sm leading-6 text-[#353830]`; balasan menjorok kiri dengan garis `border-l border-[#e9e7e1] pl-4`. Tombol "Balas"/"Hapus" bergaya tautan kecil `text-xs text-[#8b5e49]`.
5. **Umpan balik komentar & penolakan**: alasan penolakan memakai blok galat gaya login (`role="alert"` merah muda); sukses memakai pola alert/toast yang sudah ada. Di sisi admin tetap `FeedbackAlertDialog` (`app/admin/_components/crud-alert-dialog.tsx`) dan komponen `components/ui/alert-dialog.tsx`.
6. **Header publik**: tombol Masuk/Daftar dan menu akun bergaya pil seperti tautan "← Baslog" (`rounded-full border border-[#e9e7e1] bg-[#f8f7f4]/95 px-4 py-2 text-xs`), tanpa menambah bar navigasi baru bila belum ada.
7. **`app/admin/komentar`**: gunakan layout, tabel/daftar, tombol, dan dialog konfirmasi yang sama dengan halaman admin lain (`artikel`, `kategori`, `pengguna`); periksa dulu pola tabelnya sebelum menulis. Badge status mengikuti gaya chip kategori (`rounded-full bg-[#f1f0eb] text-[10px] uppercase`) dengan variasi warna lembut (mis. merah muda untuk "Diduga spam").
8. **Cookie consent**: perbarui teks saja; komponen dan gayanya tidak diubah.
9. **shadcn/ui & form**: sesuai `AGENTS.md`, pakai komponen shadcn yang ada, `react-hook-form` untuk form baru, dan periksa `components/ui` sebelum menambah komponen (saat ini hanya `button` dan `alert-dialog`). Tambahan shadcn (`textarea`, `input`, `badge`) boleh dipakai bila diberi tema token di atas, bukan warna bawaan.

**Verifikasi UI sebelum selesai**
- Jalankan dev server dan bandingkan visual halaman login/daftar, artikel + komentar, dan admin komentar dengan halaman yang sudah ada (tangkapan layar desktop 1280px dan mobile 375px).
- Pastikan kontras teks/aksen, fokus keyboard, `aria-label`/`role="alert"`, dan tidak ada pergeseran tata letak saat widget Turnstile dimuat.
- Tidak ada warna/font/ukuran baru di luar tabel token, kecuali disetujui.

## Pengujian
- Otorisasi: reaksi/komentar tanpa sesi ditolak; pembaca tidak bisa ke `/admin` atau API admin; `next` tidak bisa open-redirect.
- Turnstile: token kosong/palsu/kedaluwarsa ditolak; skrip gagal dimuat ditangani.
- Filter spam: set contoh judi (termasuk variasi leet/spasi/huruf fullwidth/tautan) auto-rejected; kalimat blog normal lolos; kata ambigu (`slot waktu`) tidak ditolak sendirian.
- Komentar: XSS, batas panjang, balasan satu tingkat, komentar bersih langsung tayang, komentar terkena kamus ditolak dengan alasan kategori yang benar.
- Migrasi: data reaksi lama diproses sesuai keputusan; unique `(postId, userId)` berfungsi.
- `npm run lint`, `npm run build`, mobile/aksesibilitas, verifikasi mode produksi tanpa error internal di UI.

## Kriteria selesai
- Hanya pengguna login yang dapat like/dislike/komentar; reaksi anonim tidak ada lagi.
- Daftar/login/komentar dilindungi Turnstile dan rate limit.
- Komentar langsung tayang kecuali terkena kamus; spam judi/slot ditolak otomatis dengan alasan yang jelas ke penulis.
- Admin dapat memoderasi dan memperbarui kamus tanpa deploy.
- Pemakaian DB dipantau dan tetap jauh di bawah 500 MB.

## Urutan rilis
| Fase | Isi | Ukuran |
|---|---|---|
| 1 | Akun pembaca + Turnstile + rate limit | sedang |
| 2 | Reaksi wajib login | kecil |
| 3 | Komentar berutas | sedang |
| 4 | Filter slot judi | sedang |
| 5 | Moderasi admin | sedang |
| 6 | Pembersihan & privasi | kecil |

## Keputusan yang sudah ditetapkan
- Hitungan reaksi anonim lama di-reset ke nol.
- Komentar default `approved`; ditolak otomatis hanya karena kamus/tautan/duplikat, dengan alasan diberitahukan.

## Status implementasi

Fase 1–6 diimplementasikan. Deviasi dari rencana: rate limit login/daftar/komentar di memori proses (best-effort); komentar dibatasi 100 komentar tingkat atas tanpa tombol "muat lebih banyak"; pembersihan komentar ditolak (>7 hari) dan sesi kedaluwarsa berjalan oportunistik saat komentar dikirim; pemantauan ukuran DB belum dibuat. Kunci Turnstile uji dipasang di `.env` lokal — ganti dengan kunci asli untuk produksi.
