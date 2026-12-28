import { Button } from "@/components/ui/button";
import type { ShareLinkBackButtonProps } from "@/lib/interfaces/share-links";
import { IconArrowLeft } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function ShareLinkBackButton({ onBack }: ShareLinkBackButtonProps) {
  const { t } = useTranslation("share-links");
  return (
    <Button type="button" variant="ghost" size="icon" aria-label={t("back")} title={t("back")} onClick={onBack}>
      <IconArrowLeft />
    </Button>
  );
}
