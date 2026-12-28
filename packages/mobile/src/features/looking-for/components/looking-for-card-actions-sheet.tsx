import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { lookingForCardKey, lookingForCardSubtitle, mostWantedCardsAfterToggle } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { Sheet } from "@/components/ui/sheet";
import { moveListItem } from "@/features/org-profile/lib/move-list-item";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { LookingForCardActionsSheetProps } from "@/lib/interfaces/looking-for";

export function LookingForCardActionsSheet({
  card,
  mostWanted,
  onChangeMostWanted,
  onRemove,
  onClose,
}: LookingForCardActionsSheetProps) {
  const { t } = useTranslation();
  const index = card
    ? mostWanted.findIndex((listed) => lookingForCardKey(listed) === lookingForCardKey(card))
    : -1;
  const isMostWanted = index >= 0;
  const runAndClose = (action: () => void) => () => {
    onClose();
    action();
  };

  return (
    <Sheet visible={card !== null} onClose={onClose} title={card?.name ?? ""}>
      {card ? (
        <View style={{ paddingHorizontal: SCREEN_GUTTER, gap: SPACING.md }}>
          <AppText tone="secondary">{lookingForCardSubtitle(card)}</AppText>
          <ListGroup>
            <ListRow
              icon={isMostWanted ? "starFilled" : "star"}
              title={t(isMostWanted ? "lookingFor.manage.unmarkMostWanted" : "lookingFor.manage.markMostWanted")}
              onPress={runAndClose(() => onChangeMostWanted(mostWantedCardsAfterToggle(mostWanted, card)))}
            />
            {isMostWanted && index > 0 ? (
              <ListRow
                icon="arrowLeft"
                title={t("lookingFor.manage.moveEarlier")}
                onPress={runAndClose(() => onChangeMostWanted(moveListItem(mostWanted, index, index - 1)))}
              />
            ) : null}
            {isMostWanted && index < mostWanted.length - 1 ? (
              <ListRow
                icon="arrowRight"
                title={t("lookingFor.manage.moveLater")}
                onPress={runAndClose(() => onChangeMostWanted(moveListItem(mostWanted, index, index + 1)))}
              />
            ) : null}
            <ListRow
              icon="trash"
              tone="destructive"
              title={t("lookingFor.trade.remove")}
              onPress={runAndClose(() => onRemove(card))}
            />
          </ListGroup>
        </View>
      ) : null}
    </Sheet>
  );
}
