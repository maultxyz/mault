import { Button } from "@/components/ui/button";
import type { WatchDisplayBrowseLinkProps } from "@/lib/interfaces/public-cards";
import { useTranslation } from "react-i18next";

export function WatchDisplayBrowseLink({ browseUrl }: WatchDisplayBrowseLinkProps) {
  const { t } = useTranslation("scanner");
  return (
    <Button
      variant="outline"
      nativeButton={false}
      role="link"
      className="w-full shrink-0 display-fit:hidden"
      render={<a href={browseUrl}>{t("watchDisplay.browse")}</a>}
    />
  );
}
