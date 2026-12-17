CREATE TABLE "push_devices" (
	"token" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"platform" text NOT NULL,
	"locale" text NOT NULL,
	"kinds" text[] DEFAULT '{}'::text[] NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "push_devices" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "push_devices_user_idx" ON "push_devices" USING btree ("user_id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-select" ON "push_devices" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("push_devices"."user_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'sub'));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-insert" ON "push_devices" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("push_devices"."user_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'sub'));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-update" ON "push_devices" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("push_devices"."user_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'sub')) WITH CHECK ("push_devices"."user_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'sub'));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-delete" ON "push_devices" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("push_devices"."user_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'sub'));