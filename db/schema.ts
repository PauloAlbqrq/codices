import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  pgView,
  primaryKey,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { Background, Paint } from "@/types/Paint";
import { iconStyles } from "@/types/IconType";

export const reactionTypes = [
  "love",
  "support",
  "celebrate",
  "interesting",
  "pondering",
  "disagree",
  "sad",
] as const;
export type ReactionType = (typeof reactionTypes)[number];
export const reactionTypeEnum = pgEnum("reaction_type", reactionTypes);

export const notificationTypes = ["follow", "reaction", "comment", "mention", "system"] as const;
export type NotificationType = (typeof notificationTypes)[number];
export const notificationTypeEnum = pgEnum("notification_type", notificationTypes);

export const borderRadiusChoices = ["square", "soft", "rounded", "pill"] as const;
export type BorderRadiusChoice = (typeof borderRadiusChoices)[number];
export const borderRadiusChoiceEnum = pgEnum("border_radius_choice", borderRadiusChoices);

export const fontChoices = ["default", "serif", "monospace", "rounded", "elegant"] as const;
export type FontChoice = (typeof fontChoices)[number];
export const fontChoiceEnum = pgEnum("font_choice", fontChoices);

export type IconStyle = (typeof iconStyles)[number];
export const iconStyleEnum = pgEnum("icon_style", iconStyles);

const createdAt = timestamp("created_at", { withTimezone: true }).defaultNow().notNull();
const updatedAt = timestamp("updated_at", { withTimezone: true }).defaultNow().notNull();

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    createdAt,
    updatedAt,
  },
  (t) => [check("users_email_lowercase", sql`${t.email} = lower(${t.email})`)],
);

export const profiles = pgTable(
  "profiles",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    handle: text("handle").notNull().unique(),
    displayName: text("display_name").notNull(),
    bio: text("bio"),
    avatarUrl: text("avatar_url"),
    bannerUrl: text("banner_url"),
    createdAt,
    updatedAt,
  },
  (t) => [check("profiles_handle_format", sql`${t.handle} ~ '^[a-z0-9_]{3,30}$'`)],
);

// Toda cor pode ser uma cor sólida ou um degradê; os fundos (página e card) ainda aceitam imagem.
export const profileStyles = pgTable(
  "profile_styles",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    background: jsonb("background")
      .$type<Background>()
      .notNull()
      .default({ type: "color", value: "#FFFFFF" }),
    cardBackground: jsonb("card_background")
      .$type<Background>()
      .notNull()
      .default({ type: "color", value: "#FFFFFF" }),
    textColor: jsonb("text_color")
      .$type<Paint>()
      .notNull()
      .default({ type: "color", value: "#111111" }),
    postTextColor: jsonb("post_text_color")
      .$type<Paint>()
      .notNull()
      .default({ type: "color", value: "#111111" }),
    headerColor: jsonb("header_color")
      .$type<Paint>()
      .notNull()
      .default({ type: "color", value: "#06B6D4" }),
    accentColor: jsonb("accent_color")
      .$type<Paint>()
      .notNull()
      .default({ type: "color", value: "#4F46E5" }),
    buttonColor: jsonb("button_color")
      .$type<Paint>()
      .notNull()
      .default({ type: "color", value: "#4F46E5" }),
    buttonTextColor: jsonb("button_text_color")
      .$type<Paint>()
      .notNull()
      .default({ type: "color", value: "#FFFFFF" }),
    borderColor: jsonb("border_color")
      .$type<Paint>()
      .notNull()
      .default({ type: "color", value: "#E5E7EB" }),
    borderRadius: borderRadiusChoiceEnum("border_radius").default("soft").notNull(),
    fontChoice: fontChoiceEnum("font_choice").default("default").notNull(),
    iconStyle: iconStyleEnum("icon_style").default("haiku").notNull(),
    updatedAt,
  },
);

// Imagens enviadas pelos usuários (avatar, banner, background). O arquivo fica
// em disco (UPLOAD_DIR); a tabela guarda metadados e o dono.
export const images = pgTable(
  "images",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    filename: text("filename").notNull().unique(),
    originalName: text("original_name"),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    createdAt,
  },
  (t) => [
    index("idx_images_user_chronological").on(t.userId, sql`${t.createdAt} desc`),
  ],
);

