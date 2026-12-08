import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Kebijakan Privasi — Baslog',
  description: 'Informasi mengenai penggunaan cookie, data akun pembaca, dan verifikasi keamanan Cloudflare Turnstile di Baslog.',
};

const linkClass = 'text-[#8b5e49] underline decoration-[#bd6849] underline-offset-2 hover:text-[#bd6849]';

export default function PrivacyPage() {
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-6 py-12 text-[#272923]">
      <Link
        href="/"
        className="sticky top-4 z-20 inline-flex rounded-full border border-[#e9e7e1] bg-[#f8f7f4]/95 px-4 py-2 text-xs text-[#8b5e49] shadow-sm backdrop-blur"
      >
        ← Baslog
      </Link>

      <article className="mt-8 rounded-xl border border-[#e9e7e1] bg-[#fffdfa] p-6 sm:p-8">
        <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#bd6849]">PRIVASI &amp; COOKIE</p>
        <h1 className="mt-2 font-serif text-3xl leading-tight sm:text-4xl">Kebijakan Privasi</h1>
        <p className="mt-3 text-sm leading-6 text-[#77786e]">
          Ringkasan bagaimana Baslog mengelola cookie, data akun pembaca, serta perlindungan anti-bot.
        </p>

        <div className="mt-8 space-y-6 text-sm leading-7 text-[#353830]">
          <section>
            <h2 className="font-serif text-xl text-[#272923]">1. Cookie yang digunakan</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>
                <strong>Persetujuan cookie (<code>baslog_cookie_consent</code>):</strong> cookie first-party untuk menyimpan pilihan persetujuan Anda selama satu tahun.
              </li>
              <li>
                <strong>Sesi akun (<code>baslog_session</code>):</strong> cookie first-party (<code>HttpOnly</code>, berlaku 7 hari) yang hanya dibuat saat Anda masuk agar akun Anda tetap dikenali.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-serif text-xl text-[#272923]">2. Data akun pembaca</h2>
            <p className="mt-2">
              Saat mendaftar, Baslog menyimpan alamat email, kata sandi terenkripsi (hash), nama tampilan, serta reaksi (suka/tidak suka) dan komentar yang Anda kirim. Alamat email tidak ditampilkan ke publik.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-xl text-[#272923]">3. Verifikasi keamanan (Cloudflare Turnstile)</h2>
            <p className="mt-2">
              Halaman masuk, pendaftaran, dan pengiriman komentar dilindungi oleh <strong>Cloudflare Turnstile</strong> dalam mode <em>invisible</em> untuk mencegah spam dan penyalahgunaan otomatis. Layanan ini memproses sinyal teknis minimal dari browser Anda sesuai dengan{' '}
              <a
                href="https://www.cloudflare.com/turnstile-privacy-policy/"
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                Cloudflare Turnstile Privacy Addendum
              </a>{' '}
              dan{' '}
              <a
                href="https://www.cloudflare.com/privacypolicy/"
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                Kebijakan Privasi Cloudflare
              </a>
              .
            </p>
          </section>

          <section>
            <h2 className="font-serif text-xl text-[#272923]">4. Penghapusan akun &amp; kontak</h2>
            <p className="mt-2">
              Jika Anda ingin menghapus akun beserta reaksi dan komentar yang terkait, hubungi pengelola melalui{' '}
              <a href="mailto:bzkmr@proton.mail.com?subject=Permintaan%20Hapus%20Akun%20Baslog" className={linkClass}>
                bzkmr@proton.mail.com
              </a>
              .
            </p>
          </section>
        </div>
      </article>
    </main>
  );
}
