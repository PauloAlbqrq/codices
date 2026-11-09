import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { comments, profiles } from "@/db/schema";
import { HttpError } from "@/lib/http";

export const DEFAULT_COMMENTS_LIMIT = 20;
export const MAX_COMMENTS_LIMIT = 50;

function encodeCursor(createdAt: Date | string, id: string): string {
  const iso = typeof createdAt === "string" ? createdAt : createdAt.toISOString();
  return Buffer.from(`${iso}_${id}`).toString("base64url");
}

function decodeCursor(cursor: string): { createdAt: string; id: string } {
  const parts = Buffer.from(cursor, "base64url").toString().split("_");
  if (parts.length !== 2) throw new HttpError(400, "Cursor inválido");
  return { createdAt: parts[0], id: parts[1] };
}

type ListCommentsOptions = {
  postId: string;
  cursor?: string;
  limit: number;
};

// Lista os comentários de um post em ordem cronológica (mais antigos primeiro),
// com paginação por cursor (createdAt + id), no mesmo formato do feed de posts.
export async function getComments({ postId, cursor, limit }: ListCommentsOptions) {
  const conditions = [eq(comments.postId, postId), isNull(comments.deletedAt)];

  if (cursor) {
    const { createdAt, id } = decodeCursor(cursor);
    conditions.push(
      sql`(${comments.createdAt}, ${comments.id}) > (${createdAt}::timestamptz, ${id}::uuid)`,
    );
  }

  const rows = await db
    .select({
      comment: {
        id: comments.id,
        content: comments.content,
        createdAt: comments.createdAt,
        updatedAt: comments.updatedAt,
      },
      author: {
        handle: profiles.handle,
        displayName: profiles.displayName,
        avatarUrl: profiles.avatarUrl,
      },
    })
    .from(comments)
    .innerJoin(profiles, eq(profiles.userId, comments.authorId))
    .where(and(...conditions))
    .orderBy(asc(comments.createdAt), asc(comments.id))
    .limit(limit + 1);

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  const last = page[page.length - 1];

  return {
    comments: page.map((row) => ({
      ...row.comment,
      author: row.author,
    })),
    nextCursor: hasMore && last ? encodeCursor(last.comment.createdAt, last.comment.id) : null,
  };
}
