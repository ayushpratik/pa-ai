ALTER TABLE "entities" ADD COLUMN "contact_details" jsonb;--> statement-breakpoint
ALTER TABLE "entities" ADD COLUMN "contact_fetched_at" timestamp with time zone;