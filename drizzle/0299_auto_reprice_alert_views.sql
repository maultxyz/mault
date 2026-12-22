CREATE TABLE "auto_reprice_alert_views" (
	"user_id" text NOT NULL,
	"org_id" text NOT NULL,
	"seen_repriced_at" timestamp NOT NULL,
	CONSTRAINT "auto_reprice_alert_views_user_org_pk" PRIMARY KEY("user_id","org_id")
);
--> statement-breakpoint
ALTER TABLE "auto_reprice_alert_views" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-select" ON "auto_reprice_alert_views" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("auto_reprice_alert_views"."user_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'sub'));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-insert" ON "auto_reprice_alert_views" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("auto_reprice_alert_views"."user_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'sub'));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-update" ON "auto_reprice_alert_views" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("auto_reprice_alert_views"."user_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'sub')) WITH CHECK ("auto_reprice_alert_views"."user_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'sub'));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-delete" ON "auto_reprice_alert_views" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("auto_reprice_alert_views"."user_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'sub'));