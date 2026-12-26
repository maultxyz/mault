import {
  binsWithChangedPriority,
  binsWithCheckedFirstMove,
  checkedFirstBins,
  type BinConfig,
  type CheckFirstMoveDirection,
} from "@magic-vault/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router, useNavigation, usePreventRemove } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Alert, ScrollView, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { SaveBar } from "@/components/ui/save-bar";
import { useToast } from "@/components/ui/toast-provider";
import { saveBinConfig } from "@/features/rules/api/bin-sets";
import { useRulesData } from "@/features/rules/api/use-rules-data";
import { binSaveInputWithRules } from "@/features/rules/lib/bin-rule-transfer";
import { summarizeRulesPlainly } from "@/features/rules/lib/rules";
import { useTheme } from "@/hooks/use-theme";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";

export default function CheckOrderScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const data = useRulesData();
  const { activeSet, bins: savedBins, binFieldDefinitions, gameGuid } = data;
  const [draftBins, setDraftBins] = useState<BinConfig[] | null>(null);
  const bins = draftBins ?? savedBins;
  const orderedBins = checkedFirstBins(bins);
  const changedBins = binsWithChangedPriority(savedBins, bins);
  const isDirty = changedBins.length > 0;
  const binLabel = (bin: BinConfig) =>
    bin.isCatchAll
      ? t("rules.checkOrder.catchAllRules", { number: bin.binNumber })
      : t("rules.bin", { number: bin.binNumber });

  const save = useMutation({
    mutationFn: async () => {
      for (const bin of changedBins) await saveBinConfig(binSaveInputWithRules(bin, bin.rules, gameGuid));
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["bin-sets"] });
      setDraftBins(null);
      showToast({ message: t("rules.checkOrder.saved"), tone: "success" });
    },
    onError: () => queryClient.invalidateQueries({ queryKey: ["bin-sets"] }),
  });

  usePreventRemove(isDirty && !save.isPending, ({ data: removal }) => {
    Alert.alert(t("common.discardTitle"), t("common.discardDescription"), [
      { text: t("common.keepEditing"), style: "cancel" },
      { text: t("common.discard"), style: "destructive", onPress: () => navigation.dispatch(removal.action) },
    ]);
  });

  const move = (bin: BinConfig, direction: CheckFirstMoveDirection) => {
    const next = binsWithCheckedFirstMove(bins, bin.binNumber, direction);
    setDraftBins(next);
    AccessibilityInfo.announceForAccessibility(
      t("rules.checkOrder.moved", {
        bin: binLabel(bin),
        position: checkedFirstBins(next).findIndex((candidate) => candidate.binNumber === bin.binNumber) + 1,
        count: orderedBins.length,
      }),
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader title={t("rules.checkOrder.title")} subtitle={activeSet?.name} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: SCREEN_GUTTER, paddingBottom: SPACING.xxl * 2, gap: SPACING.lg }}>
        {data.isPending ? (
          <ListSkeleton rows={3} hasSubtitle />
        ) : data.isError && !activeSet ? (
          <QueryErrorState
            title={t("rules.loadFailed")}
            onRetry={() => void data.refetch()}
            isRetrying={data.isRefetching}
          />
        ) : orderedBins.length < 2 || !activeSet?.isActive ? (
          <EmptyState icon="rules" title={t("rules.checkOrder.title")} description={t("rules.checkOrder.empty")} />
        ) : (
          <>
            <AppText size="sm" tone="secondary">
              {t("rules.checkOrder.hint")}
            </AppText>
            <ListGroup>
              {orderedBins.map((bin, index) => (
                <ListRow
                  key={bin.binNumber}
                  title={`${index + 1}. ${binLabel(bin)}`}
                  subtitle={summarizeRulesPlainly(bin.rules, binFieldDefinitions, t)}
                  subtitleNumberOfLines={0}
                  rightIsInteractive
                  right={
                    <View style={{ flexDirection: "row", gap: SPACING.xs }}>
                      <IconButton
                        icon="arrowUp"
                        accessibilityLabel={t("rules.checkOrder.earlier", { bin: binLabel(bin) })}
                        disabled={index === 0 || save.isPending}
                        onPress={() => move(bin, "earlier")}
                      />
                      <IconButton
                        icon="arrowDown"
                        accessibilityLabel={t("rules.checkOrder.later", { bin: binLabel(bin) })}
                        disabled={index === orderedBins.length - 1 || save.isPending}
                        onPress={() => move(bin, "later")}
                      />
                    </View>
                  }
                />
              ))}
            </ListGroup>
          </>
        )}
      </ScrollView>
      <SaveBar
        visible={isDirty}
        saving={save.isPending}
        onSave={() => save.mutate()}
        onDiscard={() => {
          save.reset();
          setDraftBins(null);
        }}
        errorMessage={save.isError ? t("rules.checkOrder.failed") : undefined}
      />
    </View>
  );
}
