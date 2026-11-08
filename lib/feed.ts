import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  follows,
  postReactionSummary,
  postReactions,
  posts,
  profiles,
  type ReactionType,
} from "@/db/schema";
import { HttpError } from "@/lib/http";

export const DEFAULT_FEED_LIMIT = 20;
export const MAX_FEED_LIMIT = 50;

const emptySummary = { positive: 0, neutral: 0, negative: 0, total: 0 };

type FeedOptions = {
  viewerId?: string;
  handle?: string;
  cursor?: string;
  limit: number;
};

function encodeCursor(createdAt: Date | string, id: string): string {
  const iso = typeof createdAt === "string" ? createdAt : createdAt.toISOString();
  return Buffer.from(`${iso}_${id}`).toString("base64url");
}

export function decodeCursor(cursor: string): { createdAt: string; id: string } {
  const parts = Buffer.from(cursor, "base64url").toString().split("_");
  if (parts.length !== 2) throw new HttpError(400, "Cursor inválido");
  return { createdAt: parts[0], id: parts[1] };
}

export async function getFeed({ viewerId, handle, cursor, limit }: FeedOptions) {
  const conditions = [isNull(posts.deletedAt)];
  if (handle) conditions.push(eq(profiles.handle, handle));

  // Feed personalizado (apenas para o feed global, sem `handle`): usuário
  // logado que segue alguém vê só posts de quem segue + os próprios posts.
  // Sem usuário logado ou sem follows, o feed mostra todos os posts.
  if (!handle && viewerId) {
    const followed = await db
      .select({ followingId: follows.followingId })
      .from(follows)
      .where(eq(follows.followerId, viewerId));
    if (followed.length > 0) {
      conditions.push(
        inArray(
          posts.authorId,
          followed.map((row) => row.followingId).concat(viewerId),
        ),
      );
    }
  }

  if (cursor) {
    const { createdAt, id } = decodeCursor(cursor);
    conditions.push(
      sql`(${posts.createdAt}, ${posts.id}) < (${createdAt}::timestamptz, ${id}::uuid)`,
    );
  }

  const rows = await db
    .select({
      post: {
        id: posts.id,
        content: posts.content,
        createdAt: posts.createdAt,
        updatedAt: posts.updatedAt,
      },
      author: {
        handle: profiles.handle,
        displayName: profiles.displayName,
        avatarUrl: profiles.avatarUrl,
      },
      summary: {
        positive: postReactionSummary.positive,
        neutral: postReactionSummary.neutral,
        negative: postReactionSummary.negative,
        total: postReactionSummary.total,
      },
    })
    .from(posts)
    .innerJoin(profiles, eq(profiles.userId, posts.authorId))
    .leftJoin(postReactionSummary, eq(postReactionSummary.postId, posts.id))
    .where(and(...conditions))
    .orderBy(desc(posts.createdAt), desc(posts.id))
    .limit(limit + 1);

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  const myReactions = new Map<string, ReactionType>();
  if (viewerId && page.length > 0) {
    const mine = await db
      .select({ postId: postReactions.postId, reaction: postReactions.reaction })
      .from(postReactions)
      .where(
        and(
          eq(postReactions.userId, viewerId),
          inArray(
            postReactions.postId,
            page.map((row) => row.post.id),
          ),
        ),
      );
    for (const reaction of mine) myReactions.set(reaction.postId, reaction.reaction);
  }

  const last = page[page.length - 1];

  return {
    posts: page.map((row) => ({
      ...row.post,
      author: row.author,
      summary: row.summary ?? emptySummary,
      myReaction: myReactions.get(row.post.id) ?? null,
    })),
    nextCursor: hasMore && last ? encodeCursor(last.post.createdAt, last.post.id) : null,
  };
}
