import { Router } from "express";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import {
  postReactions,
  posts,
  profiles,
  reactionTypes,
  type ReactionType,
} from "@/db/schema";
import { optionalAuth, requireAuth } from "@/lib/auth";
import {
  DEFAULT_FEED_LIMIT,
  getFeed,
  MAX_FEED_LIMIT,
} from "@/lib/feed";
import { HttpError } from "@/lib/http";
import { createNotification } from "@/lib/notifications";

const router = Router();

const contentSchema = z.object({
  content: z.string().trim().min(1, "Conteúdo é obrigatório").max(2000),
});

const reactionSchema = z.object({
  reaction: z.enum(reactionTypes),
});

async function getVisiblePost(postId: string) {
  const [post] = await db
    .select({ id: posts.id, authorId: posts.authorId, deletedAt: posts.deletedAt })
    .from(posts)
    .where(eq(posts.id, postId))
    .limit(1);
  if (!post || post.deletedAt) throw new HttpError(404, "Post não encontrado");
  return post;
}

router.post("/", requireAuth, async (req, res) => {
  const { content } = contentSchema.parse(req.body);
  const authorId = req.userId ?? "";

  const [post] = await db.insert(posts).values({ authorId, content }).returning();
  const [author] = await db
    .select({
      handle: profiles.handle,
      displayName: profiles.displayName,
      avatarUrl: profiles.avatarUrl,
    })
    .from(profiles)
    .where(eq(profiles.userId, authorId))
    .limit(1);

  res.status(201).json({
    id: post.id,
    content: post.content,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
    author,
    summary: { positive: 0, neutral: 0, negative: 0, total: 0 },
    myReaction: null,
  });
});

router.get("/", optionalAuth, async (req, res) => {
  const query = z
    .object({
      handle: z.string().optional(),
      limit: z.coerce.number().int().min(1).max(MAX_FEED_LIMIT).default(DEFAULT_FEED_LIMIT),
      cursor: z.string().optional(),
    })
    .parse(req.query);

  const feed = await getFeed({
    viewerId: req.userId,
    handle: query.handle,
    cursor: query.cursor,
    limit: query.limit,
  });

  res.json(feed);
});

router.get("/:id", optionalAuth, async (req, res) => {
  const idSchema = z.string().uuid("Id de post inválido");
  const id = idSchema.parse(String(req.params.id));

  const [row] = await db
    .select({
      post: {
        id: posts.id,
        content: posts.content,
        createdAt: posts.createdAt,
        updatedAt: posts.updatedAt,
        deletedAt: posts.deletedAt,
      },
      author: {
        handle: profiles.handle,
        displayName: profiles.displayName,
        avatarUrl: profiles.avatarUrl,
      },
    })
    .from(posts)
    .innerJoin(profiles, eq(profiles.userId, posts.authorId))
    .where(eq(posts.id, id))
    .limit(1);

  if (!row || row.post.deletedAt) throw new HttpError(404, "Post não encontrado");

  let myReaction: ReactionType | null = null;
  if (req.userId) {
    const [mine] = await db
      .select({ reaction: postReactions.reaction })
      .from(postReactions)
      .where(and(eq(postReactions.postId, id), eq(postReactions.userId, req.userId)))
      .limit(1);
    myReaction = mine?.reaction ?? null;
  }

  res.json({
    id: row.post.id,
    content: row.post.content,
    createdAt: row.post.createdAt,
    updatedAt: row.post.updatedAt,
    author: row.author,
    myReaction,
  });
});

router.patch("/:id", requireAuth, async (req, res) => {
  const id = z.string().uuid("Id de post inválido").parse(String(req.params.id));
  const { content } = contentSchema.parse(req.body);

  const post = await getVisiblePost(id);
  if (post.authorId !== req.userId) {
    throw new HttpError(403, "Você não pode editar este post");
  }

  const [updated] = await db
    .update(posts)
    .set({ content, updatedAt: new Date() })
    .where(eq(posts.id, id))
    .returning({
      id: posts.id,
      content: posts.content,
      createdAt: posts.createdAt,
      updatedAt: posts.updatedAt,
    });

  res.json(updated);
});

router.delete("/:id", requireAuth, async (req, res) => {
  const id = z.string().uuid("Id de post inválido").parse(String(req.params.id));

  const post = await getVisiblePost(id);
  if (post.authorId !== req.userId) {
    throw new HttpError(403, "Você não pode excluir este post");
  }

  await db.update(posts).set({ deletedAt: new Date() }).where(eq(posts.id, id));

  res.status(204).end();
});

router.put("/:id/reaction", requireAuth, async (req, res) => {
  const id = z.string().uuid("Id de post inválido").parse(String(req.params.id));
  const { reaction } = reactionSchema.parse(req.body);
  const userId = req.userId ?? "";

  const post = await getVisiblePost(id);

  const inserted = await db
    .insert(postReactions)
    .values({ postId: id, userId, reaction })
    .onConflictDoNothing()
    .returning({ postId: postReactions.postId });

  if (inserted.length > 0) {
    if (post.authorId !== userId) {
      await createNotification({
        recipientId: post.authorId,
        type: "reaction",
        actorId: userId,
        postId: id,
        payload: { reaction },
      });
    }
  } else {
    await db
      .update(postReactions)
      .set({ reaction, updatedAt: new Date() })
      .where(and(eq(postReactions.postId, id), eq(postReactions.userId, userId)));
  }

  res.json({ reaction });
});

router.delete("/:id/reaction", requireAuth, async (req, res) => {
  const id = z.string().uuid("Id de post inválido").parse(String(req.params.id));

  await db
    .delete(postReactions)
    .where(and(eq(postReactions.postId, id), eq(postReactions.userId, req.userId ?? "")));

  res.status(204).end();
});

export default router;
