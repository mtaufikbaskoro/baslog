import { Suspense } from 'react';
import { requireAdmin } from '@/src/lib/session';
import { db } from '@/src/prisma/db';
import { CommentTable, type AdminComment } from './comment-table';

export default function CommentsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  return <Suspense fallback={<main className="min-h-screen bg-[#f7f8fa]" aria-label="Memuat komentar" />}><CommentsContent searchParams={searchParams} /></Suspense>;
}

const TABS = ['spam', 'semua', 'disembunyikan', 'ditolak'] as const;
type Tab = (typeof TABS)[number];

async function CommentsContent({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireAdmin();
  const requested = (await searchParams).tab;
  const tab: Tab = TABS.includes(requested as Tab) ? (requested as Tab) : 'spam';
  const rows = await db.orm.public.Comment.orderBy((comment) => comment.createdAt.desc()).limit(500).all();

  const matches = (row: (typeof rows)[number]) =>
    tab === 'spam' ? row.status === 'approved' && !row.deletedAt && row.spamScore >= 40
    : tab === 'semua' ? row.status !== 'rejected' && !row.deletedAt
    : tab === 'disembunyikan' ? row.status === 'hidden'
    : row.status === 'rejected';
  const selected = rows.filter(matches).slice(0, 200);
  const counts = {
    spam: rows.filter((row) => row.status === 'approved' && !row.deletedAt && row.spamScore >= 40).length,
    semua: rows.filter((row) => row.status !== 'rejected' && !row.deletedAt).length,
    disembunyikan: rows.filter((row) => row.status === 'hidden').length,
    ditolak: rows.filter((row) => row.status === 'rejected').length,
  };

  const userIds = [...new Set(selected.map((row) => row.userId))];
  const postIds = [...new Set(selected.map((row) => row.postId))];
  const [users, posts, extra] = await Promise.all([
    userIds.length ? db.orm.public.User.where((user) => user.id.in(userIds)).all() : [],
    postIds.length ? db.orm.public.Post.where((post) => post.id.in(postIds)).all() : [],
    db.orm.public.SiteSetting.where({ key: 'moderation.extraTerms' }).first(),
  ]);
  const userMap = new Map(users.map((user) => [user.id, user]));
  const postMap = new Map(posts.map((post) => [post.id, post]));

  const comments: AdminComment[] = selected.map((row) => {
    const user = userMap.get(row.userId);
    return {
      id: row.id,
      body: row.body,
      status: row.status,
      deleted: !!row.deletedAt,
      spamScore: row.spamScore,
      spamReason: row.spamReason,
      createdAt: row.createdAt.toISOString(),
      userId: row.userId,
      userName: user?.name || user?.username || user?.email || 'Pengguna',
      userEmail: user?.email ?? '',
      userBanned: !!user?.isBanned,
      postTitle: postMap.get(row.postId)?.title ?? 'Artikel',
      postSlug: postMap.get(row.postId)?.slug ?? '',
    };
  });

  return <section className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
    <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div><p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#bd6849]">Ruang admin</p><h1 className="mt-2 font-serif text-3xl tracking-tight sm:text-[34px]">Komentar</h1><p className="mt-2 text-[13px] text-[#858b86]">Tinjau komentar pembaca. Komentar tayang otomatis kecuali terkena kamus spam.</p></div>
      <span className="rounded-full border border-[#e8eaeb] bg-white px-4 py-2 text-xs text-[#777e78]">{counts.semua} komentar tayang</span>
    </div>
    <div className="mt-8"><CommentTable tab={tab} counts={counts} comments={comments} extraTerms={extra?.value ?? ''} /></div>
    <p className="mt-8 text-center text-[10px] text-[#a3a8a3]">Baslog Admin · Moderasi komentar</p>
  </section>;
}
