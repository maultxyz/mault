ALTER TABLE "games" ADD COLUMN "card_back_embedding" vector(128);--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "card_back_rotated_embedding" vector(128);--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "card_back_embedding_version" smallint;--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "card_back_image" text;