import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/src/prisma/db";

const BROWSER_COOKIE = "baslog_reaction_id";
async function reactionState(postId: number, browserId: string) {
  const reactions = await db.orm.public.PostReaction.where({ postId }).all();
  return {
    likes: reactions.filter((row) => row.reaction === "like").length,
    dislikes: reactions.filter((row) => row.reaction === "dislike").length,
    mine: reactions.find((row) => row.browserId === browserId)?.reaction ?? null,
  };
}

export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("slug");
  if (!slug || slug.length > 200) return NextResponse.json({ message: "Artikel tidak valid." }, { status: 400 });
  const post = await db.orm.public.Post.where({ slug }).first();
  if (!post?.publishedAt) return NextResponse.json({ message: "Artikel tidak ditemukan." }, { status: 404 });
  const consented = request.cookies.get("baslog_cookie_consent")?.value === "accepted-v1";
  const browserId = consented ? request.cookies.get(BROWSER_COOKIE)?.value : undefined;
  const state = await reactionState(post.id, browserId ?? "");
  if (!consented) state.mine = null;
  return NextResponse.json(state, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  if (request.cookies.get("baslog_cookie_consent")?.value !== "accepted-v1") {
    return NextResponse.json({ message: "Setujui penggunaan cookie untuk memberi reaksi." }, { status: 403 });
  }

  let body: { slug?: unknown; reaction?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ message: "Permintaan tidak valid." }, { status: 400 }); }
  if (typeof body.slug !== "string" || body.slug.length > 200 || !["like", "dislike", null].includes(body.reaction as string | null)) {
    return NextResponse.json({ message: "Permintaan tidak valid." }, { status: 400 });
  }
  const post = await db.orm.public.Post.where({ slug: body.slug }).first();
  if (!post?.publishedAt) return NextResponse.json({ message: "Artikel tidak ditemukan." }, { status: 404 });

  const browserId = request.cookies.get(BROWSER_COOKIE)?.value ?? randomUUID();
  const existing = await db.orm.public.PostReaction.where({ postId: post.id, browserId }).first();
  if (body.reaction === null) {
    if (existing) await db.orm.public.PostReaction.where({ id: existing.id }).delete();
  } else if (existing) {
    await db.orm.public.PostReaction.where({ id: existing.id }).update({ reaction: body.reaction as string });
  } else {
    await db.orm.public.PostReaction.create({ postId: post.id, browserId, reaction: body.reaction as string });
  }
  const state = await reactionState(post.id, browserId);
  const response = NextResponse.json(state, { headers: { "Cache-Control": "no-store" } });
  if (!request.cookies.has(BROWSER_COOKIE)) response.cookies.set(BROWSER_COOKIE, browserId, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  return response;
}
