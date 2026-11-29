CREATE TABLE "platform_feature_flags" (
	"key" text PRIMARY KEY NOT NULL,
	"rollout" text NOT NULL,
	"organization_ids" text[] NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
