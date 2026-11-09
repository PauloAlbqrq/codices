ALTER TYPE "notification_type" ADD VALUE IF NOT EXISTS 'comment' AFTER 'reaction';

CREATE TYPE "icon_style" AS ENUM('haiku', 'pixelitos', 'tabler');
ALTER TABLE "profile_styles" ADD COLUMN "icon_style" "icon_style" DEFAULT 'haiku' NOT NULL;

CREATE TABLE "comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"post_id" uuid NOT NULL,
	"author_id" uuid NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "comments_content_length" CHECK (char_length("content") >= 1 and char_length("content") <= 500)
);

CREATE INDEX "idx_comments_post_chronological" ON "comments" ("post_id","created_at" asc,"id" asc) WHERE "deleted_at" is null;
CREATE INDEX "idx_comments_author_chronological" ON "comments" ("author_id","created_at" desc) WHERE "deleted_at" is null;
ALTER TABLE "comments" ADD CONSTRAINT "comments_post_id_posts_id_fkey" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE;
ALTER TABLE "comments" ADD CONSTRAINT "comments_author_id_users_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE;
