import assert from "node:assert/strict";
import { test } from "node:test";
import type { AdminFeatureHighlightSlideInput } from "@magic-vault/shared";
import { buildFeatureHighlightEmbed } from "../src/lib/discord/feature-highlight";
import { adminFeatureHighlightCreateInputSchema } from "../src/lib/feature-highlight-input";

const GUILD_ID = "111111111111111111";
const CHANNEL_ID = "222222222222222222";
const ROLE_ID = "333333333333333333";

function plainSlide(
  overrides: Partial<AdminFeatureHighlightSlideInput> = {},
): AdminFeatureHighlightSlideInput {
  return {
    title: "Faster scans",
    body: "Scans finish in half the time.",
    mediaType: null,
    mediaUrl: null,
    mediaPosterUrl: null,
    mediaAltText: "",
    linkUrl: null,
    linkLabel: "",
    ...overrides,
  };
}

function createInput(overrides: Record<string, unknown> = {}) {
  return {
    isPublished: true,
    publishedAt: "2026-12-07T12:00:00.000Z",
    slides: [plainSlide()],
    ...overrides,
  };
}

test("create input without a Discord post keeps the old request shape", () => {
  const parsed = adminFeatureHighlightCreateInputSchema.parse(createInput());
  assert.equal(parsed.discordPost, null);
});

test("create input accepts a Discord post with an optional role", () => {
  const parsed = adminFeatureHighlightCreateInputSchema.parse(
    createInput({
      discordPost: { guildId: GUILD_ID, channelId: CHANNEL_ID },
    }),
  );
  assert.deepEqual(parsed.discordPost, {
    guildId: GUILD_ID,
    channelId: CHANNEL_ID,
    roleId: null,
  });
  const withRole = adminFeatureHighlightCreateInputSchema.parse(
    createInput({
      discordPost: { guildId: GUILD_ID, channelId: CHANNEL_ID, roleId: ROLE_ID },
    }),
  );
  assert.equal(withRole.discordPost?.roleId, ROLE_ID);
});

test("create input refuses a Discord post for an unpublished highlight", () => {
  const parsed = adminFeatureHighlightCreateInputSchema.safeParse(
    createInput({
      isPublished: false,
      discordPost: { guildId: GUILD_ID, channelId: CHANNEL_ID },
    }),
  );
  assert.equal(parsed.success, false);
});

test("create input refuses a Discord post without a channel", () => {
  const parsed = adminFeatureHighlightCreateInputSchema.safeParse(
    createInput({ discordPost: { guildId: GUILD_ID, channelId: "" } }),
  );
  assert.equal(parsed.success, false);
});

test("the embed uses the first slide as its title and lists every slide", () => {
  const embed = buildFeatureHighlightEmbed(
    [
      plainSlide({
        linkUrl: "https://mault.xyz/features",
        linkLabel: "Read [more]",
      }),
      plainSlide({ title: "Bulk edits", body: "Edit many cards at once." }),
    ],
    null,
  );
  assert.equal(embed.title, "Faster scans");
  assert.equal(
    embed.description,
    "Scans finish in half the time.\n[Read \\[more\\]](https://mault.xyz/features)\n\n**Bulk edits**\nEdit many cards at once.",
  );
  assert.ok(embed.url?.endsWith("/app/whats-new"));
  assert.equal(embed.image, undefined);
});

test("the embed shows an attached image through its attachment name", () => {
  const embed = buildFeatureHighlightEmbed([plainSlide()], {
    embedUrl: "attachment://highlight.png",
    attachmentDataUrl: "data:image/png;base64,AAAA",
    attachmentName: "highlight.png",
  });
  assert.deepEqual(embed.image, { url: "attachment://highlight.png" });
});
