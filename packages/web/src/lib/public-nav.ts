import type { PublicNavLink } from "@/lib/interfaces/nav";
import { matchPath } from "react-router-dom";

export function isPublicNavLinkActive(link: PublicNavLink, pathname: string): boolean {
  return !link.external && matchPath(link.to, pathname) !== null;
}

export function isPublicNavGroupActive(
  links: readonly PublicNavLink[],
  pathname: string,
): boolean {
  return links.some((link) => isPublicNavLinkActive(link, pathname));
}
