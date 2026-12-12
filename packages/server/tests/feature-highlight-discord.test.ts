import assert from "node:assert/strict";
import { test } from "node:test";
import type { AdminFeatureHighlightSlideInput } from "@magic-vault/shared";
import {
  buildFeatureHighlightEmbeds,
  withinAttachmentSizeLimit,
} from "../src/lib/discord/feature-highlight";
import { DISCORD_MESSAGE_ATTACHMENTS_MAX_BYTES } from "../src/lib/constants/discord";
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

test("every slide gets its own embed, linked from the first", () => {
  const embeds = buildFeatureHighlightEmbeds(
    [
      plainSlide({
        linkUrl: "https://mault.xyz/features",
        linkLabel: "Read [more]",
      }),
      plainSlide({ title: "Bulk edits", body: "Edit many cards at once." }),
    ],
    [null, null],
  );
  assert.equal(embeds.length, 2);
  assert.equal(embeds[0].title, "Faster scans");
  assert.equal(
    embeds[0].description,
    "Scans finish in half the time.\n[Read \\[more\\]](https://mault.xyz/features)",
  );
  assert.ok(embeds[0].url?.endsWith("/app/whats-new"));
  assert.equal(embeds[0].footer, undefined);
  assert.equal(embeds[1].title, "Bulk edits");
  assert.equal(embeds[1].description, "Edit many cards at once.");
  assert.equal(embeds[1].url, undefined);
  assert.equal(embeds[1].footer?.text, "What's new in Mault");
  assert.equal(embeds[1].image, undefined);
});

test("each slide's image shows in that slide's embed", () => {
  const embeds = buildFeatureHighlightEmbeds(
    [plainSlide(), plainSlide({ title: "Bulk edits" }), plainSlide()],
    [
      {
        embedUrl: "attachment://highlight-1.png",
        attachment: {
          dataUrl: "data:image/png;base64,AAAA",
          name: "highlight-1.png",
        },
        attachmentBytes: 3,
      },
      null,
      { embedUrl: "https://example.com/third.png" },
    ],
  );
  assert.deepEqual(embeds[0].image, { url: "attachment://highlight-1.png" });
  assert.equal(embeds[1].image, undefined);
  assert.deepEqual(embeds[2].image, { url: "https://example.com/third.png" });
});

test("the embeds stay within Discord's total text limit", () => {
  const longSlide = plainSlide({
    title: "t".repeat(80),
    body: "b".repeat(400),
    linkUrl: `https://mault.xyz/${"x".repeat(2000)}`,
    linkLabel: "l".repeat(40),
  });
  const embeds = buildFeatureHighlightEmbeds(
    Array.from({ length: 8 }, () => longSlide),
    Array.from({ length: 8 }, () => null),
  );
  const totalLength = embeds.reduce(
    (total, embed) =>
      total +
      embed.title.length +
      (embed.description?.length ?? 0) +
      (embed.footer?.text.length ?? 0),
    0,
  );
  assert.ok(totalLength <= 6000);
});

function attachedMediaOf(name: string, attachmentBytes: number) {
  return {
    embedUrl: `attachment://${name}`,
    attachment: { dataUrl: "data:video/mp4;base64,AA==", name },
    attachmentBytes,
  };
}

test("a video that fits is attached instead of its poster", () => {
  const [slide] = withinAttachmentSizeLimit([
    {
      video: attachedMediaOf("highlight-1.mp4", 1024),
      image: attachedMediaOf("highlight-1.png", 1024),
    },
  ]);
  assert.equal(slide.video?.attachment?.name, "highlight-1.mp4");
  assert.equal(slide.image, null);
});

test("a video past Discord's upload limit falls back to its poster", () => {
  const [slide] = withinAttachmentSizeLimit([
    {
      video: attachedMediaOf("highlight-1.mp4", DISCORD_MESSAGE_ATTACHMENTS_MAX_BYTES + 1),
      image: attachedMediaOf("highlight-1.png", 1024),
    },
  ]);
  assert.equal(slide.video, null);
  assert.equal(slide.image?.attachment?.name, "highlight-1.png");
});
