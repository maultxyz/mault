import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, View } from "react-native";
import { lookingForCardKey, lookingForCardSubtitle, type LookingForCard } from "@magic-vault/shared";
import { IconButton } from "@/components/ui/icon-button";
import { ListGroup } from "@/components/ui/list-group";
import {
  lookingForMatchesQueryOptions,
  lookingForOverviewQueryOptions,
} from "@/features/looking-for/api/looking-for-list";
import { useLookingForChanges } from "@/features/looking-for/api/use-looking-for-changes";
import { TradeCardRow } from "@/features/trade-offers/components/trade-card-row";
import { useActiveOrgId } from "@/hooks/use-org";
import { SPACING } from "@/lib/constants/theme";
import type { LookingForAddResultsProps } from "@/lib/interfaces/looking-for";

export function LookingForAddResults({ cards }: LookingForAddResultsProps) {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const { data: overview } = useQuery(lookingForOverviewQueryOptions(orgId));
  const { data: matches } = useQuery(lookingForMatchesQueryOptions(orgId, cards));
  const changes = useLookingForChanges();
  const [addedKeys, setAddedKeys] = useState<ReadonlySet<string>>(new Set());
  const mostWanted = overview?.mostWanted ?? [];
  const mostWantedKeys = new Set(mostWanted.map(lookingForCardKey));
  const listedKeys = new Set([...mostWanted, ...(matches?.cards ?? [])].map(lookingForCardKey));

  const add = async (card: LookingForCard) => {
    const key = lookingForCardKey(card);
    setAddedKeys((current) => new Set(current).add(key));
    if (await changes.add(card)) {
      AccessibilityInfo.announceForAccessibility(t("lookingFor.picker.added", { name: card.name }));
      return;
    }
    setAddedKeys((current) => new Set([...current].filter((added) => added !== key)));
  };

  return (
    <ListGroup>
      {cards.map((card) => {
        const key = lookingForCardKey(card);
        const isListed = listedKeys.has(key) || addedKeys.has(key);
        const isMostWanted = mostWantedKeys.has(key);
        return (
          <TradeCardRow
            key={key}
            name={card.name}
            subtitle={lookingForCardSubtitle(card)}
            imageUrl={card.imageUrl}
            right={
              <View style={{ flexDirection: "row", gap: SPACING.xs }}>
                <IconButton
                  icon={isMostWanted ? "starFilled" : "star"}
                  variant="plain"
                  selected={isMostWanted}
                  accessibilityLabel={t("lookingFor.manage.markMostWantedNamed", { name: card.name })}
                  onPress={() => changes.toggleMostWanted(card, mostWanted)}
                />
                <IconButton
                  icon={isListed ? "check" : "plus"}
                  disabled={isListed}
                  accessibilityLabel={t(
                    isListed ? "lookingFor.manage.onListNamed" : "lookingFor.manage.addNamed",
                    { name: card.name },
                  )}
                  onPress={() => void add(card)}
                />
              </View>
            }
          />
        );
      })}
    </ListGroup>
  );
}
