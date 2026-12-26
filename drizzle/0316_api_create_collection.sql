CREATE POLICY "api-service-policy-insert" ON "collections" AS PERMISSIVE FOR INSERT TO "api_service" WITH CHECK ("collections"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id'));--> statement-breakpoint
GRANT INSERT ON "collections" TO api_service;--> statement-breakpoint
GRANT USAGE, SELECT ON SEQUENCE "collections_id_seq" TO api_service;
