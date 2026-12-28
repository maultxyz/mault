import { ORG_PROFILE_LINK_KIND_ICONS, ORG_PROFILE_PUBLIC_SOCIAL_LINK_CLASS } from "@/lib/constants/org-profile";
import type { PublicOrgProfileSocialLinksProps } from "@/lib/interfaces/org-profile";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export function PublicOrgProfileSocialLinks({ links, className }: PublicOrgProfileSocialLinksProps) {
  const { t } = useTranslation("org-profile");
  return (
    <nav aria-label={t("public.socialsLabel")}>
      <ul className={cn("flex flex-wrap justify-center gap-2", className)}>
        {links.map((link, index) => {
          const KindIcon = ORG_PROFILE_LINK_KIND_ICONS[link.kind];
          return (
            <li key={`${link.url}-${index}`}>
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                title={t(`kinds.${link.kind}`)}
                className={ORG_PROFILE_PUBLIC_SOCIAL_LINK_CLASS}
              >
                <KindIcon aria-hidden className="size-5" />
                <span className="sr-only">
                  {t(`kinds.${link.kind}`)} {t("public.opensInNewTab")}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
