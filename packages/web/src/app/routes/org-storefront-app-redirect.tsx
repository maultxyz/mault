import { RouteLoadingFallback } from "@/components/route-loading-fallback";
import { ORG_DOMAINS_APP_ORIGIN } from "@/lib/constants/org-domains";
import type { OrgStorefrontAppRedirectProps } from "@/lib/interfaces/org-profile";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export default function OrgStorefrontAppRedirect({ pathname }: OrgStorefrontAppRedirectProps) {
  const location = useLocation();
  useEffect(() => {
    if (!ORG_DOMAINS_APP_ORIGIN) return;
    window.location.replace(
      `${ORG_DOMAINS_APP_ORIGIN}${pathname ?? location.pathname}${location.search}${location.hash}`,
    );
  }, [location, pathname]);
  return <RouteLoadingFallback />;
}
