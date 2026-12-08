"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Cookie } from "lucide-react";
import { usePathname } from "next/navigation";

const CONSENT_COOKIE = "baslog_cookie_consent";
const CONSENT_STORAGE = "baslog_cookie_preference";

function getPreference(): "accepted" | "rejected" | null {
  const accepted = document.cookie.split("; ").some((cookie) => cookie.startsWith(`${CONSENT_COOKIE}=accepted-v1`));
  if (accepted) return "accepted";
  const preference = window.localStorage.getItem(CONSENT_STORAGE);
  return preference === "rejected" ? "rejected" : null;
}

export default function CookieConsent() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setVisible(getPreference() === null);
      setReady(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  function savePreference(preference: "accepted" | "rejected") {
    if (preference === "accepted") {
      window.localStorage.removeItem(CONSENT_STORAGE);
      const secure = window.location.protocol === "https:" ? "; Secure" : "";
      document.cookie = `${CONSENT_COOKIE}=accepted-v1; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
    } else {
      document.cookie = `${CONSENT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
      window.localStorage.setItem(CONSENT_STORAGE, "rejected");
    }
    setVisible(false);
  }

  function reopen() {
    setVisible(true);
  }

  useEffect(() => {
    if (!ready) return;
    window.dispatchEvent(new CustomEvent("baslog-cookie-preference", { detail: getPreference() }));
  }, [ready, visible]);

  if (!ready || pathname.startsWith("/admin")) return null;

  return (
    <>
      <button
        type="button"
        onClick={reopen}
        aria-label="Ubah persetujuan cookie"
        title="Ubah persetujuan cookie"
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-1.5 rounded-full border border-[#e8e1d8] bg-[#fffdfa] px-3 py-2 text-xs text-[#6e7068] shadow-md hover:text-[#8b5e49] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8b5e49]"
      >
        <Cookie size={14} aria-hidden="true" />
        Cookie
      </button>
      {visible && <section
      aria-label="Persetujuan penggunaan cookie"
      aria-describedby="cookie-consent-description"
      className="fixed inset-x-4 bottom-16 z-50 mx-auto max-w-xl rounded-xl border border-[#e8e1d8] bg-[#fffdfa] p-5 text-[#353830] shadow-xl sm:inset-x-6"
    >
      <h2 className="font-serif text-xl">Penggunaan cookie</h2>
      <p id="cookie-consent-description" className="mt-2 text-sm leading-6 text-[#6e7068]">
        Baslog menggunakan cookie first-party untuk mengingat pilihan ini dan, saat Anda masuk, cookie sesi (HttpOnly) agar akun Anda dikenali. Akun menyimpan email, nama tampilan, reaksi, dan komentar Anda. Verifikasi keamanan{' '}
        <a
          href="https://www.cloudflare.com/turnstile-privacy-policy/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#8b5e49] underline decoration-[#bd6849] underline-offset-2 hover:text-[#bd6849]"
        >
          Cloudflare Turnstile
        </a>{' '}
        dimuat pada halaman masuk, daftar, dan komentar. Lihat{' '}
        <Link
          href="/privasi"
          className="text-[#8b5e49] underline decoration-[#bd6849] underline-offset-2 hover:text-[#bd6849]"
        >
          Kebijakan Privasi
        </Link>{' '}
        untuk detail selengkapnya. Pilihan ini berlaku selama satu tahun.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => savePreference("accepted")}
          className="rounded-lg bg-[#30342d] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#8b5e49] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8b5e49]"
        >
          Setuju
        </button>
        <button
          type="button"
          onClick={() => savePreference("rejected")}
          className="rounded-lg border border-[#d9d7cf] px-4 py-2.5 text-sm font-medium text-[#55584f] transition hover:bg-[#f5f3ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8b5e49]"
        >
          Tolak
        </button>
      </div>
    </section>}
    </>
  );
}
