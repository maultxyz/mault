import {
  cardReservationBulkTargets,
  reopenableReservationsOf,
  type CardReservationBulkAction,
} from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { OptionSheet } from "@/components/ui/option-sheet";
import { runCardReservationBulkAction } from "@/features/business/api/business";
import { useBusinessAction } from "@/features/business/api/use-business-action";
import { usePickReservationsTogether } from "@/features/business/api/use-pick-reservations-together";
import { CARD_RESERVATION_BULK_MENU_ACTIONS } from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import type { ReservationSelectionBarProps } from "@/lib/interfaces/business";

export function ReservationSelectionBar({ selection, canAct }: ReservationSelectionBarProps) {
  const { t } = useTranslation();
  const { run } = useBusinessAction();
  const { isPicking, pickTogether } = usePickReservationsTogether();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const { groups, stop } = selection;
  const targets = cardReservationBulkTargets(groups);
  const reopenRemovesSales = targets.reopen.some((group) =>
    reopenableReservationsOf(group).some(({ status }) => status === "collected"),
  );

  const runBulkAction = async (action: CardReservationBulkAction) => {
    setIsRunning(true);
    const succeeded = await run(
      async () => {
        const result = await runCardReservationBulkAction({
          action,
          requestGuids: targets[action].map((group) => group.requestGuid),
        });
        if (result.updatedCount === 0) throw new Error(t("business.reservations.bulk.noneChanged"));
        return result;
      },
      ({ updatedCount, skippedCount }) =>
        [
          t(`business.reservations.bulk.done.${action}`, { count: updatedCount }),
          skippedCount > 0 ? t("business.reservations.bulk.skipped", { count: skippedCount }) : null,
        ]
          .filter(Boolean)
          .join(" "),
    );
    setIsRunning(false);
    if (succeeded) stop();
  };

  const confirmBulkAction = (action: CardReservationBulkAction) => {
    const count = targets[action].length;
    Alert.alert(
      t(`business.reservations.bulk.${action}Title`, { count }),
      [
        t(`business.reservations.bulk.${action}Description`, { count }),
        action === "reopen" && reopenRemovesSales ? t("business.reservations.reopen.removesSales") : null,
      ]
        .filter(Boolean)
        .join(" "),
      [
        { text: t("business.back"), style: "cancel" },
        {
          text: t(`business.reservations.bulk.${action}Confirm`, { count }),
          style: action === "release" ? "destructive" : "default",
          onPress: () => void runBulkAction(action),
        },
      ],
    );
  };

  const menuOptions = canAct
    ? CARD_RESERVATION_BULK_MENU_ACTIONS.filter((action) => targets[action].length > 0).map((action) => ({
        value: action,
        label: t(`business.reservations.bulk.${action}`, { count: targets[action].length }),
      }))
    : [];

  return (
    <>
      <AppText size="sm" weight="medium" accessibilityLiveRegion="polite">
        {groups.length > 0
          ? t("business.reservations.bulk.selected", { count: groups.length })
          : t("business.reservations.bulk.selectHint")}
      </AppText>
      <View style={{ flexDirection: "row", gap: SPACING.sm }}>
        <Button
          size="lg"
          icon="checkAll"
          label={t("business.reservations.bulk.pickTogether", { count: targets.pull.length })}
          loading={isPicking}
          disabled={!canAct || targets.pull.length === 0 || isRunning}
          style={{ flex: 1 }}
          onPress={() =>
            void pickTogether(targets.pull).then((isOpened) => {
              if (isOpened) stop();
            })
          }
        />
        <Button
          size="lg"
          variant="secondary"
          icon="more"
          label={t("business.reservations.bulk.more")}
          loading={isRunning}
          disabled={menuOptions.length === 0 || isPicking}
          onPress={() => setIsMenuOpen(true)}
        />
      </View>
      <OptionSheet
        visible={isMenuOpen}
        title={t("business.reservations.bulk.selected", { count: groups.length })}
        options={menuOptions}
        selected={[]}
        onSelect={(option) => {
          setIsMenuOpen(false);
          const action = CARD_RESERVATION_BULK_MENU_ACTIONS.find((candidate) => candidate === option);
          if (action) confirmBulkAction(action);
        }}
        onClose={() => setIsMenuOpen(false)}
      />
    </>
  );
}
