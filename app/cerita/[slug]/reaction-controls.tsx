"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Mail, ThumbsDown, ThumbsUp } from "lucide-react";

type ReactionState = { likes: number; dislikes: number; mine: "like" | "dislike" | null; authenticated: boolean };

export default function ReactionControls({ slug, initial }: { slug: string; initial: ReactionState }) {
  const [state, setState] = useState(initial);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [loaded, setLoaded] = useState(false);
  const loginHref = `/login?next=${encodeURIComponent(`/cerita/${slug}`)}`;

  useEffect(() => {
    let cancelled = false;
    void fetch(`/api/reactions?slug=${encodeURIComponent(slug)}`, { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((result) => { if (!cancelled && result) setState(result); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoaded(true); });
    return () => { cancelled = true; };
  }, [slug]);

  async function react(reaction: "like" | "dislike") {
    if (!state.authenticated || pending) return;
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/reactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, reaction: state.mine === reaction ? null : reaction }),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.message ?? "Reaksi belum tersimpan. Silakan coba lagi.");
        if (response.status === 401) setState((current) => ({ ...current, authenticated: false, mine: null }));
        return;
      }
      setState(result);
      setMessage("Reaksi Anda sudah diperbarui.");
    } catch {
      setMessage("Koneksi sedang bermasalah. Reaksi belum tersimpan; silakan coba lagi.");
    } finally {
      setPending(false);
    }
  }

  const disabled = !state.authenticated || pending;
  const buttonClass = "inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm transition enabled:hover:border-[#8b5e49] disabled:cursor-not-allowed disabled:opacity-50";
  return (
    <section className="mt-12 rounded-xl border border-[#e9e7e1] bg-[#fffdfa] p-5" aria-label="Reaksi artikel">
      <h2 className="font-serif text-xl">Bagaimana menurut Anda?</h2>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" disabled={disabled} aria-label="Suka" aria-pressed={state.mine === "like"} onClick={() => react("like")} className={`${buttonClass} ${state.mine === "like" ? "border-[#8b5e49] bg-[#f1f0eb] text-[#8b5e49]" : "border-[#e5e1d8]"}`}><ThumbsUp size={16} aria-hidden="true" /><span aria-hidden="true">{state.likes}</span></button>
        <button type="button" disabled={disabled} aria-label="Tidak suka" aria-pressed={state.mine === "dislike"} onClick={() => react("dislike")} className={`${buttonClass} ${state.mine === "dislike" ? "border-[#8b5e49] bg-[#f1f0eb] text-[#8b5e49]" : "border-[#e5e1d8]"}`}><ThumbsDown size={16} aria-hidden="true" /><span aria-hidden="true">{state.dislikes}</span></button>
        <a
          href={`mailto:bzkmr@proton.mail.com?subject=${encodeURIComponent("Feedback untuk Baslog")}&body=${encodeURIComponent(`Halo,\n\nSaya ingin memberikan feedback tentang artikel: ${slug}\n\n`)}`}
          className="inline-flex items-center gap-2 rounded-lg border border-[#e5e1d8] px-4 py-2 text-sm text-[#62645b] transition hover:border-[#8b5e49] hover:text-[#8b5e49] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8b5e49]"
        >
          <Mail size={16} aria-hidden="true" />Feedback
        </a>
      </div>
      <p className="mt-3 min-h-5 text-xs text-[#77786e]" aria-live="polite">
        {!loaded ? "Memeriksa akun…" : !state.authenticated ? <><Link href={loginHref} className="text-[#8b5e49] underline decoration-[#bd6849] underline-offset-2 hover:text-[#bd6849]">Masuk</Link> untuk memberi reaksi.</> : message}
      </p>
    </section>
  );
}
