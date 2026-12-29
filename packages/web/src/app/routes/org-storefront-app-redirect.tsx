import { RouteLoadingFallback } from "@/components/route-loading-fallback";
import { ORG_DOMAINS_APP_ORIGIN } from "@/lib/constants/org-domains";
import type { OrgStorefrontAppRedirectProps } from "@/lib/interfaces/org-profile";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export default function OrgStorefrontAppRedirect({
  origin = ORG_DOMAINS_APP_ORIGIN,
  pathname,
}: OrgStorefrontAppRedirectProps) {
  const location = useLocation();
  useEffect(() => {
    if (!origin) return;
    window.location.replace(
      `${origin}${pathname ?? location.pathname}${location.search}${location.hash}`,
    );
  }, [location, origin, pathname]);
  return <RouteLoadingFallback />;
}
