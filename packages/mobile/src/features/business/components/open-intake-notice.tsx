import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { useCancelIntake } from "@/features/business/api/use-cancel-intake";
import { SPACING } from "@/lib/constants/theme";
import type { OpenIntakeNoticeProps } from "@/lib/interfaces/business";

export function OpenIntakeNotice({ lot }: OpenIntakeNoticeProps) {
  const { t } = useTranslation();
  const { canCancel, isCancelling, requestCancel } = useCancelIntake(lot);
  if (lot.bulkJob) return null;
  return (
    <Callout
      tone="info"
      title={t("business.intake.inProgress.title", { name: lot.customerName })}
      description={t("business.intake.inProgress.description", { collection: lot.collectionName })}
      action={
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
          <Button
            size="sm"
            variant="secondary"
            label={t("scan.buy.openBuy")}
            disabled={isCancelling}
            onPress={() => router.push({ pathname: "/business/intake/[guid]", params: { guid: lot.guid } })}
          />
          {canCancel ? (
            <Button
              size="sm"
              variant="destructive"
              label={t("business.intake.cancelLot")}
              loading={isCancelling}
              onPress={requestCancel}
            />
          ) : null}
        </View>
      }
    />
  );
}
