import { useMutation } from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, View } from "react-native";
import {
  getCatchAllBin,
  getOrderSortPass,
  ORDER_SORT_FILE_NAME_MAX_LENGTH,
  orderSortPathLabel,
  orderSortSections,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SectionHeader } from "@/components/ui/section-header";
import { SwitchRow } from "@/components/ui/switch-row";
import { useOrderSortConfigUpdate } from "@/features/rules/api/use-order-sort-config";
import { OrderSortStepActions } from "@/features/rules/components/order-sort-step-actions";
import { orderSortSaveErrorMessage } from "@/features/rules/lib/order-sort";
import { ORDER_SORT_FILE_MIME_TYPES } from "@/lib/constants/rules";
import { SPACING } from "@/lib/constants/theme";
import type { OrderSortCardProps } from "@/lib/interfaces/rules";

export function OrderSortCard({ set, bins }: OrderSortCardProps) {
  const { t, i18n } = useTranslation();
  const orderSort = useOrderSortConfigUpdate(set.guid);
  const list = set.orderSort ?? null;
  const sections = orderSortSections(set);
  const conditions = set.orderSortConditions ?? [];
  const pass = getOrderSortPass(set, bins);
  const groups = new Map((pass?.groups ?? []).map((group) => [group.binNumber, group]));
  const catchAll = getCatchAllBin(bins);

  const importCsv = useMutation({
    mutationFn: async () => {
      const picked = await DocumentPicker.getDocumentAsync({ type: ORDER_SORT_FILE_MIME_TYPES, copyToCacheDirectory: true });
      const asset = picked.canceled ? null : picked.assets[0];
      if (!asset) return;
      const csv = await new File(asset.uri).text();
      const isImported = await orderSort.update({
        isOrderSortMode: true,
        csv,
        fileName: asset.name.slice(0, ORDER_SORT_FILE_NAME_MAX_LENGTH),
      });
      if (isImported) AccessibilityInfo.announceForAccessibility(t("rules.orderSort.importedAnnouncement"));
    },
  });

  const toggleCondition = (condition: string, isSelected: boolean) =>
    void orderSort.update({
      isOrderSortMode: true,
      orderSortConditions: isSelected
        ? [...conditions, condition]
        : conditions.filter((selected) => selected !== condition),
    });

  const isBusy = orderSort.isPending || importCsv.isPending;

  return (
    <View style={{ gap: SPACING.md }}>
      <View style={{ gap: 2 }}>
        <SectionHeader title={t("rules.orderSort.heading")} />
        <AppText size="xs" tone="secondary">
          {list
            ? t("rules.orderSort.imported", {
                fileName: list.fileName || t("rules.orderSort.untitledFile"),
                date: new Date(list.importedAt).toLocaleDateString(i18n.language, { dateStyle: "medium" }),
                count: list.lines.length,
              })
            : t("rules.orderSort.noList")}
        </AppText>
      </View>
      <View style={{ flexDirection: "row" }}>
        <Button
          variant={list ? "secondary" : "primary"}
          icon="upload"
          label={list ? t("rules.orderSort.replaceFile") : t("rules.orderSort.importFile")}
          loading={importCsv.isPending}
          disabled={orderSort.isPending}
          onPress={() => importCsv.mutate()}
        />
      </View>
      {importCsv.isError ? <Callout tone="destructive" title={t("rules.orderSort.readFailed")} error={importCsv.error} /> : null}
      {orderSort.error ? <Callout tone="destructive" title={orderSortSaveErrorMessage(orderSort.error, t)} /> : null}
      {list && sections.length === 0 ? <Callout tone="info" title={t("rules.orderSort.noSectionsForGame")} /> : null}

      {sections.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t("rules.orderSort.sectionsLabel")} />
          <ListGroup>
            {sections.map((section) => (
              <SwitchRow
                key={section.condition}
                isListGroupRow
                title={section.condition || t("rules.orderSort.noCondition")}
                description={t("rules.orderSort.cardCount", { count: section.cardCount })}
                value={conditions.includes(section.condition)}
                disabled={isBusy}
                onValueChange={(isSelected) => toggleCondition(section.condition, isSelected)}
              />
            ))}
          </ListGroup>
          <AppText size="xs" tone="secondary">
            {t("rules.orderSort.sectionsDescription")}
          </AppText>
        </View>
      ) : null}

      {list && conditions.length > 0 && !pass ? <Callout tone="info" title={t("rules.orderSort.needBins")} /> : null}

      {pass ? (
        <>
          <View style={{ gap: 2 }}>
            <SectionHeader
              title={t("rules.orderSort.passRange", {
                first: pass.firstPosition,
                last: pass.lastPosition,
                count: pass.cardCount,
              })}
            />
            {pass.path.length > 0 ? (
              <AppText size="xs" tone="secondary">
                {t("rules.orderSort.pileLabel", { pile: orderSortPathLabel(pass.path) })}
              </AppText>
            ) : null}
          </View>
          <ListGroup>
            {bins.map((bin) => {
              const group = groups.get(bin.binNumber);
              return (
                <ListRow
                  key={bin.binNumber}
                  title={t("rules.bin", { number: bin.binNumber })}
                  subtitle={
                    group
                      ? t("rules.orderSort.binLines", { from: group.firstName, to: group.lastName, count: group.cardCount })
                      : undefined
                  }
                  value={
                    bin.binNumber === catchAll?.binNumber
                      ? t("rules.catchAll")
                      : group
                        ? t("rules.orderSort.binRange", { first: group.firstPosition, last: group.lastPosition })
                        : t("rules.alphabet.unusedBin")
                  }
                />
              );
            })}
          </ListGroup>
          <Callout
            tone="info"
            title={
              pass.path.length > 0
                ? t("rules.orderSort.pileHint", { first: pass.firstPosition, last: pass.lastPosition })
                : t("rules.orderSort.sectionHint")
            }
          />
          <OrderSortStepActions set={set} bins={bins} pass={pass} disabled={isBusy} />
        </>
      ) : null}
    </View>
  );
}
