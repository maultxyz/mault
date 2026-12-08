import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { getOrderSortPass, ORDER_SORT_MISSING_LINES_SHOWN_MAX, orderSortPathLabel } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ProgressBar } from "@/components/ui/progress-bar";
import { SectionHeader } from "@/components/ui/section-header";
import { Sheet } from "@/components/ui/sheet";
import { OrderSortStepActions } from "@/features/rules/components/order-sort-step-actions";
import { SPACING } from "@/lib/constants/theme";
import type { OrderSortProgressSheetProps } from "@/lib/interfaces/scanner";

export function OrderSortProgressSheet({
  visible,
  binSet,
  bins,
  progress,
  isScanRunning,
  onClose,
}: OrderSortProgressSheetProps) {
  const { t } = useTranslation();
  const pass = getOrderSortPass(binSet, bins);
  const shownLines = progress.missingLines.slice(0, ORDER_SORT_MISSING_LINES_SHOWN_MAX);
  const hiddenLineCount = progress.missingLines.length - shownLines.length;
  const progressText = t("scan.orderSort.progress", {
    scanned: progress.scannedCount,
    count: progress.expectedCount,
  });

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t("scan.orderSort.title")}
      contentContainerStyle={{ gap: SPACING.lg }}
      footer={<Button variant="secondary" label={t("scan.orderSort.close")} onPress={onClose} />}
    >
      {pass ? (
        <View style={{ gap: 2 }}>
          <AppText weight="semibold">
            {t("scan.orderSort.range", { first: pass.firstPosition, last: pass.lastPosition })}
          </AppText>
          <AppText size="sm" tone="secondary">
            {pass.path.length > 0
              ? t("scan.orderSort.cardsInPile", { count: pass.cardCount, pile: orderSortPathLabel(pass.path) })
              : t("scan.orderSort.cards", { count: pass.cardCount })}
          </AppText>
        </View>
      ) : null}
      <View style={{ gap: SPACING.sm }}>
        <View style={{ flexDirection: "row" }}>
          <ProgressBar
            fraction={progress.scannedCount / Math.max(progress.expectedCount, 1)}
            accessibilityValue={{ min: 0, max: Math.max(progress.expectedCount, 1), now: progress.scannedCount, text: progressText }}
          />
        </View>
        <AppText size="sm" accessibilityLiveRegion="polite">
          {progressText}
        </AppText>
      </View>
      {progress.missingCount > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <View style={{ gap: 2 }}>
            <SectionHeader title={t("scan.orderSort.missingTitle")} />
            <AppText size="xs" tone="secondary">
              {t("scan.orderSort.missingDescription", { count: progress.missingCount })}
            </AppText>
          </View>
          <ListGroup>
            {shownLines.map(({ line, missing }) => (
              <ListRow
                key={line.position}
                title={line.name}
                subtitle={[
                  t("scan.orderSort.linePosition", { position: line.position }),
                  line.setName,
                  line.number,
                  line.condition,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                value={t("scan.orderSort.missingQuantity", { count: missing })}
              />
            ))}
          </ListGroup>
          {hiddenLineCount > 0 ? (
            <AppText size="xs" tone="secondary">
              {t("scan.orderSort.moreMissing", { count: hiddenLineCount })}
            </AppText>
          ) : null}
        </View>
      ) : null}
      {pass ? (
        <View style={{ gap: SPACING.sm }}>
          {isScanRunning ? <Callout tone="info" title={t("scan.orderSort.stopFirst")} /> : null}
          <OrderSortStepActions set={binSet} bins={bins} pass={pass} disabled={isScanRunning} onStepChanged={onClose} />
        </View>
      ) : null}
    </Sheet>
  );
}
