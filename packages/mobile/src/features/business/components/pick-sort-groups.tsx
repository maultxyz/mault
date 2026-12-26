import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { ListGroup } from "@/components/ui/list-group";
import { PickWalkEntryRow } from "@/features/business/components/pick-walk-entry-row";
import { SPACING } from "@/lib/constants/theme";
import type { PickSortGroupsProps } from "@/lib/interfaces/business";

export function PickSortGroups({ groups, canPick, onUnpick }: PickSortGroupsProps) {
  const { t } = useTranslation();
  const orderedGroups = [
    ...groups.filter((group) => group.picked.length > 0),
    ...groups.filter((group) => group.picked.length === 0),
  ];
  return (
    <>
      <AppText size="sm" tone="secondary">
        {t("business.picks.sort.hint")}
      </AppText>
      {orderedGroups.map((group) => {
        const details = [
          group.orderRef ? t("business.picks.walk.orderRef", { order: group.orderRef }) : null,
          group.binNumber !== null ? t("business.picks.walk.orderBin", { bin: group.binNumber }) : null,
        ].filter(Boolean);
        const remaining = group.total - group.picked.length;
        return (
          <View key={group.key} style={{ gap: SPACING.xs }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText weight="semibold" numberOfLines={2} accessibilityRole="header">
                  {group.orderName}
                </AppText>
                {details.length > 0 ? (
                  <AppText size="xs" tone="secondary">
                    {details.join(" · ")}
                  </AppText>
                ) : null}
              </View>
              <AppText size="xs" tone="secondary">
                {t("business.picks.walk.stopProgress", { picked: group.picked.length, total: group.total })}
              </AppText>
            </View>
            {group.picked.length > 0 ? (
              <ListGroup>
                {group.picked.map((entry) => (
                  <PickWalkEntryRow
                    key={entry.scanId}
                    entry={entry}
                    isPicked
                    showOrderName={false}
                    canPick={canPick}
                    onToggle={() => onUnpick(entry.scanId)}
                    onMissing={() => onUnpick(entry.scanId)}
                  />
                ))}
              </ListGroup>
            ) : null}
            {remaining > 0 ? (
              <AppText size="xs" tone="secondary">
                {t("business.picks.sort.stillToPick", { count: remaining })}
              </AppText>
            ) : null}
          </View>
        );
      })}
    </>
  );
}
