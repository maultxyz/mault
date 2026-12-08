CREATE TABLE "organization_membership_grants" (
	"user_id" text NOT NULL,
	"org_id" text NOT NULL,
	"granted_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "organization_membership_grants_user_org_pk" PRIMARY KEY("user_id","org_id")
);
--> statement-breakpoint
ALTER TABLE "organization_membership_grants" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "organization_membership_grants_org_idx" ON "organization_membership_grants" USING btree ("org_id");