export const retiredHandles = pgTable(
  "retired_handles",
  {
    handle: text("handle").primaryKey(),
    reason: text("reason").default("deleted").notNull(),
    retiredAt: timestamp("retired_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    check("retired_handles_format", sql`${t.handle} ~ '^[a-z0-9_]{3,30}$'`),
    check(
      "retired_handles_reason_valid",
      sql`${t.reason} in ('deleted', 'banned', 'renamed_legacy')`,
    ),
  ],
);

// Tokens de atualização (opacos, rotacionados a cada uso). Só o hash fica no banco.
export const refreshTokens = pgTable(
  "refresh_tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    // Agrupa tokens de uma mesma sessão: detecta reuso e revoga a família inteira.
    familyId: uuid("family_id").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt,
  },
  (t) => [index("idx_refresh_tokens_user").on(t.userId)],
);

export const follows = pgTable(
  "follows",
  {
    followerId: uuid("follower_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    followingId: uuid("following_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt,
  },
  (t) => [
    primaryKey({ columns: [t.followerId, t.followingId] }),
    check("no_self_follow", sql`${t.followerId} <> ${t.followingId}`),
    index("idx_follows_following").on(t.followingId),
  ],
);

export const posts = pgTable(
  "posts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    createdAt,
    updatedAt,
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    check(
      "posts_content_length",
      sql`char_length(${t.content}) >= 1 and char_length(${t.content}) <= 2000`,
    ),
    index("idx_posts_author_chronological")
      .on(t.authorId, sql`${t.createdAt} desc`)
      .where(sql`${t.deletedAt} is null`),
    index("idx_posts_chronological")
      .on(sql`${t.createdAt} desc`, sql`${t.id} desc`)
      .where(sql`${t.deletedAt} is null`),
  ],
);

export const postReactions = pgTable(
  "post_reactions",
  {
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reaction: reactionTypeEnum("reaction").notNull(),
    createdAt,
    updatedAt,
  },
  (t) => [
    primaryKey({ columns: [t.postId, t.userId] }),
    index("idx_reactions_post").on(t.postId),
    index("idx_reactions_user").on(t.userId, sql`${t.createdAt} desc`),
  ],
);

// Comentários em posts: texto puro, um nível só, sem reações.
export const comments = pgTable(
  "comments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    createdAt,
    updatedAt,
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    check(
      "comments_content_length",
      sql`char_length(${t.content}) >= 1 and char_length(${t.content}) <= 500`,
    ),
    index("idx_comments_post_chronological")
      .on(t.postId, sql`${t.createdAt} asc`, sql`${t.id} asc`)
      .where(sql`${t.deletedAt} is null`),
    index("idx_comments_author_chronological")
      .on(t.authorId, sql`${t.createdAt} desc`)
      .where(sql`${t.deletedAt} is null`),
  ],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    recipientId: uuid("recipient_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: notificationTypeEnum("type").notNull(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    postId: uuid("post_id").references(() => posts.id, { onDelete: "cascade" }),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
    createdAt,
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    readAt: timestamp("read_at", { withTimezone: true }),
  },
  (t) => [
    check(
      "notifications_actor_required",
      sql`${t.type} = 'system'::notification_type or ${t.actorId} is not null`,
    ),
    index("idx_notif_delivered")
      .on(t.recipientId, sql`${t.deliveredAt} desc`)
      .where(sql`${t.deliveredAt} is not null`),
    index("idx_notif_pending")
      .on(t.recipientId, t.createdAt)
      .where(sql`${t.deliveredAt} is null`),
  ],
);

export const notificationPreferences = pgTable(
  "notification_preferences",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    deliveryHour: smallint("delivery_hour").default(8).notNull(),
    timezone: text("timezone").default("UTC").notNull(),
    enabled: boolean("enabled").default(true).notNull(),
    updatedAt,
  },
  (t) => [
    check(
      "delivery_hour_range",
      sql`${t.deliveryHour} >= 0 and ${t.deliveryHour} <= 23`,
    ),
  ],
);

// Agregação por categoria (positivas/neutras/negativas). Contagens brutas por reação
// não devem ser exibidas diretamente na UI.
export const postReactionSummary = pgView("post_reaction_summary", {
  postId: uuid("post_id").notNull(),
  positive: integer("positive").notNull(),
  neutral: integer("neutral").notNull(),
  negative: integer("negative").notNull(),
  total: integer("total").notNull(),
}).as(sql`
  select p.id as post_id,
    count(r.*) filter (where r.reaction in ('love'::reaction_type, 'support'::reaction_type, 'celebrate'::reaction_type))::int as positive,
    count(r.*) filter (where r.reaction in ('interesting'::reaction_type, 'pondering'::reaction_type))::int as neutral,
    count(r.*) filter (where r.reaction in ('disagree'::reaction_type, 'sad'::reaction_type))::int as negative,
    count(r.*)::int as total
  from posts p
  left join post_reactions r on r.post_id = p.id
  group by p.id
`);
