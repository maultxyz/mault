import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { PillButton } from "@/components/ui/pill-button";
import { useOpenBuy } from "@/features/business/api/use-open-buy";
import { useScanTarget } from "@/features/collections/api/use-scan-target";

export function OpenIntakeTopBarChip() {
  const { t } = useTranslation();
  const { collection } = useScanTarget();
  const openIntake = useOpenBuy(collection?.guid ?? null);
  if (!openIntake) return null;
  return (
    <PillButton
      tone="primary"
      icon="coins"
      label={t("topBar.intake")}
      accessibilityLabel={t("scan.buy.chipTitle", { name: openIntake.customerName, count: openIntake.cardCount })}
      onPress={() => router.push({ pathname: "/business/intake/[guid]", params: { guid: openIntake.guid } })}
    />
  );
}
