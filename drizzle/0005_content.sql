CREATE TYPE "public"."discount_type" AS ENUM('percent', 'fixed');--> statement-breakpoint
CREATE TYPE "public"."hero_layout" AS ENUM('campaign', 'product');--> statement-breakpoint
CREATE TABLE "discount_code" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"type" "discount_type" NOT NULL,
	"value" integer NOT NULL,
	"min_subtotal" integer,
	"max_uses" integer,
	"used_count" integer DEFAULT 0 NOT NULL,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "discount_code_code_unique" UNIQUE("code"),
	CONSTRAINT "discount_value_positive" CHECK ("discount_code"."value" > 0),
	CONSTRAINT "discount_percent_range" CHECK ("discount_code"."type" <> 'percent' or "discount_code"."value" <= 90),
	CONSTRAINT "discount_used_nonnegative" CHECK ("discount_code"."used_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "hero_slide" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"layout" "hero_layout" NOT NULL,
	"tone" text DEFAULT 'dark' NOT NULL,
	"image" text NOT NULL,
	"alt" text DEFAULT '' NOT NULL,
	"focus" text,
	"eyebrow" text DEFAULT '' NOT NULL,
	"title" text NOT NULL,
	"title_outline" text,
	"backdrop_word" text,
	"name" text,
	"tagline" text,
	"cta_label" text DEFAULT 'Shop now' NOT NULL,
	"cta_href" text DEFAULT '/shop' NOT NULL,
	"badge" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "store_settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN "discount_code" text;