import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import {
  PUBLIC_NAV_ACTIVE_CLASS,
  PUBLIC_NAV_DRAWER_LINK_CLASS,
  PUBLIC_NAV_VISIBLE_ENTRIES,
  PUBLIC_NAV_MENU_LINK_CLASS,
  PUBLIC_NAV_MENU_TRIGGER_CLASS,
} from "@/lib/constants/nav";
import type {
  PublicNavLinkItemProps,
  PublicNavLinksProps,
  PublicNavMenuLinkProps,
} from "@/lib/interfaces/nav";
import { isPublicNavGroupActive, isPublicNavLinkActive } from "@/lib/public-nav";
import { cn } from "@/lib/utils";
import { IconExternalLink } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";

function linkClassName(baseClassName: string, active: boolean): string {
  return cn(baseClassName, active ? PUBLIC_NAV_ACTIVE_CLASS : "text-foreground/70");
}

function NavLinkItem({ link, baseClassName, onNavigate }: PublicNavLinkItemProps) {
  const { t } = useTranslation("common");
  const { pathname } = useLocation();
  const label = t(`publicNav.pages.${link.key}`);

  if (link.external) {
    return (
      <a
        href={link.to}
        target="_blank"
        rel="noreferrer"
        onClick={onNavigate}
        className={cn(linkClassName(baseClassName, false), "flex items-center gap-1.5")}
      >
        {label}
        <IconExternalLink aria-hidden className="size-3.5 text-foreground/70" />
        <span className="sr-only">{t("publicNav.opensInNewTab")}</span>
      </a>
    );
  }
  const active = isPublicNavLinkActive(link, pathname);
  return (
    <Link
      to={link.to}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
      className={linkClassName(baseClassName, active)}
    >
      {label}
    </Link>
  );
}

function NavigationMenuPageLink({
  link,
  className,
}: PublicNavMenuLinkProps) {
  const { t } = useTranslation("common");
  const { pathname } = useLocation();
  const label = t(`publicNav.pages.${link.key}`);

  if (link.external) {
    return (
      <NavigationMenuLink
        href={link.to}
        target="_blank"
        rel="noreferrer"
        className={className}
      >
        {label}
        <IconExternalLink aria-hidden className="size-3.5 text-foreground/70" />
        <span className="sr-only">{t("publicNav.opensInNewTab")}</span>
      </NavigationMenuLink>
    );
  }
  return (
    <NavigationMenuLink
      active={isPublicNavLinkActive(link, pathname)}
      className={className}
      render={<Link to={link.to} />}
    >
      {label}
    </NavigationMenuLink>
  );
}

export function DesktopPublicNavLinks() {
  const { t } = useTranslation("common");
  const { pathname } = useLocation();

  return (
    <NavigationMenu
      aria-label={t("publicNav.pagesAria")}
      className="hidden lg:flex"
    >
      <NavigationMenuList className="gap-1">
        {PUBLIC_NAV_VISIBLE_ENTRIES.map((entry) => (
          <NavigationMenuItem key={entry.key}>
            {entry.kind === "link" ? (
              <NavigationMenuPageLink
                link={entry}
                className={cn(
                  navigationMenuTriggerStyle(),
                  PUBLIC_NAV_MENU_TRIGGER_CLASS,
                )}
              />
            ) : (
              <>
                <NavigationMenuTrigger
                  aria-current={isPublicNavGroupActive(entry.links, pathname) ? true : undefined}
                  className={cn(
                    PUBLIC_NAV_MENU_TRIGGER_CLASS,
                    isPublicNavGroupActive(entry.links, pathname) && PUBLIC_NAV_ACTIVE_CLASS,
                  )}
                >
                  {t(`publicNav.groups.${entry.key}`)}
                </NavigationMenuTrigger>
                <NavigationMenuContent>
                  <ul className="flex w-52 flex-col">
                    {entry.links.map((link) => (
                      <li key={link.key}>
                        <NavigationMenuPageLink
                          link={link}
                          className={PUBLIC_NAV_MENU_LINK_CLASS}
                        />
                      </li>
                    ))}
                  </ul>
                </NavigationMenuContent>
              </>
            )}
          </NavigationMenuItem>
        ))}
      </NavigationMenuList>
    </NavigationMenu>
  );
}

export function DrawerPublicNavLinks({ onNavigate }: PublicNavLinksProps) {
  const { t } = useTranslation("common");

  return (
    <nav className="flex flex-col gap-2" aria-label={t("publicNav.pagesAria")}>
      {PUBLIC_NAV_VISIBLE_ENTRIES.map((entry) =>
        entry.kind === "link" ? (
          <NavLinkItem
            key={entry.key}
            link={entry}
            baseClassName={PUBLIC_NAV_DRAWER_LINK_CLASS}
            onNavigate={onNavigate}
          />
        ) : (
          <div
            key={entry.key}
            role="group"
            aria-labelledby={`public-nav-group-${entry.key}`}
            className="flex flex-col"
          >
            <span
              id={`public-nav-group-${entry.key}`}
              className="px-3 pt-1 pb-0.5 text-sm font-semibold text-foreground/70"
            >
              {t(`publicNav.groups.${entry.key}`)}
            </span>
            {entry.links.map((link) => (
              <NavLinkItem
                key={link.key}
                link={link}
                baseClassName={PUBLIC_NAV_DRAWER_LINK_CLASS}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        ),
      )}
    </nav>
  );
}
