import type { ShopLogoProps } from "@/lib/interfaces/public-cards";
import { cn } from "@/lib/utils";
import { useState } from "react";

export function ShopLogo({ logos, className, fallback = null }: ShopLogoProps) {
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const working = (url: string | null | undefined) =>
    url && !failedUrls.includes(url) ? url : null;
  const lightUrl = working(logos?.lightUrl) ?? working(logos?.darkUrl);
  const darkUrl = working(logos?.darkUrl) ?? working(logos?.lightUrl);
  if (!lightUrl || !darkUrl) return fallback;
  const markFailed = (url: string) => () => setFailedUrls((current) => [...current, url]);

  if (lightUrl === darkUrl) {
    return (
      <img
        src={lightUrl}
        alt=""
        className={cn("object-contain", className)}
        onError={markFailed(lightUrl)}
      />
    );
  }
  return (
    <>
      <img
        src={lightUrl}
        alt=""
        loading="lazy"
        className={cn("object-contain dark:hidden", className)}
        onError={markFailed(lightUrl)}
      />
      <img
        src={darkUrl}
        alt=""
        loading="lazy"
        className={cn("hidden object-contain dark:block", className)}
        onError={markFailed(darkUrl)}
      />
    </>
  );
}
