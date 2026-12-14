import Link from 'next/link';
import { Plus } from 'lucide-react';
import { db } from '@/src/prisma/db';
import { io } from 'next/cache';
import { ArticleList } from './article-list';

export default async function ArticlesPage() {
  await io();
  const [posts, categories, postCategories] = await Promise.all([
    db.orm.public.Post.orderBy((post) => post.updatedAt.desc()).all(),
    db.orm.public.Category.orderBy((category) => category.name.asc()).all(),
    db.orm.public.PostCategory.all(),
  ]);
  return (
    <section className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-[#bd6849]">Ruang admin</p>
          <h1 className="mt-2 font-serif text-3xl">Artikel</h1>
          <p className="mt-2 text-sm text-[#858b86]">Kelola draft dan artikel yang sudah terbit.</p>
        </div>
        <Link
          href="/admin/artikel/baru"
          className="inline-flex w-fit shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#30342d] px-4 py-2.5 text-xs font-medium text-white transition hover:bg-[#bd6849]"
        >
          <Plus size={15} />
          Tulis artikel
        </Link>
      </div>
      <div className="mt-7">
        <ArticleList
          categories={categories.map(({ id, name }) => ({ id, name }))}
          posts={posts.map(({ id, title, slug, excerpt, publishedAt, updatedAt }) => ({
            id,
            title,
            slug,
            excerpt,
            publishedAt: publishedAt?.toISOString() ?? null,
            updatedAt: updatedAt.toISOString(),
            categoryIds: postCategories
              .filter((link) => link.postId === id)
              .map((link) => link.categoryId),
          }))}
        />
      </div>
    </section>
  );
}
