import { Router } from "express";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { comments, profiles } from "@/db/schema";
import { getVisiblePost } from "@/api/posts";
import { requireAuth } from "@/lib/auth";
import {
  DEFAULT_COMMENTS_LIMIT,
  getComments,
  MAX_COMMENTS_LIMIT,
} from "@/lib/comments";
import { HttpError } from "@/lib/http";
import { createNotification } from "@/lib/notifications";

// Rotas de comentários de um post — montadas em /api/posts (em api/index.ts).
export const postCommentsRouter = Router();

// Rotas de um comentário individual — montadas em /api/comments.
export const commentsRouter = Router();

const contentSchema = z.object({
  content: z.string().trim().min(1, "Comentário é obrigatório").max(500),
});

const listQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_COMMENTS_LIMIT)
    .default(DEFAULT_COMMENTS_LIMIT),
  cursor: z.string().optional(),
});

async function getVisibleComment(commentId: string) {
  const [comment] = await db
    .select({
      id: comments.id,
      postId: comments.postId,
      authorId: comments.authorId,
      deletedAt: comments.deletedAt,
    })
    .from(comments)
    .where(eq(comments.id, commentId))
    .limit(1);
  if (!comment || comment.deletedAt) throw new HttpError(404, "Comentário não encontrado");
  return comment;
}

postCommentsRouter.get("/:postId/comments", async (req, res) => {
  const postId = z.string().uuid("Id de post inválido").parse(String(req.params.postId));
  const query = listQuerySchema.parse(req.query);

  // Garante 404 se o post não existe ou foi excluído.
  await getVisiblePost(postId);

  const result = await getComments({ postId, cursor: query.cursor, limit: query.limit });
  res.json(result);
});

postCommentsRouter.post("/:postId/comments", requireAuth, async (req, res) => {
  const postId = z.string().uuid("Id de post inválido").parse(String(req.params.postId));
  const { content } = contentSchema.parse(req.body);
  const authorId = req.userId ?? "";

  const post = await getVisiblePost(postId);

  const [comment] = await db
    .insert(comments)
    .values({ postId, authorId, content })
    .returning();
  const [author] = await db
    .select({
      handle: profiles.handle,
      displayName: profiles.displayName,
      avatarUrl: profiles.avatarUrl,
    })
    .from(profiles)
    .where(eq(profiles.userId, authorId))
    .limit(1);

  if (post.authorId !== authorId) {
    await createNotification({
      recipientId: post.authorId,
      type: "comment",
      actorId: authorId,
      postId,
      payload: { commentId: comment.id, content: comment.content },
    });
  }

  res.status(201).json({
    id: comment.id,
    content: comment.content,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
    author,
  });
});

commentsRouter.patch("/:id", requireAuth, async (req, res) => {
  const id = z.string().uuid("Id de comentário inválido").parse(String(req.params.id));
  const { content } = contentSchema.parse(req.body);

  const comment = await getVisibleComment(id);
  if (comment.authorId !== req.userId) {
    throw new HttpError(403, "Você não pode editar este comentário");
  }

  const [updated] = await db
    .update(comments)
    .set({ content, updatedAt: new Date() })
    .where(eq(comments.id, id))
    .returning({
      id: comments.id,
      content: comments.content,
      createdAt: comments.createdAt,
      updatedAt: comments.updatedAt,
    });

  res.json(updated);
});

commentsRouter.delete("/:id", requireAuth, async (req, res) => {
  const id = z.string().uuid("Id de comentário inválido").parse(String(req.params.id));

  const comment = await getVisibleComment(id);
  if (comment.authorId !== req.userId) {
    throw new HttpError(403, "Você não pode excluir este comentário");
  }

  await db.update(comments).set({ deletedAt: new Date() }).where(eq(comments.id, id));

  res.status(204).end();
});
