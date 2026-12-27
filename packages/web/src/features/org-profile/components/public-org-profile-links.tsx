import { ORG_PROFILE_LINK_KIND_ICONS, ORG_PROFILE_PUBLIC_LINK_CLASS } from "@/lib/constants/org-profile";
import type { PublicOrgProfileLinksProps } from "@/lib/interfaces/org-profile";
import { IconExternalLink } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function PublicOrgProfileLinks({ links }: PublicOrgProfileLinksProps) {
  const { t } = useTranslation("org-profile");
  return (
    <nav aria-label={t("public.linksHeading")}>
      <ul className="flex flex-col gap-3">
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
                <span
                  aria-hidden
                  className="flex size-10 items-center justify-center rounded-lg bg-foreground/6"
                >
                  <KindIcon className="size-5" />
                </span>
                <span className="text-sm font-semibold break-words">
                  {link.label || t(`kinds.${link.kind}`)}
                </span>
                <IconExternalLink
                  aria-hidden
                  className="size-4 justify-self-center text-foreground/70"
                />
                <span className="sr-only">{t("public.opensInNewTab")}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
