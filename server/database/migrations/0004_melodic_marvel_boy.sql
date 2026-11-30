ALTER TABLE "media" ADD COLUMN "storage" text DEFAULT 'local' NOT NULL;--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "object_keys" jsonb DEFAULT '[]'::jsonb NOT NULL;