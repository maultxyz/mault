import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  CARD_CONDITIONS,
  CONTROL_CARD_ANY_SET,
  CONTROL_CARD_NOT_FOIL,
  CONTROL_CARD_TOGGLE_VALUES,
  CONTROL_CARD_UNCHANGED,
  type ScannerControlCommandNames,
} from "@magic-vault/shared";
import { cardSetsQueryOptions } from "@/features/cards/api/card-sets";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { binSetsQueryOptions } from "@/features/devices/api/devices";
import { useActiveOrgId } from "@/hooks/use-org";
import type { ControlCardOptionFieldName } from "@/lib/interfaces/control-cards";
import type { OptionItem } from "@/lib/interfaces/ui";

export function useControlCardOptions(collectionGuid: string) {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const collectionsQuery = useQuery(collectionsQueryOptions(orgId));
  const presetsQuery = useQuery(binSetsQueryOptions(orgId));
  const collections = collectionsQuery.data ?? [];
  const presets = presetsQuery.data ?? [];
  const targetCollection =
    collections.find((collection) => collection.guid === collectionGuid) ??
    collections.find((collection) => collection.isActive) ??
    null;
  const targetGameGuid = targetCollection?.game?.guid ?? null;
  const cardSets = useQuery(cardSetsQueryOptions(targetCollection?.guid ?? null)).data ?? [];
  const gameFoilTypes = targetCollection?.game?.foilTypes;
  const foilTypes = gameFoilTypes?.length ? gameFoilTypes : [t("controlCards.form.anyFoil")];
  const unchanged: OptionItem = { value: CONTROL_CARD_UNCHANGED, label: t("controlCards.form.unchanged") };
  const toggleOptions = CONTROL_CARD_TOGGLE_VALUES.map((value) => ({ value, label: t(`controlCards.form.toggle.${value}`) }));

  const options: Record<ControlCardOptionFieldName, OptionItem[]> = {
    collectionGuid: [unchanged, ...collections.map(({ guid, name }) => ({ value: guid, label: name }))],
    presetGuid: [
      unchanged,
      ...presets
        .filter((preset) => (preset.game?.guid ?? null) === targetGameGuid)
        .map(({ guid, name }) => ({ value: guid, label: name })),
    ],
    forcedFoilType: [
      unchanged,
      { value: CONTROL_CARD_NOT_FOIL, label: t("scan.options.notFoil") },
      ...foilTypes.map((foilType) => ({ value: foilType, label: foilType })),
    ],
    forcedSetCode: [
      unchanged,
      { value: CONTROL_CARD_ANY_SET, label: t("scan.options.anySet") },
      ...cardSets.map(({ code, name }) => ({ value: code, label: `${name} (${code.toUpperCase()})` })),
    ],
    condition: [
      unchanged,
      ...CARD_CONDITIONS.map((condition) => ({ value: condition, label: t(`cardDetail.conditions.${condition}`) })),
    ],
    autoFeed: toggleOptions,
    allowDuplicates: toggleOptions,
  };
  const names: ScannerControlCommandNames = {
    collectionName: (guid) => collections.find((collection) => collection.guid === guid)?.name ?? guid,
    presetName: (guid) => presets.find((preset) => preset.guid === guid)?.name ?? guid,
    setName: (setCode) => cardSets.find((cardSet) => cardSet.code === setCode)?.name ?? setCode.toUpperCase(),
    conditionName: (condition) => t(`cardDetail.conditions.${condition}`),
  };
  const failedQuery = [collectionsQuery, presetsQuery].find((query) => query.isError && !query.data) ?? null;
  return {
    options,
    names,
    isLoading: collectionsQuery.isPending || presetsQuery.isPending,
    failedQuery,
    presets,
  };
}
