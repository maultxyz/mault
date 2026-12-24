import { useGameRuleFieldDefinitions } from "@/features/bins/api/use-game-rule-field-definitions";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import type { RuleFieldScope } from "@/lib/interfaces/bins";
import { BULK_MOVE_RULES_FLAG } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

export function useMoveRuleScope(
  sourceCollectionGuids: string | string[] | undefined,
): RuleFieldScope | null {
  const usesMoveRules = useFeatureFlag(BULK_MOVE_RULES_FLAG);
  const { data: collections = [] } = useQuery({
    ...collectionsQueryOptions,
    enabled: usesMoveRules,
  });
  const sourceGuidsKey = [sourceCollectionGuids ?? []].flat().sort().join(",");
  const sources = useMemo(() => {
    const sourceGuids = new Set(sourceGuidsKey.split(","));
    return collections.filter((collection) => sourceGuids.has(collection.guid));
  }, [collections, sourceGuidsKey]);
  const game = sources[0]?.game ?? null;
  const hasSingleGame =
    !!game && sources.every((source) => source.game?.guid === game.guid);
  const cardLanguage =
    sources.find((source) => source.lang !== "en")?.lang ?? sources[0]?.lang;
  const fieldDefinitions = useGameRuleFieldDefinitions({ game });

  return useMemo(
    () =>
      usesMoveRules && hasSingleGame ? { fieldDefinitions, cardLanguage } : null,
    [usesMoveRules, hasSingleGame, fieldDefinitions, cardLanguage],
  );
}
