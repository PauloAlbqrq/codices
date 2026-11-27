import { Router } from "express";
import { z } from "zod";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { follows, profiles, profileStyles } from "@/db/schema";
import { optionalAuth, requireAuth } from "@/lib/auth";
import {
  DEFAULT_FEED_LIMIT,
  getFeed,
  MAX_FEED_LIMIT,
} from "@/lib/feed";
import { HttpError } from "@/lib/http";
import { createNotification } from "@/lib/notifications";

const router = Router();

const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

async function getProfileByHandle(handle: string) {
  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.handle, handle))
    .limit(1);
  if (!profile) throw new HttpError(404, "Perfil não encontrado");
  return profile;
}

router.get("/:handle", optionalAuth, async (req, res) => {
  const handle = String(req.params.handle);

  const [row] = await db
    .select({
      profile: {
        userId: profiles.userId,
        handle: profiles.handle,
        displayName: profiles.displayName,
        bio: profiles.bio,
        avatarUrl: profiles.avatarUrl,
        bannerUrl: profiles.bannerUrl,
        createdAt: profiles.createdAt,
      },
      styles: {
        background: profileStyles.background,
        cardBackground: profileStyles.cardBackground,
        textColor: profileStyles.textColor,
        postTextColor: profileStyles.postTextColor,
        headerColor: profileStyles.headerColor,
        accentColor: profileStyles.accentColor,
        buttonColor: profileStyles.buttonColor,
        buttonTextColor: profileStyles.buttonTextColor,
        borderColor: profileStyles.borderColor,
        borderRadius: profileStyles.borderRadius,
        fontChoice: profileStyles.fontChoice,
        iconStyle: profileStyles.iconStyle,
      },
    })
    .from(profiles)
    .innerJoin(profileStyles, eq(profileStyles.userId, profiles.userId))
    .where(eq(profiles.handle, handle))
    .limit(1);

  if (!row) throw new HttpError(404, "Perfil não encontrado");

  const [followersCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(follows)
    .where(eq(follows.followingId, row.profile.userId));
  const [followingCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(follows)
    .where(eq(follows.followerId, row.profile.userId));

  let isFollowing = false;
  if (req.userId) {
    const [follow] = await db
      .select({ followerId: follows.followerId })
      .from(follows)
      .where(
        and(
          eq(follows.followerId, req.userId),
          eq(follows.followingId, row.profile.userId),
        ),
      )
      .limit(1);
    isFollowing = Boolean(follow);
  }

  res.json({
    ...row.profile,
    styles: row.styles,
    followersCount: followersCount?.count ?? 0,
    followingCount: followingCount?.count ?? 0,
    isFollowing,
  });
});

router.get("/:handle/posts", optionalAuth, async (req, res) => {
  const handle = String(req.params.handle);
  const query = z
    .object({
      limit: z.coerce.number().int().min(1).max(MAX_FEED_LIMIT).default(DEFAULT_FEED_LIMIT),
      cursor: z.string().optional(),
    })
    .parse(req.query);

  const feed = await getFeed({
    viewerId: req.userId,
    handle,
    cursor: query.cursor,
    limit: query.limit,
  });

  res.json(feed);
});

router.get("/:handle/followers", async (req, res) => {
  const profile = await getProfileByHandle(String(req.params.handle));
  const { limit, offset } = paginationSchema.parse(req.query);

  const rows = await db
    .select({
      handle: profiles.handle,
      displayName: profiles.displayName,
      avatarUrl: profiles.avatarUrl,
    })
    .from(follows)
    .innerJoin(profiles, eq(profiles.userId, follows.followerId))
    .where(eq(follows.followingId, profile.userId))
    .orderBy(desc(follows.createdAt))
    .limit(limit)
    .offset(offset);

  res.json({
    profiles: rows,
    nextOffset: rows.length === limit ? offset + limit : null,
  });
});

router.get("/:handle/following", async (req, res) => {
  const profile = await getProfileByHandle(String(req.params.handle));
  const { limit, offset } = paginationSchema.parse(req.query);

  const rows = await db
    .select({
      handle: profiles.handle,
      displayName: profiles.displayName,
      avatarUrl: profiles.avatarUrl,
    })
    .from(follows)
    .innerJoin(profiles, eq(profiles.userId, follows.followingId))
    .where(eq(follows.followerId, profile.userId))
    .orderBy(desc(follows.createdAt))
    .limit(limit)
    .offset(offset);

  res.json({
    profiles: rows,
    nextOffset: rows.length === limit ? offset + limit : null,
  });
});

router.post("/:handle/follow", requireAuth, async (req, res) => {
  const target = await getProfileByHandle(String(req.params.handle));
  const viewerId = req.userId ?? "";

  if (target.userId === viewerId) {
    throw new HttpError(400, "Você não pode seguir a si mesmo");
  }

  const inserted = await db
    .insert(follows)
    .values({ followerId: viewerId, followingId: target.userId })
    .onConflictDoNothing()
    .returning({ followingId: follows.followingId });

  if (inserted.length > 0) {
    await createNotification({
      recipientId: target.userId,
      type: "follow",
      actorId: viewerId,
    });
  }

  res.status(201).json({ following: true });
});

router.delete("/:handle/follow", requireAuth, async (req, res) => {
  const target = await getProfileByHandle(String(req.params.handle));

  await db
    .delete(follows)
    .where(
      and(
        eq(follows.followerId, req.userId ?? ""),
        eq(follows.followingId, target.userId),
      ),
    );

  res.json({ following: false });
});

export default router;
