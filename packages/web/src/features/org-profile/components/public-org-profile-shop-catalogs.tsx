import { ORG_PROFILE_PUBLIC_LINK_CLASS } from "@/lib/constants/org-profile";
import { IS_ORG_STOREFRONT_HOST } from "@/lib/constants/org-domains";
import type { PublicOrgProfileShopCatalogsProps } from "@/lib/interfaces/org-profile";
import { IconBuildingStore, IconChevronRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function PublicOrgProfileShopCatalogs({ catalogs }: PublicOrgProfileShopCatalogsProps) {
  const { t, i18n } = useTranslation("org-profile");
  const gameList = new Intl.ListFormat(i18n.language, { style: "short", type: "unit" });

  return (
    <nav aria-label={t("public.shopsHeading")}>
      <ul className="flex flex-col gap-3">
        {catalogs.map((catalog) => (
          <li key={catalog.url}>
            <a
              href={IS_ORG_STOREFRONT_HOST ? catalog.path : catalog.url}
              className={ORG_PROFILE_PUBLIC_LINK_CLASS}
            >
              <span
                aria-hidden
                className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground"
              >
                <IconBuildingStore className="size-5" />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-sm font-semibold break-words">{catalog.name}</span>
                <span className="text-xs text-foreground/70 tabular-nums">
                  {[
                    t("public.catalogCardCount", { count: catalog.cardCount }),
                    gameList.format(catalog.games.map((game) => game.name)),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <IconChevronRight
                aria-hidden
                className="size-5 justify-self-center text-foreground/70 transition-transform group-hover/link:translate-x-0.5 motion-reduce:transform-none motion-reduce:transition-none"
              />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
