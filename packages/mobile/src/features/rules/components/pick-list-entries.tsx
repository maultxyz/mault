import { isPickListEntryComplete } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { usePickListAdjust } from "@/features/rules/api/use-pick-list-adjust";
import { useTheme } from "@/hooks/use-theme";
import { SPACING } from "@/lib/constants/theme";
import { LIST_ROW_ICON_SIZE } from "@/lib/constants/ui";
import type { PickListEntriesProps } from "@/lib/interfaces/rules";

export function PickListEntries({ binGuid, pickList, disabled = false }: PickListEntriesProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const adjust = usePickListAdjust(binGuid);
  return (
    <ListGroup>
      {pickList.entries.map((entry) => {
        const isComplete = isPickListEntryComplete(entry, pickList);
        return (
          <ListRow
            key={entry.name}
            title={entry.name}
            subtitle={
              pickList.mode === "all"
                ? t("rules.pickListBin.foundAll", { count: entry.found })
                : t("rules.pickListBin.foundOf", { found: entry.found, total: entry.quantity })
            }
            leading={
              <Icon
                name={isComplete ? "success" : "pickList"}
                size={LIST_ROW_ICON_SIZE / 2}
                color={isComplete ? colors.successForeground : colors.foregroundSecondary}
              />
            }
            rightIsInteractive
            right={
              <View style={{ flexDirection: "row", gap: SPACING.xs }}>
                <IconButton
                  icon="minus"
                  accessibilityLabel={t("rules.pickListBin.decrease", { name: entry.name })}
                  disabled={disabled || entry.found === 0}
                  onPress={() => adjust({ name: entry.name, delta: -1 })}
                />
                <IconButton
                  icon="plus"
                  accessibilityLabel={t("rules.pickListBin.increase", { name: entry.name })}
                  disabled={disabled || isComplete}
                  onPress={() => adjust({ name: entry.name, delta: 1 })}
                />
              </View>
            }
          />
        );
      })}
    </ListGroup>
  );
}
