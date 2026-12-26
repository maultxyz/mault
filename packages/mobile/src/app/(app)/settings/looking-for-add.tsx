import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import {
  LOOKING_FOR_CARDS_MAX,
  lookingForCardKey,
  lookingForCardSubtitle,
  type LookingForCard,
} from "@magic-vault/shared";
import { CardRow } from "@/components/cards/card-row";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { PageHeader } from "@/components/ui/page-header";
import { Screen } from "@/components/ui/screen";
import { useToast } from "@/components/ui/toast-provider";
import { useLookingForPick } from "@/features/looking-for/api/use-looking-for-pick";
import { LookingForCatalogSearch } from "@/features/looking-for/components/looking-for-catalog-search";
import { toggleLookingForCard } from "@/features/looking-for/lib/looking-for-pick";

export default function LookingForCardPickerScreen() {
  const { t } = useTranslation();
  const pick = useLookingForPick();
  const { showToast } = useToast();
  const pickedKeys = new Set(pick.cards.map(lookingForCardKey));
  const isFull = pick.cards.length >= LOOKING_FOR_CARDS_MAX;

  const toggle = (card: LookingForCard) => {
    const isPicked = pickedKeys.has(lookingForCardKey(card));
    if (!isPicked && isFull) {
      const limitMessage = t("lookingFor.picker.limitReached", { max: LOOKING_FOR_CARDS_MAX });
      AccessibilityInfo.announceForAccessibility(limitMessage);
      showToast({ message: limitMessage });
      return;
    }
    toggleLookingForCard(card);
    AccessibilityInfo.announceForAccessibility(
      t(isPicked ? "lookingFor.picker.removed" : "lookingFor.picker.added", { name: card.name }),
    );
  };

  return (
    <Screen
      header={
        <PageHeader
          title={t("lookingFor.picker.title")}
          subtitle={t("lookingFor.cards.count", { selected: pick.cards.length, max: LOOKING_FOR_CARDS_MAX })}
          onBack={() => router.back()}
        />
      }
      footer={<Button size="lg" label={t("common.done")} onPress={() => router.back()} />}
    >
      <LookingForCatalogSearch
        notice={
          isFull ? (
            <Callout tone="info" title={t("lookingFor.picker.limitReached", { max: LOOKING_FOR_CARDS_MAX })} />
          ) : null
        }
        renderCards={(cards) => (
          <ListGroup>
            {cards.map((card) => (
              <CardRow
                key={lookingForCardKey(card)}
                name={card.name}
                subtitle={lookingForCardSubtitle(card)}
                imageUrl={card.imageUrl}
                checked={pickedKeys.has(lookingForCardKey(card))}
                onPress={() => toggle(card)}
              />
            ))}
          </ListGroup>
        )}
      />
    </Screen>
  );
}
