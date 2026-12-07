import type {
  AdminFeatureHighlightDiscordPost,
  AdminFeatureHighlightSlideInput,
  FeatureHighlightDiscordPostStatus,
} from "@magic-vault/shared";
import {
  DISCORD_EMBED_DESCRIPTION_MAX_LENGTH,
  FEATURE_HIGHLIGHT_ATTACHMENT_BASE_NAME,
  FEATURE_HIGHLIGHT_EMBED_COLOR,
  FEATURE_HIGHLIGHT_EMBED_FOOTER,
  FEATURE_HIGHLIGHT_WEB_PATH,
} from "../constants/discord";
import { FEATURE_HIGHLIGHT_MEDIA_EXTENSIONS } from "../constants/feature-highlights";
import { OBJECT_STORAGE_ENABLED } from "../constants/object-storage";
import { getWebUrl } from "../constants/urls";
import {
  isHttpUrl,
  storedFeatureHighlightMediaKeyOf,
} from "../feature-highlight-media";
import type {
  DiscordChannelCheckFailure,
  DiscordEmbed,
  FeatureHighlightDiscordImage,
} from "../interfaces/discord";
import { getObject, parseDataUrl, toDataUrl } from "../object-storage";
import { discordChannelProblem, fetchDiscordGuild } from "./guild";
import { sendDiscordChannelMessage } from "./notify";

export async function featureHighlightDiscordPostProblem(
  post: AdminFeatureHighlightDiscordPost,
): Promise<DiscordChannelCheckFailure | null> {
  const { reachable, guild } = await fetchDiscordGuild(post.guildId);
  if (!reachable) {
    return { status: 502, message: "The Discord bot isn't reachable." };
  }
  if (!guild) {
    return { status: 400, message: "The bot isn't in that server." };
  }
  const channelProblem = discordChannelProblem(guild, post.channelId);
  if (channelProblem) return channelProblem;
  const canPingRole =
    !post.roleId ||
    guild.roles.some((role) => role.id === post.roleId && role.canPing);
  if (!canPingRole) {
    return { status: 400, message: "The bot can't ping that role." };
  }
  return null;
}

function escapeMarkdownLinkLabel(label: string): string {
  return label.replace(/[[\]]/g, "\\$&");
}

function slideTextWithLink(
  text: string,
  slide: AdminFeatureHighlightSlideInput,
): string {
  return slide.linkUrl
    ? `${text}\n[${escapeMarkdownLinkLabel(slide.linkLabel)}](${slide.linkUrl})`
    : text;
}

export function buildFeatureHighlightEmbed(
  slides: AdminFeatureHighlightSlideInput[],
  image: FeatureHighlightDiscordImage | null,
): DiscordEmbed {
  const [firstSlide, ...otherSlides] = slides;
  const sections = [
    slideTextWithLink(firstSlide.body, firstSlide),
    ...otherSlides.map((slide) =>
      slideTextWithLink(`**${slide.title}**\n${slide.body}`, slide),
    ),
  ];
  return {
    title: firstSlide.title,
    description: sections
      .join("\n\n")
      .slice(0, DISCORD_EMBED_DESCRIPTION_MAX_LENGTH),
    color: FEATURE_HIGHLIGHT_EMBED_COLOR,
    timestamp: new Date().toISOString(),
    url: `${getWebUrl()}${FEATURE_HIGHLIGHT_WEB_PATH}`,
    footer: { text: FEATURE_HIGHLIGHT_EMBED_FOOTER },
    ...(image ? { image: { url: image.embedUrl } } : {}),
  };
}

function attachedImage(
  attachmentDataUrl: string,
  extension: string,
): FeatureHighlightDiscordImage {
  const attachmentName = `${FEATURE_HIGHLIGHT_ATTACHMENT_BASE_NAME}.${extension}`;
  return {
    embedUrl: `attachment://${attachmentName}`,
    attachmentDataUrl,
    attachmentName,
  };
}

function contentTypeOfExtension(extension: string): string | null {
  return (
    Object.entries(FEATURE_HIGHLIGHT_MEDIA_EXTENSIONS).find(
      ([, candidate]) => candidate === extension,
    )?.[0] ?? null
  );
}

async function featureHighlightDiscordImage(
  slides: AdminFeatureHighlightSlideInput[],
): Promise<FeatureHighlightDiscordImage | null> {
  const mediaUrl = slides.find(
    (slide) => slide.mediaType === "image" && slide.mediaUrl,
  )?.mediaUrl;
  if (!mediaUrl) return null;

  const storedKey = storedFeatureHighlightMediaKeyOf(mediaUrl);
  if (storedKey) {
    if (!OBJECT_STORAGE_ENABLED) return null;
    const extension = storedKey.slice(storedKey.lastIndexOf(".") + 1);
    const contentType = contentTypeOfExtension(extension);
    if (!contentType) return null;
    return attachedImage(
      toDataUrl(await getObject(storedKey), contentType),
      extension,
    );
  }

  const dataUrl = parseDataUrl(mediaUrl);
  if (dataUrl) {
    const extension = FEATURE_HIGHLIGHT_MEDIA_EXTENSIONS[dataUrl.contentType];
    return extension ? attachedImage(mediaUrl, extension) : null;
  }

  return isHttpUrl(mediaUrl) ? { embedUrl: mediaUrl } : null;
}

export async function postFeatureHighlightToDiscord(
  slides: AdminFeatureHighlightSlideInput[],
  post: AdminFeatureHighlightDiscordPost,
): Promise<FeatureHighlightDiscordPostStatus> {
  const image = await featureHighlightDiscordImage(slides).catch((error) => {
    console.error("[discord] Failed to load the highlight image:", error);
    return null;
  });
  const sent = await sendDiscordChannelMessage({
    guildId: post.guildId,
    channelId: post.channelId,
    pingRoleIds: post.roleId ? [post.roleId] : [],
    embed: buildFeatureHighlightEmbed(slides, image),
    attachmentDataUrl: image?.attachmentDataUrl,
    attachmentName: image?.attachmentName,
  });
  return sent ? "sent" : "failed";
}
