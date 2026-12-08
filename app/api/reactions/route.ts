import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/src/lib/session";
import { db } from "@/src/prisma/db";

async function reactionState(postId: number, userId: number | null) {
  const reactions = await db.orm.public.PostReaction.where({ postId }).all();
  return {
    likes: reactions.filter((row) => row.reaction === "like").length,
    dislikes: reactions.filter((row) => row.reaction === "dislike").length,
    mine: userId === null ? null : reactions.find((row) => row.userId === userId)?.reaction ?? null,
    authenticated: userId !== null,
  };
}

export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("slug");
  if (!slug || slug.length > 200) return NextResponse.json({ message: "Artikel tidak valid." }, { status: 400 });
  const post = await db.orm.public.Post.where({ slug }).first();
  if (!post?.publishedAt) return NextResponse.json({ message: "Artikel tidak ditemukan." }, { status: 404 });
  const user = await getSessionUser();
  return NextResponse.json(await reactionState(post.id, user?.id ?? null), { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ message: "Masuk terlebih dahulu untuk memberi reaksi." }, { status: 401 });

  let body: { slug?: unknown; reaction?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ message: "Permintaan tidak valid." }, { status: 400 }); }
  if (typeof body.slug !== "string" || body.slug.length > 200 || !["like", "dislike", null].includes(body.reaction as string | null)) {
    return NextResponse.json({ message: "Permintaan tidak valid." }, { status: 400 });
  }
  try {
    const post = await db.orm.public.Post.where({ slug: body.slug }).first();
    if (!post?.publishedAt) return NextResponse.json({ message: "Artikel tidak ditemukan." }, { status: 404 });

    const existing = await db.orm.public.PostReaction.where({ postId: post.id, userId: user.id }).first();
    if (body.reaction === null) {
      if (existing) await db.orm.public.PostReaction.where({ id: existing.id }).delete();
    } else if (existing) {
      await db.orm.public.PostReaction.where({ id: existing.id }).update({ reaction: body.reaction as string });
    } else {
      await db.orm.public.PostReaction.create({ postId: post.id, userId: user.id, reaction: body.reaction as string });
    }
    return NextResponse.json(await reactionState(post.id, user.id), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (process.env.NODE_ENV === "development") console.error("[reactions]", error);
    return NextResponse.json({ message: "Reaksi belum tersimpan. Silakan coba lagi." }, { status: 500 });
  }
}
