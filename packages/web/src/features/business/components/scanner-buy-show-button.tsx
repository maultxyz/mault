import { Button } from "@/components/ui/button";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useHasIntakeHistory } from "@/features/business/api/use-has-intake-history";
import { useOpenBuy } from "@/features/business/api/use-open-buy";
import { useScannerBuyStartBarHidden } from "@/features/business/lib/scanner-buy-start-bar";
import { useCollections } from "@/features/collections/api/use-collections";
import { IconCash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function ScannerBuyShowButton() {
  const { t } = useTranslation("business");
  const { activeCollection } = useCollections();
  const { openBuy, canStartBuy } = useOpenBuy(activeCollection?.guid);
  const [isHidden, setHidden] = useScannerBuyStartBarHidden();
  const { orgId } = useBusinessAccess();
  const hasIntakeHistory = useHasIntakeHistory(orgId, canStartBuy);
  if (!canStartBuy || !isHidden || openBuy || !hasIntakeHistory) return null;

  return (
    <Button
      variant="outline"
      className="shrink-0"
      title={t("scannerBuy.startPrompt.show")}
      onClick={() => setHidden(false)}
    >
      <IconCash />
      {t("scannerBuy.startPrompt.showShort")}
    </Button>
  );
}
