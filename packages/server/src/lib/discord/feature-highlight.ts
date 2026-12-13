import type {
  AdminFeatureHighlightDiscordPost,
  AdminFeatureHighlightSlideInput,
  FeatureHighlightDiscordPostStatus,
} from "@magic-vault/shared";
import {
  DISCORD_EMBED_DESCRIPTION_MAX_LENGTH,
  DISCORD_MESSAGE_ATTACHMENTS_MAX_BYTES,
  DISCORD_MESSAGE_EMBEDS_MAX_TEXT_LENGTH,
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
  FeatureHighlightDiscordSlideMedia,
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

export function buildFeatureHighlightEmbeds(
  slides: AdminFeatureHighlightSlideInput[],
  imagesBySlide: (FeatureHighlightDiscordImage | null)[],
): DiscordEmbed[] {
  const fixedTextLength =
    FEATURE_HIGHLIGHT_EMBED_FOOTER.length +
    slides.reduce((total, slide) => total + slide.title.length, 0);
  const descriptionMaxLength = Math.min(
    DISCORD_EMBED_DESCRIPTION_MAX_LENGTH,
    Math.floor(
      (DISCORD_MESSAGE_EMBEDS_MAX_TEXT_LENGTH - fixedTextLength) / slides.length,
    ),
  );
  const lastSlideIndex = slides.length - 1;
  return slides.map((slide, slideIndex) => {
    const image = imagesBySlide[slideIndex];
    return {
      title: slide.title,
      description: slideTextWithLink(slide.body, slide).slice(
        0,
        descriptionMaxLength,
      ),
      color: FEATURE_HIGHLIGHT_EMBED_COLOR,
      ...(slideIndex === 0
        ? { url: `${getWebUrl()}${FEATURE_HIGHLIGHT_WEB_PATH}` }
        : {}),
      ...(image ? { image: { url: image.embedUrl } } : {}),
      ...(slideIndex === lastSlideIndex
        ? {
            timestamp: new Date().toISOString(),
            footer: { text: FEATURE_HIGHLIGHT_EMBED_FOOTER },
          }
        : {}),
    };
  });
}

function attachedMedia(
  dataUrl: string,
  extension: string,
  slideIndex: number,
  attachmentBytes: number,
): FeatureHighlightDiscordImage {
  const name = `${FEATURE_HIGHLIGHT_ATTACHMENT_BASE_NAME}-${slideIndex + 1}.${extension}`;
  return {
    embedUrl: `attachment://${name}`,
    attachment: { dataUrl, name },
    attachmentBytes,
  };
}

function contentTypeOfExtension(extension: string): string | null {
  return (
    Object.entries(FEATURE_HIGHLIGHT_MEDIA_EXTENSIONS).find(
      ([, candidate]) => candidate === extension,
    )?.[0] ?? null
  );
}

async function featureHighlightDiscordMedia(
  mediaUrl: string | null,
  slideIndex: number,
): Promise<FeatureHighlightDiscordImage | null> {
  if (!mediaUrl) return null;

  const storedKey = storedFeatureHighlightMediaKeyOf(mediaUrl);
  if (storedKey) {
    if (!OBJECT_STORAGE_ENABLED) return null;
    const extension = storedKey.slice(storedKey.lastIndexOf(".") + 1);
    const contentType = contentTypeOfExtension(extension);
    if (!contentType) return null;
    const body = await getObject(storedKey);
    return attachedMedia(
      toDataUrl(body, contentType),
      extension,
      slideIndex,
      body.length,
    );
  }

  const dataUrl = parseDataUrl(mediaUrl);
  if (dataUrl) {
    const extension = FEATURE_HIGHLIGHT_MEDIA_EXTENSIONS[dataUrl.contentType];
    return extension
      ? attachedMedia(mediaUrl, extension, slideIndex, dataUrl.body.length)
      : null;
  }

  return isHttpUrl(mediaUrl) ? { embedUrl: mediaUrl } : null;
}

function loggingLoadFailures(
  media: Promise<FeatureHighlightDiscordImage | null>,
): Promise<FeatureHighlightDiscordImage | null> {
  return media.catch((error) => {
    console.error("[discord] Failed to load highlight media:", error);
    return null;
  });
}

async function featureHighlightSlideDiscordMedia(
  slide: AdminFeatureHighlightSlideInput,
  slideIndex: number,
): Promise<FeatureHighlightDiscordSlideMedia> {
  const isVideo = slide.mediaType === "video";
  const [video, image] = await Promise.all([
    isVideo
      ? loggingLoadFailures(featureHighlightDiscordMedia(slide.mediaUrl, slideIndex))
      : null,
    loggingLoadFailures(
      featureHighlightDiscordMedia(
        isVideo ? slide.mediaPosterUrl : slide.mediaType === "image" ? slide.mediaUrl : null,
        slideIndex,
      ),
    ),
  ]);
  return { video: video?.attachment ? video : null, image };
}

export function withinAttachmentSizeLimit(
  slidesMedia: FeatureHighlightDiscordSlideMedia[],
): FeatureHighlightDiscordSlideMedia[] {
  let attachedBytes = 0;
  const fits = (media: FeatureHighlightDiscordImage | null) => {
    if (!media?.attachmentBytes) return true;
    if (attachedBytes + media.attachmentBytes > DISCORD_MESSAGE_ATTACHMENTS_MAX_BYTES) {
      console.error(
        `[discord] Left out the highlight media ${media.attachment?.name}: the message would pass Discord's upload limit.`,
      );
      return false;
    }
    attachedBytes += media.attachmentBytes;
    return true;
  };
  return slidesMedia.map(({ video, image }) =>
    video && fits(video)
      ? { video, image: null }
      : { video: null, image: fits(image) ? image : null },
  );
}

export async function postFeatureHighlightToDiscord(
  slides: AdminFeatureHighlightSlideInput[],
  post: AdminFeatureHighlightDiscordPost,
): Promise<FeatureHighlightDiscordPostStatus> {
  const slidesMedia = withinAttachmentSizeLimit(
    await Promise.all(slides.map(featureHighlightSlideDiscordMedia)),
  );
  const [firstEmbed, ...additionalEmbeds] = buildFeatureHighlightEmbeds(
    slides,
    slidesMedia.map(({ image }) => image),
  );
  const attachments = slidesMedia.flatMap(({ video, image }) =>
    [video, image].flatMap((media) => (media?.attachment ? [media.attachment] : [])),
  );
  const sent = await sendDiscordChannelMessage({
    guildId: post.guildId,
    channelId: post.channelId,
    pingRoleIds: post.roleId ? [post.roleId] : [],
    embed: firstEmbed,
    additionalEmbeds,
    additionalAttachments: attachments,
  });
  return sent ? "sent" : "failed";
}
