'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Ban, EyeOff, RotateCcw, Trash2 } from 'lucide-react';
import { ConfirmCrudAlertDialog, FeedbackAlertDialog } from '../_components/crud-alert-dialog';
import type { ActionResult } from '../feedback';
import { deleteComment, saveExtraTerms, setCommentStatus, setUserBanned } from './actions';

export type AdminComment = {
  id: number; body: string; status: string; deleted: boolean; spamScore: number; spamReason: string | null;
  createdAt: string; userId: number; userName: string; userEmail: string; userBanned: boolean; postTitle: string; postSlug: string;
};
type Tab = 'spam' | 'semua' | 'disembunyikan' | 'ditolak';
const TAB_LABELS: Record<Tab, string> = { spam: 'Diduga spam', semua: 'Semua', disembunyikan: 'Disembunyikan', ditolak: 'Ditolak otomatis' };
const iconButton = 'inline-flex items-center gap-1.5 rounded-lg border border-[#e5e7e4] px-3 py-1.5 text-[11px] text-[#55584f] transition hover:border-[#bd6849] hover:text-[#bd6849] disabled:opacity-50';

type Confirm = { kind: 'delete'; comment: AdminComment } | { kind: 'ban'; comment: AdminComment } | null;

export function CommentTable({ tab, counts, comments, extraTerms }: { tab: Tab; counts: Record<Tab, number>; comments: AdminComment[]; extraTerms: string }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<ActionResult | null>(null);
  const [confirming, setConfirming] = useState<Confirm>(null);
  const [terms, setTerms] = useState(extraTerms);

  async function perform(work: () => Promise<ActionResult>, fallback: string) {
    if (busy) return;
    setBusy(true);
    try {
      const result = await work();
      if (result.success) setConfirming(null);
      setNotice(result);
    } catch {
      setNotice({ success: false, message: fallback });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl border border-[#e8eaeb] bg-white shadow-sm shadow-[#222722]/[.02]">
        <div className="flex flex-wrap gap-2 border-b border-[#eceeed] px-5 py-4 sm:px-6">
          {(Object.keys(TAB_LABELS) as Tab[]).map((key) => (
            <Link key={key} href={`/admin/komentar?tab=${key}`} prefetch={false} aria-current={tab === key ? 'page' : undefined} className={`rounded-full px-3.5 py-1.5 text-xs transition ${tab === key ? 'bg-[#30342d] text-white' : 'bg-[#f1f2f0] text-[#737a75] hover:text-[#bd6849]'}`}>
              {TAB_LABELS[key]} <span className="ml-1 text-[10px] opacity-70">{counts[key]}</span>
            </Link>
          ))}
        </div>
        {comments.length === 0 ? <p className="px-6 py-14 text-center text-sm text-[#929791]">Tidak ada komentar pada tab ini.</p> : (
          <ul className="divide-y divide-[#eceeed]">
            {comments.map((comment) => (
              <li key={comment.id} className="px-5 py-5 sm:px-6">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#737a75]">
                  <span className="font-medium text-[#222722]">{comment.userName}</span>
                  <span>{comment.userEmail}</span>
                  {comment.userBanned && <span className="rounded-full bg-[#f1f0eb] px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#a84940]">Diblokir</span>}
                  {comment.status === 'hidden' && <span className="rounded-full bg-[#f1f0eb] px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#8b5e49]">Disembunyikan</span>}
                  {comment.spamScore >= 40 && <span className="rounded-full bg-[#fff0ee] px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#9b4038]">Skor spam {comment.spamScore}</span>}
                  <time dateTime={comment.createdAt} className="ml-auto text-[#a3a8a3]">{new Date(comment.createdAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</time>
                </div>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-[#353830]">{comment.body}</p>
                <p className="mt-1.5 text-[11px] text-[#929791]">Pada: {comment.postSlug ? <Link href={`/cerita/${comment.postSlug}`} className="text-[#8b5e49] hover:text-[#bd6849]">{comment.postTitle}</Link> : comment.postTitle}{comment.spamReason && <> · Alasan: <code className="text-[#9b4038]">{comment.spamReason}</code></>}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {comment.status === 'approved' && !comment.deleted && <button type="button" disabled={busy} onClick={() => perform(() => setCommentStatus(comment.id, 'hidden'), 'Terjadi kendala saat menyembunyikan komentar. Silakan coba lagi.')} className={iconButton}><EyeOff size={13} /> Sembunyikan</button>}
                  {comment.status === 'hidden' && <button type="button" disabled={busy} onClick={() => perform(() => setCommentStatus(comment.id, 'approved'), 'Terjadi kendala saat memulihkan komentar. Silakan coba lagi.')} className={iconButton}><RotateCcw size={13} /> Pulihkan</button>}
                  <button type="button" disabled={busy} onClick={() => setConfirming({ kind: 'delete', comment })} className={iconButton}><Trash2 size={13} /> Hapus</button>
                  {!comment.userBanned
                    ? <button type="button" disabled={busy} onClick={() => setConfirming({ kind: 'ban', comment })} className={iconButton}><Ban size={13} /> Blokir pengguna</button>
                    : <button type="button" disabled={busy} onClick={() => perform(() => setUserBanned(comment.userId, false), 'Terjadi kendala saat membuka blokir. Silakan coba lagi.')} className={iconButton}><RotateCcw size={13} /> Buka blokir</button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-[#e8eaeb] bg-white p-5 shadow-sm shadow-[#222722]/[.02] sm:p-6">
        <h2 className="text-sm font-semibold">Istilah spam tambahan</h2>
        <p className="mt-1 text-[11px] text-[#929791]">Satu istilah per baris (atau dipisah koma). Komentar yang memuat istilah ini ditolak otomatis. Digabung dengan kamus bawaan judi/slot online.</p>
        <textarea aria-label="Istilah spam tambahan" value={terms} onChange={(event) => setTerms(event.target.value)} rows={5} className="mt-3 w-full rounded-lg border border-[#e5e7e4] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#bd6849]" />
        <button type="button" disabled={busy} onClick={() => perform(() => saveExtraTerms(terms), 'Terjadi kendala saat menyimpan istilah. Silakan coba lagi.')} className="mt-3 inline-flex rounded-lg bg-[#30342d] px-4 py-2.5 text-xs font-medium text-white transition hover:bg-[#bd6849] disabled:opacity-60">{busy ? 'Menyimpan…' : 'Simpan istilah'}</button>
      </section>

      <ConfirmCrudAlertDialog
        open={confirming !== null}
        onOpenChange={(open) => { if (!open && !busy) setConfirming(null); }}
        variant="destructive"
        title={confirming?.kind === 'ban' ? 'Blokir pengguna?' : 'Hapus komentar?'}
        description={confirming?.kind === 'ban'
          ? <>Pengguna <strong>{confirming.comment.userName}</strong> tidak akan dapat masuk dan sesinya diakhiri.</>
          : 'Komentar akan dihapus permanen dan tidak dapat dikembalikan.'}
        confirmLabel={confirming?.kind === 'ban' ? 'Ya, blokir' : 'Ya, hapus'}
        pending={busy}
        onConfirm={() => {
          if (!confirming) return;
          const { kind, comment } = confirming;
          return perform(
            () => (kind === 'ban' ? setUserBanned(comment.userId, true) : deleteComment(comment.id)),
            kind === 'ban' ? 'Terjadi kendala saat memblokir pengguna. Silakan coba lagi.' : 'Terjadi kendala saat menghapus komentar. Silakan coba lagi.',
          );
        }}
      />
      <FeedbackAlertDialog result={notice} onClose={() => setNotice(null)} />
    </div>
  );
}
