CREATE TYPE "public"."promotion_scope" AS ENUM('all', 'category', 'collection');--> statement-breakpoint
CREATE TABLE "promotion" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"theme" text NOT NULL,
	"headline" text NOT NULL,
	"subheadline" text DEFAULT '' NOT NULL,
	"discount_percent" integer,
	"scope" "promotion_scope" DEFAULT 'all' NOT NULL,
	"target_id" uuid,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"show_in_hero" boolean DEFAULT true NOT NULL,
	"show_bar" boolean DEFAULT true NOT NULL,
	"bar_message" text,
	"cta_label" text DEFAULT 'Shop now' NOT NULL,
	"cta_href" text DEFAULT '/shop' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "promotion_dates" CHECK ("promotion"."ends_at" > "promotion"."starts_at"),
	CONSTRAINT "promotion_percent" CHECK ("promotion"."discount_percent" is null or ("promotion"."discount_percent" between 1 and 90))
);
--> statement-breakpoint
CREATE INDEX "promotion_window_idx" ON "promotion" USING btree ("is_active","starts_at","ends_at");