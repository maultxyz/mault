import { Button } from "@/components/ui/button";
import { useManapoolActions } from "@/features/integrations/api/use-manapool";
import { IconLoader2, IconRefresh } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function ManapoolListingCheckButton() {
  const { t } = useTranslation("business");
  const { canUpload, checkListings } = useManapoolActions();
  if (!canUpload) return null;
  return (
    <Button
      variant="ghost"
      className="mt-2 -ml-2 md:mt-1.5"
      disabled={checkListings.isPending}
      onClick={() => checkListings.mutate()}
    >
      {checkListings.isPending ? (
        <IconLoader2 className="animate-spin motion-reduce:animate-none" />
      ) : (
        <IconRefresh />
      )}
      {checkListings.isPending ? t("manapool.checkingListings") : t("manapool.checkListings")}
    </Button>
  );
}
