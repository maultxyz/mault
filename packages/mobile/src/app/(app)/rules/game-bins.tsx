import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useNavigation, usePreventRemove } from "expo-router";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Alert, ScrollView, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { SaveBar } from "@/components/ui/save-bar";
import { binSetsQueryOptions } from "@/features/devices/api/devices";
import { gamesQueryOptions } from "@/features/games/api/games";
import { saveGameBins } from "@/features/rules/api/save-game-bins";
import { useRulesData } from "@/features/rules/api/use-rules-data";
import { gameBinChoiceOf, gameBinsSchema, withSingleCatchAll } from "@/features/rules/lib/game-bins";
import { useActiveOrgId } from "@/hooks/use-org";
import { useTheme } from "@/hooks/use-theme";
import { GAME_BIN_CATCH_ALL_CHOICE, GAME_BIN_NOT_USED_CHOICE } from "@/lib/constants/rules";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { GameBinsFormValues } from "@/lib/interfaces/forms";

export default function GameBinsScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const { activeSet, bins, isPending, isError, isRefetching, refetch } = useRulesData();
  const { data: games = [] } = useQuery(gamesQueryOptions);
  const activeGames = useMemo(() => games.filter((game) => game.isActive), [games]);
  const [pickerBinNumber, setPickerBinNumber] = useState<number | null>(null);
  const serverValues = useMemo<GameBinsFormValues | undefined>(
    () =>
      activeSet ? { bins: bins.map((bin) => ({ binNumber: bin.binNumber, choice: gameBinChoiceOf(bin) })) } : undefined,
    [activeSet, bins],
  );
  const form = useForm<GameBinsFormValues>({
    resolver: zodResolver(gameBinsSchema),
    values: serverValues,
    resetOptions: { keepDirtyValues: true },
  });
  const { isDirty } = form.formState;
  const draftBins = form.watch("bins") ?? [];
  const editable = !!activeSet?.isActive;
  const choiceLabel = (choice: string) =>
    choice === GAME_BIN_CATCH_ALL_CHOICE
      ? t("rules.gameBins.catchAll")
      : choice === GAME_BIN_NOT_USED_CHOICE
        ? t("rules.gameBins.notUsed")
        : (games.find((game) => game.key === choice)?.name ?? choice);
  const options = [
    { value: GAME_BIN_CATCH_ALL_CHOICE, label: t("rules.gameBins.catchAll") },
    { value: GAME_BIN_NOT_USED_CHOICE, label: t("rules.gameBins.notUsed") },
    ...activeGames.map((game) => ({ value: game.key, label: game.name })),
  ];
  const hasCatchAll = draftBins.some((bin) => bin.choice === GAME_BIN_CATCH_ALL_CHOICE);
  const hasGame = draftBins.some(
    (bin) => bin.choice !== GAME_BIN_CATCH_ALL_CHOICE && bin.choice !== GAME_BIN_NOT_USED_CHOICE,
  );
  const pickerChoice = draftBins.find((bin) => bin.binNumber === pickerBinNumber)?.choice;

  const save = useMutation({
    mutationFn: (values: GameBinsFormValues) =>
      activeSet ? saveGameBins(activeSet, bins, values) : Promise.resolve(null),
    onSuccess: async (next, values) => {
      if (next) queryClient.setQueryData(binSetsQueryOptions(orgId).queryKey, next);
      form.reset(values);
      await queryClient.invalidateQueries({ queryKey: ["bin-sets"] });
    },
  });

  usePreventRemove(isDirty && !save.isPending, ({ data }) => {
    Alert.alert(t("common.discardTitle"), t("common.discardDescription"), [
      { text: t("common.keepEditing"), style: "cancel" },
      { text: t("common.discard"), style: "destructive", onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader title={t("rules.gameBins.title")} subtitle={activeSet?.name} onBack={() => router.back()} />
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: SCREEN_GUTTER,
          paddingTop: SCREEN_GUTTER,
          paddingBottom: SPACING.xxl * 2,
          gap: SPACING.lg,
        }}
      >
        {isError && !activeSet ? (
          <QueryErrorState title={t("rules.loadFailed")} onRetry={() => void refetch()} isRetrying={isRefetching} />
        ) : isPending ? (
          <ListSkeleton rows={6} leading="none" />
        ) : (
          <>
            <AppText size="sm" tone="secondary">
              {t("rules.gameBins.description")}
            </AppText>
            {!editable ? (
              <Callout tone="info" title={t("rules.noActiveTitle")} description={t("rules.noActiveDescription")} />
            ) : null}
            {!hasGame ? <Callout tone="warning" title={t("rules.gameBins.noGames")} /> : null}
            {!hasCatchAll ? <Callout tone="warning" title={t("rules.gameBins.noCatchAll")} /> : null}
            <ListGroup>
              {draftBins.map((bin) => (
                <ListRow
                  key={bin.binNumber}
                  title={t("rules.bin", { number: bin.binNumber })}
                  subtitle={bin.choice === GAME_BIN_CATCH_ALL_CHOICE ? t("rules.gameBins.catchAllDescription") : undefined}
                  subtitleNumberOfLines={0}
                  value={choiceLabel(bin.choice)}
                  disabled={!editable}
                  onPress={() => setPickerBinNumber(bin.binNumber)}
                />
              ))}
            </ListGroup>
          </>
        )}
      </ScrollView>
      <OptionSheet
        visible={pickerBinNumber !== null}
        title={pickerBinNumber !== null ? t("rules.bin", { number: pickerBinNumber }) : t("rules.gameBins.title")}
        options={options}
        selected={pickerChoice ? [pickerChoice] : []}
        onSelect={(choice) => {
          if (pickerBinNumber !== null) {
            form.setValue("bins", withSingleCatchAll(form.getValues("bins"), pickerBinNumber, choice), {
              shouldDirty: true,
            });
          }
          setPickerBinNumber(null);
        }}
        onClose={() => setPickerBinNumber(null)}
      />
      <SaveBar
        visible={isDirty && editable}
        saving={save.isPending}
        onSave={form.handleSubmit((values) => save.mutate(values))}
        onDiscard={() => form.reset()}
        errorMessage={save.isError ? t("rules.gameBins.saveFailed") : undefined}
      />
    </View>
  );
}
