CREATE TABLE "pi_host_setup_codes" (
	"id" serial PRIMARY KEY NOT NULL,
	"org_id" text NOT NULL,
	"code_hash" text NOT NULL,
	"host_name" text NOT NULL,
	"created_by" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"used_at" timestamp,
	"install_id_hash" text,
	"pi_host_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "pi_host_setup_codes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE UNIQUE INDEX "pi_host_setup_codes_code_hash_idx" ON "pi_host_setup_codes" USING btree ("code_hash");--> statement-breakpoint
CREATE INDEX "pi_host_setup_codes_org_idx" ON "pi_host_setup_codes" USING btree ("org_id");