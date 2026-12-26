import { BrandMark } from "@/components/brand-mark";
import { CardRightsNotice } from "@/components/card-rights-notice";
import { useCurrentYear } from "@/hooks/use-current-year";
import { MARKETING_CONTAINER_CLASS } from "@/lib/constants/marketing-pages";
import { SITE_FOOTER_LINK_CLASS, SITE_FOOTER_LINKS } from "@/lib/constants/site-footer";
import { DISCORD_URL } from "@/lib/constants/links";
import { cn } from "@/lib/utils";
import { DONATE_URL } from "@magic-vault/shared";
import { IconBrandDiscord, IconCoffee } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function SiteFooter() {
  const { t } = useTranslation("common");
  const year = useCurrentYear();
  const iconLinkClassName = cn(SITE_FOOTER_LINK_CLASS, "flex items-center gap-1.5");

  return (
    <footer className="border-t text-sm text-foreground/75">
      <div className={cn(MARKETING_CONTAINER_CLASS, "flex flex-col gap-6 py-8")}>
        <div className="flex flex-col items-center justify-between gap-4 lg:flex-row">
          <BrandMark className="text-foreground" />
          <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            {SITE_FOOTER_LINKS.map((link) => (
              <li key={link.labelKey}>
                {link.to ? (
                  <Link to={link.to} className={SITE_FOOTER_LINK_CLASS}>
                    {t(link.labelKey)}
                  </Link>
                ) : (
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    className={SITE_FOOTER_LINK_CLASS}
                  >
                    {t(link.labelKey)}
                  </a>
                )}
              </li>
            ))}
            <li>
              <a href={DONATE_URL} target="_blank" rel="noreferrer" className={iconLinkClassName}>
                <IconCoffee aria-hidden className="size-4" />
                {t("footer.donate")}
              </a>
            </li>
            <li>
              <a href={DISCORD_URL} target="_blank" rel="noreferrer" className={iconLinkClassName}>
                <IconBrandDiscord aria-hidden className="size-4" />
                {t("footer.discord")}
              </a>
            </li>
          </ul>
          <p>
            {t("footer.copyright", { year })} · v{__APP_VERSION__}
          </p>
        </div>
        <CardRightsNotice className="text-sm" />
      </div>
    </footer>
  );
}
