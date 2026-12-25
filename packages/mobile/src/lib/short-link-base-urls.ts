import { parseShortLinkBaseUrls } from "@magic-vault/shared";
import { SHORT_LINK_BASE_URLS } from "@/lib/constants/config";
import { loadPublicVersionInfo } from "@/lib/public-version-info";

let serverShortLinkBaseUrls: string[] = [];

export function shortLinkBaseUrls(): string[] {
  return serverShortLinkBaseUrls.length > 0 ? serverShortLinkBaseUrls : SHORT_LINK_BASE_URLS;
}

export async function loadShortLinkBaseUrls(): Promise<void> {
  const versionInfo = await loadPublicVersionInfo();
  serverShortLinkBaseUrls =
    versionInfo?.shortLinkBaseUrls ?? parseShortLinkBaseUrls(versionInfo?.shortLinkBaseUrl);
}
