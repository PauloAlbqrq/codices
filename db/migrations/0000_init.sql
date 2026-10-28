CREATE TYPE "border_radius_choice" AS ENUM('square', 'soft', 'rounded', 'pill');
CREATE TYPE "font_choice" AS ENUM('default', 'serif', 'monospace', 'rounded', 'elegant');
CREATE TYPE "notification_type" AS ENUM('follow', 'reaction', 'mention', 'system');
CREATE TYPE "reaction_type" AS ENUM('love', 'support', 'celebrate', 'interesting', 'pondering', 'disagree', 'sad');
CREATE TABLE "follows" (
	"follower_id" uuid,
	"following_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "follows_pkey" PRIMARY KEY("follower_id","following_id"),
	CONSTRAINT "no_self_follow" CHECK ("follower_id" <> "following_id")
);

CREATE TABLE "notification_preferences" (
	"user_id" uuid PRIMARY KEY,
	"delivery_hour" smallint DEFAULT 8 NOT NULL,
	"timezone" text DEFAULT 'UTC' NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "delivery_hour_range" CHECK ("delivery_hour" >= 0 and "delivery_hour" <= 23)
);

CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"recipient_id" uuid NOT NULL,
	"type" "notification_type" NOT NULL,
	"actor_id" uuid,
	"post_id" uuid,
	"payload" jsonb DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"delivered_at" timestamp with time zone,
	"read_at" timestamp with time zone,
	CONSTRAINT "notifications_actor_required" CHECK ("type" = 'system'::notification_type or "actor_id" is not null)
);

CREATE TABLE "post_reactions" (
	"post_id" uuid,
	"user_id" uuid,
	"reaction" "reaction_type" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "post_reactions_pkey" PRIMARY KEY("post_id","user_id")
);

CREATE TABLE "posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"author_id" uuid NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "posts_content_length" CHECK (char_length("content") >= 1 and char_length("content") <= 2000)
);

CREATE TABLE "profile_styles" (
	"user_id" uuid PRIMARY KEY,
	"background" jsonb DEFAULT '{"type":"color","value":"#FFFFFF"}' NOT NULL,
	"card_background" jsonb DEFAULT '{"type":"color","value":"#FFFFFF"}' NOT NULL,
	"text_color" jsonb DEFAULT '{"type":"color","value":"#111111"}' NOT NULL,
	"accent_color" jsonb DEFAULT '{"type":"color","value":"#4F46E5"}' NOT NULL,
	"button_color" jsonb DEFAULT '{"type":"color","value":"#4F46E5"}' NOT NULL,
	"button_text_color" jsonb DEFAULT '{"type":"color","value":"#FFFFFF"}' NOT NULL,
	"border_color" jsonb DEFAULT '{"type":"color","value":"#E5E7EB"}' NOT NULL,
	"border_radius" "border_radius_choice" DEFAULT 'soft'::"border_radius_choice" NOT NULL,
	"font_choice" "font_choice" DEFAULT 'default'::"font_choice" NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "profiles" (
	"user_id" uuid PRIMARY KEY,
	"handle" text NOT NULL UNIQUE,
	"display_name" text NOT NULL,
	"bio" text,
	"avatar_url" text,
	"banner_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_handle_format" CHECK ("handle" ~ '^[a-z0-9_]{3,30}$')
);

CREATE TABLE "retired_handles" (
	"handle" text PRIMARY KEY,
	"reason" text DEFAULT 'deleted' NOT NULL,
	"retired_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "retired_handles_format" CHECK ("handle" ~ '^[a-z0-9_]{3,30}$'),
	CONSTRAINT "retired_handles_reason_valid" CHECK ("reason" in ('deleted', 'banned', 'renamed_legacy'))
);

CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"email" text NOT NULL UNIQUE,
	"password_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_lowercase" CHECK ("email" = lower("email"))
);

