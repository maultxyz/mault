import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Alert, View } from "react-native";
import { getOrderSortPass, nextOrderSortSiblingPath } from "@magic-vault/shared";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SectionHeader } from "@/components/ui/section-header";
import { useOrderSortConfigUpdate } from "@/features/rules/api/use-order-sort-config";
import { orderSortSaveErrorMessage } from "@/features/rules/lib/order-sort";
import { SPACING } from "@/lib/constants/theme";
import type { OrderSortStepActionsProps } from "@/lib/interfaces/rules";

export function OrderSortStepActions({ set, bins, pass, disabled = false, onStepChanged }: OrderSortStepActionsProps) {
  const { t } = useTranslation();
  const orderSort = useOrderSortConfigUpdate(set.guid);
  const nextSiblingPath = nextOrderSortSiblingPath(pass);
  const refeedableGroups = pass.groups
    .map((group, groupIndex) => ({ group, groupIndex }))
    .filter(({ group }) => group.lineCount > 1);
  const isStepLocked = disabled || orderSort.isPending;

  const goToPath = async (path: number[], first: number, last: number) => {
    if (!(await orderSort.update({ isOrderSortMode: true, orderSortPath: path }))) return;
    AccessibilityInfo.announceForAccessibility(t("rules.orderSort.stepChanged", { first, last }));
    onStepChanged?.();
  };

  const confirmStep = (path: number[]) => {
    const target = getOrderSortPass({ ...set, orderSortPath: path }, bins);
    if (!target) return;
    Alert.alert(
      t("rules.orderSort.confirmTitle", { first: target.firstPosition, last: target.lastPosition }),
      t("rules.orderSort.confirmDescription", { count: target.cardCount }),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("rules.orderSort.confirm"),
          onPress: () => void goToPath(path, target.firstPosition, target.lastPosition),
        },
      ],
    );
  };

  if (refeedableGroups.length === 0 && pass.path.length === 0 && !nextSiblingPath) return null;

  return (
    <View style={{ gap: SPACING.md }}>
      {orderSort.error ? <Callout tone="destructive" title={orderSortSaveErrorMessage(orderSort.error, t)} /> : null}
      {refeedableGroups.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t("rules.orderSort.refeedBin")} />
          <ListGroup>
            {refeedableGroups.map(({ group, groupIndex }) => (
              <ListRow
                key={group.binNumber}
                title={t("rules.orderSort.refeedBinItem", {
                  bin: group.binNumber,
                  first: group.firstPosition,
                  last: group.lastPosition,
                })}
                subtitle={t("rules.orderSort.binLines", {
                  from: group.firstName,
                  to: group.lastName,
                  count: group.cardCount,
                })}
                disabled={isStepLocked}
                onPress={() => confirmStep([...pass.path, groupIndex])}
              />
            ))}
          </ListGroup>
        </View>
      ) : null}
      {pass.path.length > 0 || nextSiblingPath ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
          {pass.path.length > 0 ? (
            <Button
              variant="secondary"
              icon="arrowUp"
              label={t("rules.orderSort.upLevel")}
              disabled={isStepLocked}
              onPress={() => confirmStep(pass.path.slice(0, -1))}
            />
          ) : null}
          {nextSiblingPath ? (
            <Button
              variant="primary"
              icon="arrowRight"
              label={t("rules.orderSort.nextPile")}
              loading={orderSort.isPending}
              disabled={disabled}
              onPress={() => confirmStep(nextSiblingPath)}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
