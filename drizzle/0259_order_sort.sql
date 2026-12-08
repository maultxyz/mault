ALTER TABLE "bin_sets" ADD COLUMN IF NOT EXISTS "is_order_sort_mode" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "bin_sets" ADD COLUMN IF NOT EXISTS "order_sort" jsonb;--> statement-breakpoint
ALTER TABLE "bin_sets" ADD COLUMN IF NOT EXISTS "order_sort_conditions" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "bin_sets" ADD COLUMN IF NOT EXISTS "order_sort_path" integer[] DEFAULT '{}'::integer[] NOT NULL;--> statement-breakpoint
ALTER TABLE "bin_sets" ADD COLUMN IF NOT EXISTS "order_sort_step_started_at" timestamp;