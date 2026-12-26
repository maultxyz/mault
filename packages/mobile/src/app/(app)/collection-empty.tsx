import { zodResolver } from "@hookform/resolvers/zod";
import {
  EMPTY_BIN_NEW_LOCATION,
  emptyBinLocationSchema,
  lastUsedLocationGuid,
  type EmptyBinLocationFormValues,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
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
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { useEmptyCollections } from "@/features/collections/api/use-empty-collections";
import { billingQueryOptions } from "@/features/org/api/billing";
import { storageLocationsQueryOptions } from "@/features/storage/api/storage";
import { storageSaveErrorMessage } from "@/features/storage/lib/storage-save-error";
import { useActiveOrgId } from "@/hooks/use-org";
import { useTheme } from "@/hooks/use-theme";
import {
  COLLECTION_EMPTY_BULK_KEYWORD,
  COLLECTION_EMPTY_GUIDS_SEPARATOR,
  COLLECTION_EMPTY_MODES,
} from "@/lib/constants/collections";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { CollectionEmptyMode } from "@/lib/interfaces/collections";
import { privateTitleIcon } from "@/lib/private-title-icon";
import { matchesTypedConfirmation } from "@/lib/typed-confirmation";

export default function EmptyCollectionScreen() {
  const { guids } = useLocalSearchParams<{ guids: string }>();
  const { t } = useTranslation();
  const colors = useTheme();
  const orgId = useActiveOrgId();
  const collectionGuids = useMemo(
    () => (guids ?? "").split(COLLECTION_EMPTY_GUIDS_SEPARATOR).filter(Boolean),
    [guids],
  );
  const collections = useQuery(collectionsQueryOptions(orgId));
  const billing = useQuery(billingQueryOptions(orgId));
  const canUseStorage = !!billing.data && billing.data.storage !== false;
  const locations = useQuery(storageLocationsQueryOptions(orgId, canUseStorage));
  const [chosenMode, setChosenMode] = useState<CollectionEmptyMode>("move");
  const mode: CollectionEmptyMode = canUseStorage ? chosenMode : "delete";
  const [isLocationSheetOpen, setIsLocationSheetOpen] = useState(false);
  const [typedText, setTypedText] = useState("");

  const defaultValues = useMemo<EmptyBinLocationFormValues | undefined>(
    () =>
      locations.data
        ? {
            locationGuid:
              lastUsedLocationGuid(locations.data) ?? (locations.data.length > 0 ? "" : EMPTY_BIN_NEW_LOCATION),
            newName: "",
          }
        : undefined,
    [locations.data],
  );
  const form = useForm<EmptyBinLocationFormValues>({
    resolver: zodResolver(emptyBinLocationSchema),
    defaultValues: { locationGuid: "", newName: "" },
    values: defaultValues,
    resetOptions: { keepDirtyValues: true },
  });
  const locationGuid = form.watch("locationGuid");
  const { moveCards, deleteCards } = useEmptyCollections(collectionGuids, (guid) =>
    form.setValue("locationGuid", guid, { shouldDirty: true }),
  );
  const isBusy = moveCards.isPending || deleteCards.isPending;

  const soleCollectionName =
    collectionGuids.length === 1
      ? collections.data?.find((collection) => collection.guid === collectionGuids[0])?.name
      : undefined;
  const expectedText = soleCollectionName ?? COLLECTION_EMPTY_BULK_KEYWORD;
  const title = soleCollectionName
    ? t("collections.emptyChoice.title", { name: soleCollectionName })
    : t("collections.bulk.emptyTitle", { count: collectionGuids.length });
  const locationLabel =
    locationGuid === EMPTY_BIN_NEW_LOCATION
      ? t("storage.newLocation")
      : (locations.data?.find((location) => location.guid === locationGuid)?.name ?? null);
  const isLoading = billing.isPending || collections.isPending || (canUseStorage && locations.isPending);
  const hasLoadFailed = !billing.data || !collections.data || (mode === "move" && !locations.data);

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader title={title} />
      <PinnedActionsLayout
        actions={
          isLoading || hasLoadFailed ? null : mode === "move" ? (
            <Button
              size="lg"
              icon="storage"
              label={t("collections.emptyChoice.confirm")}
              loading={moveCards.isPending}
              disabled={isBusy}
              onPress={form.handleSubmit((values) => moveCards.mutate(values))}
            />
          ) : (
            <Button
              size="lg"
              variant="destructive"
              icon="trash"
              label={t("collections.emptyChoice.delete")}
              loading={deleteCards.isPending}
              disabled={isBusy || !matchesTypedConfirmation(typedText, expectedText)}
              onPress={() => deleteCards.mutate()}
            />
          )
        }
      >
        {isLoading ? (
          <FormSkeleton fields={2} />
        ) : (
          <>
            {canUseStorage ? (
              <SegmentedControl<CollectionEmptyMode>
                options={COLLECTION_EMPTY_MODES.map((value) => ({
                  value,
                  label: t(`collections.emptyChoice.modes.${value}`),
                }))}
                value={mode}
                onChange={(next) => {
                  if (!isBusy) setChosenMode(next);
                }}
              />
            ) : (
              <AppText size="sm" tone="secondary">
                {t("collections.emptyChoice.lockedDescription")}
              </AppText>
            )}
            {hasLoadFailed ? (
              <QueryErrorState
                error={locations.error ?? collections.error ?? billing.error}
                onRetry={() => void Promise.all([billing.refetch(), collections.refetch(), locations.refetch()])}
                isRetrying={locations.isFetching || collections.isFetching || billing.isFetching}
              />
            ) : mode === "move" ? (
              <>
                <AppText size="sm" tone="secondary">
                  {t("collections.emptyChoice.description")}
                </AppText>
                {moveCards.isError ? (
                  <Callout
                    tone="destructive"
                    title={
                      locationGuid === EMPTY_BIN_NEW_LOCATION
                        ? storageSaveErrorMessage(moveCards.error, t)
                        : t("collections.emptyFailed")
                    }
                    error={locationGuid === EMPTY_BIN_NEW_LOCATION ? undefined : moveCards.error}
                  />
                ) : null}
                <Controller
                  control={form.control}
                  name="locationGuid"
                  render={({ fieldState }) => (
                    <SelectField
                      label={t("collections.emptyChoice.locationLabel")}
                      value={locationLabel}
                      placeholder={t("collections.emptyChoice.placeholder")}
                      disabled={isBusy}
                      error={translateFormErrorMessage(t, fieldState.error?.message)}
                      onPress={() => setIsLocationSheetOpen(true)}
                    />
                  )}
                />
                {locationGuid === EMPTY_BIN_NEW_LOCATION ? (
                  <Controller
                    control={form.control}
                    name="newName"
                    render={({ field, fieldState }) => (
                      <TextField
                        label={t("collections.emptyChoice.newBoxName")}
                        value={field.value}
                        onBlur={field.onBlur}
                        onChangeText={field.onChange}
                        editable={!isBusy}
                        returnKeyType="done"
                        error={translateFormErrorMessage(t, fieldState.error?.message)}
                      />
                    )}
                  />
                ) : null}
              </>
            ) : (
              <>
                <Callout
                  tone="warning"
                  title={
                    soleCollectionName
                      ? t("collections.emptyDescription", { name: soleCollectionName })
                      : t("collections.bulk.emptyDescription")
                  }
                />
                {deleteCards.isError ? (
                  <Callout tone="destructive" title={t("collections.emptyFailed")} error={deleteCards.error} />
                ) : null}
                <TextField
                  label={t("collections.emptyChoice.typeToConfirm", { text: expectedText })}
                  placeholder={expectedText}
                  value={typedText}
                  onChangeText={setTypedText}
                  editable={!isBusy}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="off"
                  returnKeyType="done"
                />
              </>
            )}
          </>
        )}
      </PinnedActionsLayout>
      <OptionSheet
        visible={isLocationSheetOpen}
        title={t("collections.emptyChoice.locationLabel")}
        options={[
          { value: EMPTY_BIN_NEW_LOCATION, label: t("storage.newLocation") },
          ...(locations.data ?? []).map((location) => ({
            value: location.guid,
            label: location.name,
            titleIcon: privateTitleIcon(location, t),
          })),
        ]}
        selected={[locationGuid]}
        searchPlaceholder={t("storage.searchLocations")}
        onSelect={(value) => {
          form.setValue("locationGuid", value, { shouldDirty: true, shouldValidate: true });
          setIsLocationSheetOpen(false);
        }}
        onClose={() => setIsLocationSheetOpen(false)}
      />
    </View>
  );
}
