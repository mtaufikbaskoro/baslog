import Link from 'next/link';
import { getSessionUser } from '@/src/lib/session';
import { db } from '@/src/prisma/db';
import { CommentThread, type CommentView } from './comment-thread';

const TOP_LEVEL_LIMIT = 100;

export async function CommentSection({ postId, slug }: { postId: number; slug: string }) {
  const [user, rows] = await Promise.all([
    getSessionUser(),
    db.orm.public.Comment.where({ postId, status: 'approved' }).orderBy((comment) => comment.createdAt.desc()).limit(500).all(),
  ]);
  const visible = rows.filter((row) => !row.deletedAt || rows.some((other) => other.parentId === row.id && !other.deletedAt));
  const authorIds = [...new Set(visible.map((row) => row.userId))];
  const authors = authorIds.length
    ? await db.orm.public.User.where((author) => author.id.in(authorIds)).all()
    : [];
  const names = new Map(authors.map((author) => [author.id, author.name?.trim() || author.username?.trim() || 'Pembaca']));

  const topLevel = visible.filter((row) => row.parentId === null).slice(0, TOP_LEVEL_LIMIT);
  const topIds = new Set(topLevel.map((row) => row.id));
  const toView = (row: (typeof rows)[number]): CommentView => ({
    id: row.id,
    parentId: row.parentId,
    author: row.deletedAt ? 'Pembaca' : names.get(row.userId) ?? 'Pembaca',
    body: row.deletedAt ? '' : row.body,
    deleted: !!row.deletedAt,
    createdAt: row.createdAt.toISOString(),
    mine: !!user && row.userId === user.id && !row.deletedAt,
  });
  const comments = visible.filter((row) => row.parentId === null ? topIds.has(row.id) : topIds.has(row.parentId)).map(toView);
  const count = visible.filter((row) => !row.deletedAt).length;

  return (
    <section className="mt-6 rounded-xl border border-[#e9e7e1] bg-[#fffdfa] p-5" aria-label="Komentar">
      <h2 className="font-serif text-xl">Komentar ({count})</h2>
      <CommentThread
        slug={slug}
        comments={comments}
        authenticated={!!user}
        loginHref={`/login?next=${encodeURIComponent(`/cerita/${slug}`)}`}
        registerHref={`/daftar?next=${encodeURIComponent(`/cerita/${slug}`)}`}
      />
      {!user && (
        <p className="mt-4 text-xs text-[#77786e]">
          <Link href={`/login?next=${encodeURIComponent(`/cerita/${slug}`)}`} className="text-[#8b5e49] underline decoration-[#bd6849] underline-offset-2 hover:text-[#bd6849]">Masuk</Link> atau{' '}
          <Link href={`/daftar?next=${encodeURIComponent(`/cerita/${slug}`)}`} className="text-[#8b5e49] underline decoration-[#bd6849] underline-offset-2 hover:text-[#bd6849]">daftar</Link> untuk berkomentar.
        </p>
      )}
    </section>
  );
}
