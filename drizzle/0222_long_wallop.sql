ALTER TABLE "collection_cards" ADD COLUMN "tcgplayer_listed_at" timestamp;--> statement-breakpoint
CREATE POLICY "api-service-policy-select" ON "card_reservations" AS PERMISSIVE FOR SELECT TO "api_service" USING ("card_reservations"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id'));--> statement-breakpoint
CREATE POLICY "api-service-policy-select" ON "fulfilment_orders" AS PERMISSIVE FOR SELECT TO "api_service" USING ("fulfilment_orders"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id'));--> statement-breakpoint
CREATE POLICY "api-service-policy-select" ON "intake_lots" AS PERMISSIVE FOR SELECT TO "api_service" USING ("intake_lots"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id'));--> statement-breakpoint
GRANT SELECT ON "intake_lots", "card_reservations", "fulfilment_orders" TO api_service;--> statement-breakpoint
GRANT UPDATE ("tcgplayer_listed_at") ON "collection_cards" TO api_service;
