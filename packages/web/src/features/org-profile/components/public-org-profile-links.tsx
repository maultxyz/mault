import {
  ORG_PROFILE_LINK_KIND_ICONS,
  ORG_PROFILE_PUBLIC_ACTIONS_HEADING_CLASS,
  ORG_PROFILE_PUBLIC_LINK_CLASS,
} from "@/lib/constants/org-profile";
import type { PublicOrgProfileLinksProps } from "@/lib/interfaces/org-profile";
import { IconExternalLink } from "@tabler/icons-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function PublicOrgProfileLinks({ links }: PublicOrgProfileLinksProps) {
  const { t } = useTranslation("org-profile");
  const headingId = useId();
  return (
    <nav aria-labelledby={headingId} className="flex flex-col gap-2">
      <h2 id={headingId} className={ORG_PROFILE_PUBLIC_ACTIONS_HEADING_CLASS}>
        {t("public.linksHeading")}
      </h2>
      <ul className="flex shrink-0 flex-col divide-y divide-border overflow-hidden rounded-card border bg-card">
        {links.map((link, index) => {
          const KindIcon = ORG_PROFILE_LINK_KIND_ICONS[link.kind];
          return (
            <li key={`${link.url}-${index}`}>
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className={ORG_PROFILE_PUBLIC_LINK_CLASS}
              >
                <KindIcon aria-hidden className="size-5 shrink-0" />
                <span className="min-w-0 flex-1 text-sm font-medium break-words">
                  {link.label || t(`kinds.${link.kind}`)}
                </span>
                <IconExternalLink aria-hidden className="size-4 shrink-0 text-foreground/70" />
                <span className="sr-only">{t("public.opensInNewTab")}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
