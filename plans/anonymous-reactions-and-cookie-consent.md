# Rencana: Reaksi anonim dan persetujuan cookie

## Tujuan

Menambahkan like/dislike pada artikel Baslog tanpa mewajibkan pembaca masuk, serta memberi tahu pembaca baru tentang cookie yang dipakai. Persetujuan disimpan per browser, bukan sebagai identitas orang.

## Perilaku persetujuan cookie (implementasi awal)

- Banner/dialog persetujuan tampil di halaman publik jika browser belum menyimpan persetujuan.
- Pilihan **Setuju** menyimpan cookie first-party `baslog_cookie_consent` selama satu tahun; atribut `Path=/`, `SameSite=Lax`, `Secure` di HTTPS, dan `HttpOnly` tidak diperlukan karena pilihan dibuat di client.
- Pilihan **Tolak** menonaktifkan fitur like/dislike dan tidak memasang cookie reaksi. Ingat pilihan penolakan di penyimpanan lokal browser (bukan cookie) agar banner tidak muncul lagi pada setiap kunjungan.
- Tautan/tombol **Pengaturan cookie** selalu tersedia untuk membuka kembali banner dan mengubah pilihan.
- Nilai cookie hanya versi persetujuan, bukan data pribadi. Tidak ada cookie analytics/iklan yang diperkenalkan oleh perubahan ini.
- Persetujuan berlaku untuk browser tersebut. Penghapusan cookie atau browser/perangkat lain akan menampilkan persetujuan lagi.
- Sediakan tautan ke penjelasan cookie/kebijakan privasi bila halaman kebijakan tersedia. Sebelum itu, jelaskan secara ringkas dan jujur bahwa cookie first-party dipakai untuk mengingat pilihan dan (setelah fitur reaksi aktif) mengingat reaksi anonim.
- Jangan memasang cookie identitas reaksi sebelum fitur reaksi dibuat. Persetujuan bukan bukti identitas unik atau mekanisme keamanan.

## Tahapan fitur like/dislike

1. **Persetujuan**: reaksi hanya aktif setelah setuju; jika menolak, nonaktifkan like/dislike. Sediakan pengaturan cookie yang selalu dapat membuka ulang pilihan.
2. **Skema data**: tambah model `PostReaction` berisi relasi artikel, ID browser anonim acak, dan jenis reaksi (`like`/`dislike`); unique constraint `(postId, anonymousId)` dan indeks sesuai kebutuhan. Hapus otomatis saat artikel dihapus.
3. **Migrasi Prisma 8**: ubah `src/prisma/contract.prisma`, buat migrasi aplikasi dan emit contract sesuai workflow repo; jangan mengedit contract generated secara manual.
4. **Endpoint/server action**: validasi input, hanya terima artikel terbit, validasi reaksi, buat/perbarui/hapus reaksi secara idempotent, serta kembalikan jumlah agregat tanpa data identitas.
5. **Cookie identitas reaksi**: ID acak kriptografis, first-party, HttpOnly, Secure di HTTPS, SameSite=Lax, masa berlaku terdokumentasi. Atur hanya setelah consent yang sesuai. Tidak menyimpan IP mentah.
6. **UI artikel**: tampilkan jumlah suka/tidak suka dan tombol aksesibel di `app/cerita/[slug]/page.tsx`; optimistik secara hati-hati dan sediakan status sukses/gagal yang aman.
   - Gunakan ikon thumbs-up dan thumbs-down disertai label teks serta jumlah reaksi, agar makna tombol tetap jelas dan aksesibel.
   - Sediakan tautan `mailto:` ke `bzkmr@proton.mail.com` untuk feedback pembaca. `mailto:` hanya membuka aplikasi email pembaca dan pembaca tetap menekan tombol kirim; tidak ada email otomatis.
7. **Abuse & privasi**: untuk rilis awal jangan terapkan rate limit maupun IP tracking. Jangan klaim satu suara per orang; cookie anonim hanya mencegah pengulangan pada browser yang sama. Turnstile/CAPTCHA juga tidak termasuk cakupan saat ini dan diabaikan sampai direncanakan terpisah.
8. **Pengujian**: migrasi dan constraint, artikel draft ditolak, reaksi berulang/pergantian/pembatalan, cookie consent baru vs tersimpan, tampilan mobile/aksesibilitas, serta build dan pemeriksaan produksi.

## Kriteria selesai

- Pembaca dapat memberi/mengubah/membatalkan like atau dislike tanpa akun.
- Satu browser hanya memiliki satu reaksi aktif per artikel dalam kondisi cookie tersedia; duplikasi lintas browser tetap mungkin dan dijelaskan.
- Persetujuan muncul sekali per browser sampai cookie dihapus/kedaluwarsa, dan tidak menutupi area admin/login.
- Tidak ada data sensitif atau error internal ditampilkan kepada pembaca.
