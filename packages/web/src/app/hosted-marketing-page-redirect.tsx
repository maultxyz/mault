import { SITE_URL } from "@/lib/constants/seo";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export function HostedMarketingPageRedirect() {
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    window.location.replace(`${SITE_URL}${pathname}${search}${hash}`);
  }, [pathname, search, hash]);
  return null;
}
