CREATE TABLE "card_catalog_imports" (
	"id" serial PRIMARY KEY NOT NULL,
	"game_key" text NOT NULL,
	"lang" text NOT NULL,
	"file_sha256" text NOT NULL,
	"card_count" integer NOT NULL,
	"imported_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "card_catalog_imports_game_lang_idx" UNIQUE("game_key","lang")
);
--> statement-breakpoint
ALTER TABLE "card_catalog_imports" ENABLE ROW LEVEL SECURITY;