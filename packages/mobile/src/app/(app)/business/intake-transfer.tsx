import { zodResolver } from "@hookform/resolvers/zod";
import {
  INTAKE_TRANSFER_NEW_COLLECTION_OPTION,
  intakeTransferSchema,
  type IntakeTransferFormValues,
} from "@magic-vault/shared";
import { useMutation, useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { SelectField } from "@/components/ui/select-field";
import { SwitchRow } from "@/components/ui/switch-row";
import { TextField } from "@/components/ui/text-field";
import { intakeLotQueryOptions, transferIntakeLot } from "@/features/business/api/business";
import { useBusinessAction } from "@/features/business/api/use-business-action";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import { useActiveOrgId } from "@/hooks/use-org";
import { useTheme } from "@/hooks/use-theme";
import { translateFormErrorMessage } from "@/lib/form-validation";
import { privateTitleIcon } from "@/lib/private-title-icon";

export default function TransferIntakeLotScreen() {
  const { guid, afterFinish } = useLocalSearchParams<{ guid: string; afterFinish?: string }>();
  const opensAfterFinish = afterFinish === "1";
  const { t } = useTranslation();
  const colors = useTheme();
  const orgId = useActiveOrgId();
  const { refresh, announce } = useBusinessAction();
  const { setScanTargetGuid } = useScanTarget();
  const [targetSheetOpen, setTargetSheetOpen] = useState(false);
  const lotQuery = useQuery(intakeLotQueryOptions(guid));
  const lot = lotQuery.data;
  const { data: collections = [], isFetched: hasLoadedCollections } = useQuery(collectionsQueryOptions(orgId));
  const isOpenIntake = lot?.status === "open";
  const canChooseOtherGame = isOpenIntake && lot.cardCount === 0;
  const targets = useMemo(
    () =>
      lot
        ? collections.filter(
            (collection) =>
              collection.guid !== lot.collectionGuid &&
              (canChooseOtherGame
                ? collection.game !== null
                : (collection.game?.guid ?? null) === lot.collectionGameGuid),
          )
        : [],
    [canChooseOtherGame, collections, lot],
  );
  const form = useForm<IntakeTransferFormValues>({
    resolver: zodResolver(intakeTransferSchema),
    defaultValues: { targetCollectionGuid: INTAKE_TRANSFER_NEW_COLLECTION_OPTION, newCollectionName: "", deleteSource: true },
  });
  const target = form.watch("targetCollectionGuid");
  const isNew = target === INTAKE_TRANSFER_NEW_COLLECTION_OPTION;

  const loadedLotGuid = useRef<string | null>(null);

  useEffect(() => {
    if (!lot || !hasLoadedCollections || loadedLotGuid.current === lot.guid) return;
    loadedLotGuid.current = lot.guid;
    form.reset({
      targetCollectionGuid: targets[0]?.guid ?? INTAKE_TRANSFER_NEW_COLLECTION_OPTION,
      newCollectionName: "",
      deleteSource: lot.ownsCollection,
    });
  }, [lot, targets, hasLoadedCollections, form]);

  const transfer = useMutation({
    mutationFn: (values: IntakeTransferFormValues) =>
      transferIntakeLot(guid, {
        targetCollectionGuid: isNew ? null : values.targetCollectionGuid,
        newCollectionName: isNew ? values.newCollectionName : null,
        deleteSource: values.deleteSource,
      }),
    onSuccess: (result, values) => {
      if (isOpenIntake) setScanTargetGuid(result.collectionGuid);
      router.back();
      announce(
        result.queuedJob
          ? t("bulkJobs.started")
          : isOpenIntake
            ? t("business.transfer.change.done", {
                name: isNew
                  ? values.newCollectionName
                  : (targets.find(({ guid: targetGuid }) => targetGuid === result.collectionGuid)?.name ?? ""),
              })
            : t("business.transfer.moved", { count: result.moved }),
        "success",
      );
    },
    onSettled: () => void refresh(),
  });
  const submit = form.handleSubmit((values) => transfer.mutate(values));

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader
        title={t(isOpenIntake ? "business.transfer.change.title" : "business.transfer.title")}
        subtitle={
          isOpenIntake
            ? t("business.transfer.change.description")
            : lot
              ? t(opensAfterFinish ? "business.transfer.afterFinishDescription" : "business.transfer.description", {
                  name: lot.collectionName,
                })
              : null
        }
      />
      <PinnedActionsLayout
        actions={
          <>
            <Button
              size="lg"
              label={t(isOpenIntake ? "business.transfer.change.button" : "business.transfer.move")}
              loading={transfer.isPending}
              disabled={!lot}
              onPress={() => void submit()}
            />
            {opensAfterFinish ? (
              <Button
                size="lg"
                variant="ghost"
                label={t("business.transfer.later")}
                disabled={transfer.isPending}
                onPress={() => router.back()}
              />
            ) : null}
          </>
        }
      >
        {lotQuery.isPending ? (
          <FormSkeleton fields={2} />
        ) : !lot ? (
          <QueryErrorState
            title={t("business.buy.loadFailed")}
            error={lotQuery.error}
            onRetry={() => void lotQuery.refetch()}
            isRetrying={lotQuery.isFetching}
          />
        ) : (
          <>
        {transfer.isError ? (
          <Callout
            tone="destructive"
            title={transfer.error instanceof Error ? transfer.error.message : t("business.actionFailed")}
            error={transfer.error}
          />
        ) : null}
        <SelectField
          label={t("business.transfer.target")}
          value={isNew ? t("business.transfer.newCollection") : (targets.find((collection) => collection.guid === target)?.name ?? null)}
          placeholder={t("business.intake.collectionPlaceholder")}
          onPress={() => setTargetSheetOpen(true)}
        />
        {targets.length === 0 ? (
          <AppText size="xs" tone="secondary">
            {t("business.transfer.noTargets")}
          </AppText>
        ) : null}
        {isNew ? (
          <Controller
            control={form.control}
            name="newCollectionName"
            render={({ field, fieldState }) => (
              <TextField
                label={t("business.transfer.newName")}
                placeholder={t("business.transfer.newNamePlaceholder")}
                value={field.value}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                error={fieldState.error ? translateFormErrorMessage(t, fieldState.error.message) : undefined}
              />
            )}
          />
        ) : null}
        {isOpenIntake ? (
          lot.ownsCollection ? (
            <AppText size="xs" tone="secondary">
              {t("business.transfer.change.ownedHint", { name: lot.collectionName })}
            </AppText>
          ) : null
        ) : (
          <Controller
            control={form.control}
            name="deleteSource"
            render={({ field }) => (
              <SwitchRow
                title={t("business.transfer.deleteSource", { name: lot.collectionName })}
                description={t("business.transfer.deleteSourceHint")}
                value={field.value}
                onValueChange={field.onChange}
              />
            )}
          />
        )}
          </>
        )}
      </PinnedActionsLayout>
      <OptionSheet
        visible={targetSheetOpen}
        title={t("business.transfer.target")}
        options={[
          ...targets.map((collection) => ({ value: collection.guid, label: collection.name, titleIcon: privateTitleIcon(collection, t) })),
          { value: INTAKE_TRANSFER_NEW_COLLECTION_OPTION, label: t("business.transfer.newCollection") },
        ]}
        selected={[target]}
        onSelect={(value) => {
          setTargetSheetOpen(false);
          form.setValue("targetCollectionGuid", value, { shouldValidate: true });
        }}
        onClose={() => setTargetSheetOpen(false)}
      />
    </View>
  );
}
