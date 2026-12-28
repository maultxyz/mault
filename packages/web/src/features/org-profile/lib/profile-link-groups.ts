import { ORG_PROFILE_SOCIAL_LINK_KINDS } from "@/lib/constants/org-profile";
import type { PublicOrgProfileLinkGroups } from "@/lib/interfaces/org-profile";
import type { OrgProfileLink } from "@magic-vault/shared";

export function groupPublicProfileLinks(links: OrgProfileLink[]): PublicOrgProfileLinkGroups {
  const isIcon = (link: OrgProfileLink) =>
    !link.label?.trim() && ORG_PROFILE_SOCIAL_LINK_KINDS.includes(link.kind);
  return {
    socialLinks: links.filter(isIcon),
    buttonLinks: links.filter((link) => !isIcon(link)),
  };
}
