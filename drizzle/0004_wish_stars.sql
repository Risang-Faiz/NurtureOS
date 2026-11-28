CREATE TABLE "wish_stars" (
	"id" serial PRIMARY KEY NOT NULL,
	"x" real NOT NULL,
	"y" real NOT NULL,
	"key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wish_stars_key_unique" UNIQUE("key")
);
--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "stars_enabled" boolean DEFAULT true NOT NULL;--> statement-breakpoint
-- Same lock-down as 0001: no client other than the server may touch it.
ALTER TABLE "wish_stars" ENABLE ROW LEVEL SECURITY;