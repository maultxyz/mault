import { Button } from "@/components/ui/button";
import { copyWithToast } from "@/lib/clipboard";
import type { PublicOrgProfileShareButtonProps } from "@/lib/interfaces/org-profile";
import { IconShare2 } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function PublicOrgProfileShareButton({ title }: PublicOrgProfileShareButtonProps) {
  const { t } = useTranslation("org-profile");

  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}`;
    if (typeof navigator.share === "function") {
      await navigator.share({ title, url }).catch(() => undefined);
      return;
    }
    await copyWithToast(url, t("link.copied"), t("link.copyFailed"));
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label={t("public.share")}
      onClick={() => void share()}
    >
      <IconShare2 />
    </Button>
  );
}
