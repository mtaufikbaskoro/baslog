'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { Turnstile } from '@/components/turnstile';
import { LocalDate } from '@/components/local-date';
import { createComment, deleteOwnComment } from './actions';

export type CommentView = {
  id: number;
  parentId: number | null;
  author: string;
  body: string;
  deleted: boolean;
  createdAt: string;
  mine: boolean;
};

const linkButton = 'text-xs text-[#8b5e49] hover:text-[#bd6849] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8b5e49] disabled:opacity-50';

function Avatar({ name }: { name: string }) {
  return <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f1f0eb] text-xs font-semibold uppercase text-[#8b5e49]">{name.trim().charAt(0) || '?'}</span>;
}

function CommentForm({ slug, parentId, onDone, onCancel }: { slug: string; parentId?: number; onDone?: () => void; onCancel?: () => void }) {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [reset, setReset] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const { register, handleSubmit, control, resetField, formState: { errors, isSubmitting } } = useForm<{ body: string }>({ defaultValues: { body: '' } });
  const length = (useWatch({ control, name: 'body' }) ?? '').length;

  const onSubmit = handleSubmit(async ({ body }) => {
    setError('');
    setNotice('');
    try {
      const result = await createComment({ slug, body, parentId: parentId ?? null, turnstileToken: token ?? '' });
      if (result.success) {
        resetField('body');
        setNotice(result.flagged ? 'Komentar terkirim dan akan ditinjau admin.' : 'Komentar terkirim.');
        router.refresh();
        onDone?.();
      } else {
        setError(result.message);
      }
    } catch {
      setError('Koneksi sedang bermasalah. Komentar belum terkirim; silakan coba lagi.');
    }
    setReset((value) => value + 1);
  });

  return (
    <form onSubmit={onSubmit} className="space-y-3" noValidate>
      <label htmlFor={`comment-${parentId ?? 'new'}`} className="sr-only">{parentId ? 'Balasan' : 'Komentar'}</label>
      <textarea
        id={`comment-${parentId ?? 'new'}`}
        rows={3}
        maxLength={1000}
        placeholder={parentId ? 'Tulis balasan…' : 'Tulis komentar…'}
        aria-invalid={!!errors.body}
        className="w-full resize-y rounded-xl border border-[#e5e3dc] bg-white px-4 py-3 text-sm outline-none transition placeholder:text-[#b1b0a8] focus:border-[#bd6849]"
        {...register('body', { required: 'Komentar tidak boleh kosong.', maxLength: { value: 1000, message: 'Komentar maksimal 1000 karakter.' }, validate: (value) => value.trim().length > 0 || 'Komentar tidak boleh kosong.' })}
      />
      <div className="flex items-center justify-between text-[10px] text-[#96958b]"><span>Tautan dan kontak tidak diizinkan.</span><span>{length}/1000</span></div>
      {errors.body && <p role="alert" className="text-xs text-red-700">{errors.body.message}</p>}
      <Turnstile onToken={setToken} resetSignal={reset} />
      {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-xs text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-[#edf5ed] px-4 py-3 text-xs text-[#426b46]">{notice}</p>}
      <div className="flex gap-2">
        <button disabled={isSubmitting || !token} className="h-10 rounded-xl bg-[#30342d] px-5 text-sm font-medium text-white transition hover:bg-[#bd6849] disabled:cursor-not-allowed disabled:opacity-60">{isSubmitting ? 'Mengirim…' : parentId ? 'Kirim balasan' : 'Kirim komentar'}</button>
        {onCancel && <button type="button" onClick={onCancel} className="h-10 rounded-lg border border-[#d9d7cf] px-4 text-sm text-[#55584f] transition hover:bg-[#f5f3ee]">Batal</button>}
      </div>
    </form>
  );
}

function CommentBody({ comment, slug, authenticated, canReply, onDelete, deleting }: { comment: CommentView; slug: string; authenticated: boolean; canReply: boolean; onDelete: (id: number) => void; deleting: boolean }) {
  const [replying, setReplying] = useState(false);
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="flex gap-3">
      <Avatar name={comment.author} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2"><span className="text-sm font-medium">{comment.author}</span><span className="text-xs text-[#96958b]"><LocalDate value={comment.createdAt} /></span></div>
        {comment.deleted ? <p className="mt-1 text-sm italic text-[#96958b]">Komentar telah dihapus.</p> : <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-[#353830]">{comment.body}</p>}
        {!comment.deleted && (
          <div className="mt-1.5 flex gap-4">
            {canReply && authenticated && <button type="button" onClick={() => setReplying((value) => !value)} className={linkButton}>Balas</button>}
            {comment.mine && !confirming && <button type="button" onClick={() => setConfirming(true)} className={linkButton}>Hapus</button>}
            {comment.mine && confirming && <span className="flex items-center gap-3 text-xs text-[#55584f]">Hapus komentar ini?<button type="button" disabled={deleting} onClick={() => onDelete(comment.id)} className="text-xs font-medium text-[#a84940] hover:text-[#8f3b33] disabled:opacity-50">Ya, hapus</button><button type="button" onClick={() => setConfirming(false)} className={linkButton}>Batal</button></span>}
          </div>
        )}
        {replying && <div className="mt-3"><CommentForm slug={slug} parentId={comment.id} onDone={() => setReplying(false)} onCancel={() => setReplying(false)} /></div>}
      </div>
    </div>
  );
}

export function CommentThread({ slug, comments, authenticated }: { slug: string; comments: CommentView[]; authenticated: boolean; loginHref: string; registerHref: string }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState('');
  const top = comments.filter((comment) => comment.parentId === null);

  async function onDelete(id: number) {
    if (deleting) return;
    setDeleting(true);
    setMessage('');
    try {
      const result = await deleteOwnComment(id);
      if (result.success) router.refresh();
      else setMessage(result.message);
    } catch {
      setMessage('Koneksi sedang bermasalah. Komentar belum dihapus.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mt-4">
      {authenticated && <div className="mb-6"><CommentForm slug={slug} /></div>}
      {message && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-xs text-red-700">{message}</p>}
      {top.length === 0 ? <p className="text-sm text-[#77786e]">Belum ada komentar.</p> : (
        <ul className="space-y-6">
          {top.map((comment) => {
            const replies = comments.filter((reply) => reply.parentId === comment.id).reverse();
            return (
              <li key={comment.id}>
                <CommentBody comment={comment} slug={slug} authenticated={authenticated} canReply onDelete={onDelete} deleting={deleting} />
                {replies.length > 0 && (
                  <ul className="mt-4 space-y-4 border-l border-[#e9e7e1] pl-4 sm:ml-11">
                    {replies.map((reply) => <li key={reply.id}><CommentBody comment={reply} slug={slug} authenticated={authenticated} canReply={false} onDelete={onDelete} deleting={deleting} /></li>)}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
