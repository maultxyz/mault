import { cardSearchResultLabel } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SectionHeader } from "@/components/ui/section-header";
import { SPACING } from "@/lib/constants/theme";
import type { QuickAddLogProps } from "@/lib/interfaces/cards";

export function QuickAddLog({ entries, onUndo }: QuickAddLogProps) {
  const { t } = useTranslation();
  return (
    <View style={{ gap: SPACING.sm }}>
      <SectionHeader title={t("quickAdd.logTitle")} />
      <ListGroup>
        {entries.map((entry) => (
          <ListRow
            key={entry.id}
            title={`${entry.quantity}x ${entry.card.name}`}
            subtitle={[
              entry.status === "added" ? null : t(`quickAdd.status.${entry.status}`),
              entry.card.setName,
              cardSearchResultLabel(entry.card),
              entry.isFoil ? t("quickAdd.foil") : null,
            ]
              .filter(Boolean)
              .join(" · ")}
            rightIsInteractive
            right={
              entry.status === "added" || entry.status === "undoing" ? (
                <Button
                  size="sm"
                  variant="secondary"
                  label={t("quickAdd.undo")}
                  accessibilityLabel={t("quickAdd.undoLabel", { count: entry.quantity, name: entry.card.name })}
                  loading={entry.status === "undoing"}
                  onPress={() => onUndo(entry)}
                />
              ) : undefined
            }
          />
        ))}
      </ListGroup>
    </View>
  );
}