CREATE INDEX "idx_follows_following" ON "follows" ("following_id");
CREATE INDEX "idx_notif_delivered" ON "notifications" ("recipient_id","delivered_at" desc) WHERE "delivered_at" is not null;
CREATE INDEX "idx_notif_pending" ON "notifications" ("recipient_id","created_at") WHERE "delivered_at" is null;
CREATE INDEX "idx_reactions_post" ON "post_reactions" ("post_id");
CREATE INDEX "idx_reactions_user" ON "post_reactions" ("user_id","created_at" desc);
CREATE INDEX "idx_posts_author_chronological" ON "posts" ("author_id","created_at" desc) WHERE "deleted_at" is null;
CREATE INDEX "idx_posts_chronological" ON "posts" ("created_at" desc,"id" desc) WHERE "deleted_at" is null;
ALTER TABLE "follows" ADD CONSTRAINT "follows_follower_id_users_id_fkey" FOREIGN KEY ("follower_id") REFERENCES "users"("id") ON DELETE CASCADE;
ALTER TABLE "follows" ADD CONSTRAINT "follows_following_id_users_id_fkey" FOREIGN KEY ("following_id") REFERENCES "users"("id") ON DELETE CASCADE;
ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_recipient_id_users_id_fkey" FOREIGN KEY ("recipient_id") REFERENCES "users"("id") ON DELETE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_actor_id_users_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_post_id_posts_id_fkey" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE;
ALTER TABLE "post_reactions" ADD CONSTRAINT "post_reactions_post_id_posts_id_fkey" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE;
ALTER TABLE "post_reactions" ADD CONSTRAINT "post_reactions_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;
ALTER TABLE "posts" ADD CONSTRAINT "posts_author_id_users_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE;
ALTER TABLE "profile_styles" ADD CONSTRAINT "profile_styles_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;
CREATE VIEW "post_reaction_summary" AS (
  select p.id as post_id,
    count(r.*) filter (where r.reaction in ('love'::reaction_type, 'support'::reaction_type, 'celebrate'::reaction_type))::int as positive,
    count(r.*) filter (where r.reaction in ('interesting'::reaction_type, 'pondering'::reaction_type))::int as neutral,
    count(r.*) filter (where r.reaction in ('disagree'::reaction_type, 'sad'::reaction_type))::int as negative,
    count(r.*)::int as total
  from posts p
  left join post_reactions r on r.post_id = p.id
  group by p.id
);

-- Funções e triggers de proteção de handles (equivalentes às do dump original)
CREATE FUNCTION "block_retired_handle_reuse"() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM "retired_handles" WHERE "handle" = NEW."handle") THEN
        RAISE EXCEPTION
            'handle "%" está aposentado e não pode ser reutilizado', NEW."handle"
            USING ERRCODE = 'unique_violation';
    END IF;
    RETURN NEW;
END;
$$;

CREATE FUNCTION "prevent_handle_change"() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF NEW."handle" IS DISTINCT FROM OLD."handle" THEN
        RAISE EXCEPTION
            'handle é imutável (tentativa de alterar "%" para "%")',
            OLD."handle", NEW."handle"
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

CREATE FUNCTION "retire_handle_on_profile_delete"() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_reason TEXT;
BEGIN
    v_reason := COALESCE(
        NULLIF(current_setting('codices.retire_reason', TRUE), ''),
        'deleted'
    );

    INSERT INTO "retired_handles" ("handle", "reason")
    VALUES (OLD."handle", v_reason)
    ON CONFLICT ("handle") DO NOTHING;

    RETURN OLD;
END;
$$;

CREATE TRIGGER "trg_profiles_block_retired"
    BEFORE INSERT ON "profiles" FOR EACH ROW
    EXECUTE FUNCTION "block_retired_handle_reuse"();

CREATE TRIGGER "trg_profiles_handle_immutable"
    BEFORE UPDATE ON "profiles" FOR EACH ROW
    EXECUTE FUNCTION "prevent_handle_change"();

CREATE TRIGGER "trg_profiles_retire_handle"
    BEFORE DELETE ON "profiles" FOR EACH ROW
    EXECUTE FUNCTION "retire_handle_on_profile_delete"();
