import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import {
  DEFAULT_CARD_CONDITION,
  raspberryPiRunFormSchema,
  type RaspberryPiRunFormValues,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { useConditionGrades } from "@/hooks/use-condition-grades";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { SelectField } from "@/components/ui/select-field";
import { SwitchRow } from "@/components/ui/switch-row";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { useRaspberryPiHub } from "@/features/raspberry-pis/api/use-raspberry-pi-hub";
import { useRaspberryPiScan } from "@/features/raspberry-pis/api/use-raspberry-pis";
import { useActiveOrgId } from "@/hooks/use-org";
import { useTheme } from "@/hooks/use-theme";
import { SPACING } from "@/lib/constants/theme";
import { translateFormErrorMessage } from "@/lib/form-validation";
import { privateTitleIcon } from "@/lib/private-title-icon";

export default function RaspberryPiRunScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const { hostGuid = "" } = useLocalSearchParams<{ hostGuid: string }>();
  const hub = useRaspberryPiHub();
  const host = hub.entries.find((entry) => entry.host.guid === hostGuid)?.host ?? null;
  const { data: collections = [] } = useQuery(collectionsQueryOptions(useActiveOrgId()));
  const scan = useRaspberryPiScan(hostGuid);
  const [sheet, setSheet] = useState<"collection" | "condition" | null>(null);
  const defaultCollectionGuid =
    collections.find((collection) => collection.guid === host?.scanState?.collectionGuid)?.guid ??
    collections[0]?.guid ??
    "";
  const form = useForm<RaspberryPiRunFormValues>({
    resolver: zodResolver(raspberryPiRunFormSchema),
    values: { collectionGuid: defaultCollectionGuid, condition: DEFAULT_CARD_CONDITION, cardmarketCondition: null, autoFeed: true },
    resetOptions: { keepDirtyValues: true },
  });
  const collectionGuid = form.watch("collectionGuid");
  const condition = form.watch("condition");
  const cardmarketCondition = form.watch("cardmarketCondition");
  const conditionGrades = useConditionGrades();
  const conditionGrade = conditionGrades.gradeOf({ condition, cardmarketCondition });
  const collectionError = form.formState.errors.collectionGuid?.message;
  const selectedCollection = collections.find((collection) => collection.guid === collectionGuid) ?? null;

  const start = form.handleSubmit(({ cardmarketCondition: chosenCardmarketCondition, ...values }) =>
    scan.mutate(
      {
        kind: "start",
        body: chosenCardmarketCondition ? { ...values, cardmarketCondition: chosenCardmarketCondition } : values,
      },
      { onSuccess: () => router.back() },
    ),
  );

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader
        title={t("machines.hub.run.title", { name: host?.name ?? "" })}
        subtitle={t("machines.hub.run.description")}
      />
      <PinnedActionsLayout
        actions={
          <Button
            size="lg"
            icon="play"
            label={t("machines.hub.run.start")}
            loading={scan.isPending}
            disabled={!host?.connected}
            onPress={start}
          />
        }
      >
        {host && !host.connected ? <Callout tone="warning" title={t("machines.hub.offlineHint")} /> : null}
        <View style={{ gap: SPACING.xs }}>
          <SelectField
            label={t("machines.hub.run.collectionLabel")}
            value={selectedCollection?.name ?? null}
            placeholder={t("machines.hub.run.collectionPlaceholder")}
            onPress={() => setSheet("collection")}
            error={collectionError ? translateFormErrorMessage(t, collectionError) : null}
          />
          <AppText size="xs" tone="secondary">
            {t("machines.hub.run.collectionDescription")}
          </AppText>
        </View>
        <SelectField
          label={t("machines.hub.run.conditionLabel")}
          value={conditionGrades.labelOfGrade(conditionGrade)}
          placeholder={conditionGrades.labelOfGrade(DEFAULT_CARD_CONDITION)}
          onPress={() => setSheet("condition")}
        />
        <Controller
          control={form.control}
          name="autoFeed"
          render={({ field }) => (
            <SwitchRow title={t("machines.hub.run.autoFeedLabel")} value={field.value} onValueChange={field.onChange} />
          )}
        />
      </PinnedActionsLayout>
      <OptionSheet
        visible={sheet === "collection"}
        title={t("machines.hub.run.collectionLabel")}
        options={collections.map((collection) => ({ value: collection.guid, label: collection.name, titleIcon: privateTitleIcon(collection, t) }))}
        selected={collectionGuid ? [collectionGuid] : []}
        onSelect={(value) => {
          form.setValue("collectionGuid", value, { shouldDirty: true, shouldValidate: true });
          setSheet(null);
        }}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === "condition"}
        title={t("machines.hub.run.conditionLabel")}
        options={conditionGrades.choices.map((choice) => ({ value: choice.value, label: choice.label }))}
        selected={[conditionGrade]}
        onSelect={(value) => {
          const fields = conditionGrades.fieldsOfGrade(value);
          if (fields) {
            form.setValue("condition", fields.condition, { shouldDirty: true });
            form.setValue("cardmarketCondition", fields.cardmarketCondition, { shouldDirty: true });
          }
          setSheet(null);
        }}
        onClose={() => setSheet(null)}
      />
    </View>
  );
}
