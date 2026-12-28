import {
  ORG_PROFILE_PUBLIC_ACTIONS_HEADING_CLASS,
  ORG_PROFILE_PUBLIC_SHOP_CLASS,
} from "@/lib/constants/org-profile";
import { IS_ORG_STOREFRONT_HOST } from "@/lib/constants/org-domains";
import type { PublicOrgProfileShopCatalogsProps } from "@/lib/interfaces/org-profile";
import { IconBuildingStore, IconChevronRight } from "@tabler/icons-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function PublicOrgProfileShopCatalogs({ catalogs }: PublicOrgProfileShopCatalogsProps) {
  const { t, i18n } = useTranslation("org-profile");
  const headingId = useId();
  const gameList = new Intl.ListFormat(i18n.language, { style: "short", type: "unit" });

  return (
    <nav aria-labelledby={headingId} className="flex flex-col gap-2">
      <h2 id={headingId} className={ORG_PROFILE_PUBLIC_ACTIONS_HEADING_CLASS}>
        {t("public.shopsHeading")}
      </h2>
      <ul className="flex flex-col gap-2">
        {catalogs.map((catalog) => (
          <li key={catalog.url}>
            <a
              href={IS_ORG_STOREFRONT_HOST ? catalog.path : catalog.url}
              className={ORG_PROFILE_PUBLIC_SHOP_CLASS}
            >
              <span
                aria-hidden
                className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"
              >
                <IconBuildingStore className="size-5" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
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
                className="size-5 shrink-0 text-foreground/70 transition-transform group-hover/link:translate-x-0.5 motion-reduce:transform-none motion-reduce:transition-none"
              />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
