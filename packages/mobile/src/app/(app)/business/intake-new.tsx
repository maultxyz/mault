import { zodResolver } from "@hookform/resolvers/zod";
import {
  BUY_SOURCE_TYPES,
  buyStartSchema,
  type BuySourceType,
  type BuyStartFormValues,
  type BuyStartRequest,
} from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { CollapsibleSection } from "@/components/ui/collapsible-section";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { createIntakeLot } from "@/features/business/api/business";
import { useBusinessWorkflowEnabled } from "@/features/business/api/use-business-workflow-enabled";
import { IntakeCollectionField } from "@/features/business/components/intake-collection-field";
import { readBuyStartDefaults, saveBuyStartDefaults } from "@/features/business/lib/buy-start-defaults";
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import { listenForCreatedCollection } from "@/features/collections/lib/created-collection-listener";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useScanPile } from "@/features/scanner/api/use-scan-pile";
import { useScanPileFiling } from "@/features/scanner/api/use-scan-pile-filing";
import { storageLocationsQueryOptions } from "@/features/storage/api/storage";
import { useToast } from "@/components/ui/toast-provider";
import { useActiveOrgId } from "@/hooks/use-org";
import { useTheme } from "@/hooks/use-theme";
import {
  BUSINESS_INTAKE_QUERY_KEY,
  BUY_NO_STORAGE_LOCATION_OPTION,
  BUY_START_DEFAULT_VALUES,
} from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import { translateFormErrorMessage } from "@/lib/form-validation";
import { privateTitleIcon } from "@/lib/private-title-icon";

export default function StartBuyScreen() {
  const { collectionGuid: requestedCollectionGuid } = useLocalSearchParams<{ collectionGuid?: string }>();
  const { t } = useTranslation();
  const colors = useTheme();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const { collection: scanTargetCollection, collections, setScanTargetGuid } = useScanTarget();
  const { data: billing } = useQuery(billingQueryOptions(orgId));
  const canStore = !!billing && billing.storage !== false;
  const { data: storageLocations = [] } = useQuery(storageLocationsQueryOptions(orgId, canStore));
  const [sheet, setSheet] = useState<"collection" | "location" | null>(null);
  const { showToast } = useToast();
  const pile = useScanPile();
  const pileFiling = useScanPileFiling(pile);
  const asksAboutScanPile =
    billing?.featureFlags?.intakeScanPileChoice === true && pile.isEnabled && pile.cards.length > 0;
  const form = useForm<BuyStartFormValues>({
    resolver: zodResolver(buyStartSchema),
    defaultValues: BUY_START_DEFAULT_VALUES,
  });
  const sourceType = form.watch("sourceType");
  const collectionGuid = form.watch("collectionGuid");
  const storageLocationGuid = form.watch("storageLocationGuid");
  const canCreateCollection = useBusinessWorkflowEnabled();
  const hasDetailErrors = !!form.formState.errors.contact || !!form.formState.errors.notes;
  const collectionError = form.formState.errors.collectionGuid?.message;

  const chooseCollection = (guid: string) => form.setValue("collectionGuid", guid, { shouldValidate: true });
  const addCollection = () => {
    listenForCreatedCollection(chooseCollection);
    router.push({
      pathname: "/collection-new",
      params: {
        forIntake: "1",
        initialName: form.getValues("name").trim(),
        initialGameGuid: selectedCollection?.game?.guid,
        initialLang: selectedCollection?.lang,
      },
    });
  };

  useEffect(() => {
    if (!orgId || collections.length === 0 || form.getValues("collectionGuid")) return;
    const remembered = readBuyStartDefaults(orgId);
    const requestedCollection = collections.find((candidate) => candidate.guid === requestedCollectionGuid);
    const rememberedCollection = collections.find((candidate) => candidate.guid === remembered?.collectionGuid);
    if (remembered) form.setValue("sourceType", remembered.sourceType);
    form.setValue(
      "collectionGuid",
      requestedCollection?.guid ?? rememberedCollection?.guid ?? scanTargetCollection?.guid ?? collections[0].guid,
    );
    if (remembered?.storageLocationGuid) form.setValue("storageLocationGuid", remembered.storageLocationGuid);
  }, [orgId, collections, scanTargetCollection, requestedCollectionGuid, form]);

  useEffect(() => {
    const current = form.getValues("storageLocationGuid");
    if (current && storageLocations.length > 0 && !storageLocations.some((location) => location.guid === current)) {
      form.setValue("storageLocationGuid", "");
    }
  }, [storageLocations, form]);

  const create = useMutation({
    mutationFn: async ({ values, usesScanPile }: BuyStartRequest) => {
      const created = await createIntakeLot({
        sourceType: values.sourceType,
        customerName: values.name,
        customerContact: values.sourceType === "customer" ? values.contact || null : null,
        notes: values.notes || null,
        collectionGuid: values.collectionGuid,
        destinationStorageLocationGuid: canStore && values.storageLocationGuid ? values.storageLocationGuid : null,
      });
      const intakeCollection = collections.find(
        (candidate) => candidate.guid === (created.collectionGuid ?? values.collectionGuid),
      );
      if (!usesScanPile || !intakeCollection) return created;
      const pileCardCount = pile.cards.length;
      const { filedScanIds } = await pileFiling.fileIntoCollection(intakeCollection);
      const leftInPileCount = pileCardCount - filedScanIds.length;
      if (leftInPileCount > 0) {
        showToast({ message: t("business.buy.scanPileLeft", { count: leftInPileCount }) });
      }
      return created;
    },
    onSuccess: (created, { values }) => {
      const startedCollectionGuid = created.collectionGuid ?? values.collectionGuid;
      if (orgId) {
        saveBuyStartDefaults(orgId, {
          sourceType: values.sourceType,
          collectionGuid: startedCollectionGuid,
          storageLocationGuid: values.storageLocationGuid,
        });
      }
      void queryClient.invalidateQueries({ queryKey: BUSINESS_INTAKE_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ["collections"] });
      setScanTargetGuid(startedCollectionGuid);
      router.back();
      router.navigate("/scan");
    },
  });

  const startBuy = (values: BuyStartFormValues) => {
    if (!asksAboutScanPile) {
      create.mutate({ values, usesScanPile: false });
      return;
    }
    Alert.alert(t("business.buy.scanPileTitle"), t("business.buy.scanPileMessage", { count: pile.cards.length }), [
      { text: t("business.buy.scanPileUse"), onPress: () => create.mutate({ values, usesScanPile: true }) },
      {
        text: t("business.buy.scanPileSave"),
        onPress: () => {
          router.back();
          router.push("/scan-pile");
        },
      },
      { text: t("common.cancel"), style: "cancel" },
    ]);
  };

  const selectedCollection = collections.find((candidate) => candidate.guid === collectionGuid) ?? null;
  const selectedLocation = storageLocations.find((location) => location.guid === storageLocationGuid) ?? null;

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader title={t("business.buy.startTitle")} subtitle={t("business.buy.startDescription")} />
      <PinnedActionsLayout
        actions={
          <Button
            size="lg"
            icon="scan"
            label={t("business.buy.startAndScan")}
            loading={create.isPending}
            onPress={form.handleSubmit(startBuy)}
          />
        }
      >
        {create.isError ? (
          <Callout
            tone="destructive"
            title={t("business.intake.createFailed")}
            description={create.error instanceof Error ? create.error.message : undefined}
          />
        ) : null}
        <View style={{ gap: SPACING.xs }}>
          <AppText size="sm" weight="medium">
            {t("business.buy.sourceType")}
          </AppText>
          <SegmentedControl<BuySourceType>
            value={sourceType}
            onChange={(value) => form.setValue("sourceType", value)}
            options={BUY_SOURCE_TYPES.map((value) => ({ value, label: t(`business.buy.sourceTypes.${value}`) }))}
          />
        </View>
        <Controller
          control={form.control}
          name="name"
          render={({ field, fieldState }) => (
            <TextField
              label={t(`business.buy.nameLabel.${sourceType}`)}
              placeholder={t(`business.buy.namePlaceholder.${sourceType}`)}
              autoComplete={sourceType === "customer" ? "name" : "off"}
              textContentType={sourceType === "customer" ? "name" : "none"}
              autoCapitalize="words"
              value={field.value}
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              error={fieldState.error ? translateFormErrorMessage(t, fieldState.error.message) : undefined}
            />
          )}
        />
        <View style={{ gap: SPACING.xs }}>
          <IntakeCollectionField
            label={t("business.buy.collection")}
            value={selectedCollection?.name ?? null}
            disabled={collections.length === 0}
            onPress={() => setSheet("collection")}
            onAddCollection={canCreateCollection ? addCollection : undefined}
          />
          {collectionError ? (
            <AppText size="xs" tone="destructive" accessibilityLiveRegion="polite">
              {translateFormErrorMessage(t, collectionError)}
            </AppText>
          ) : null}
          <AppText size="xs" tone="secondary">
            {t("business.buy.collectionHint")}
          </AppText>
        </View>
        {canStore ? (
          <View style={{ gap: SPACING.xs }}>
            <SelectField
              label={t("business.buy.storageLocation")}
              value={selectedLocation?.name ?? t("business.buy.noStorageLocation")}
              placeholder={t("business.buy.noStorageLocation")}
              onPress={() => setSheet("location")}
            />
            <AppText size="xs" tone="secondary">
              {t("business.buy.storageLocationHint")}
            </AppText>
          </View>
        ) : null}
        <CollapsibleSection
          key={hasDetailErrors ? "invalid" : "valid"}
          title={t(sourceType === "customer" ? "business.buy.contactAndNotes" : "business.intake.notesTitle")}
          initiallyOpen={hasDetailErrors}
        >
          {sourceType === "customer" ? (
            <Controller
              control={form.control}
              name="contact"
              render={({ field, fieldState }) => (
                <TextField
                  label={t("business.intake.customerContact")}
                  placeholder={t("business.intake.customerContactPlaceholder")}
                  autoCapitalize="none"
                  value={field.value}
                  onBlur={field.onBlur}
                  onChangeText={field.onChange}
                  error={fieldState.error ? translateFormErrorMessage(t, fieldState.error.message) : undefined}
                />
              )}
            />
          ) : null}
          <Controller
            control={form.control}
            name="notes"
            render={({ field, fieldState }) => (
              <TextField
                label={t("business.intake.notes")}
                multiline
                value={field.value}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                error={fieldState.error ? translateFormErrorMessage(t, fieldState.error.message) : undefined}
              />
            )}
          />
        </CollapsibleSection>
      </PinnedActionsLayout>
      <OptionSheet
        visible={sheet === "collection"}
        title={t("business.buy.collection")}
        options={collections.map((candidate) => ({ value: candidate.guid, label: candidate.name }))}
        selected={[collectionGuid]}
        onSelect={(value) => {
          setSheet(null);
          chooseCollection(value);
        }}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === "location"}
        title={t("business.buy.storageLocation")}
        options={[
          { value: BUY_NO_STORAGE_LOCATION_OPTION, label: t("business.buy.noStorageLocation") },
          ...storageLocations.map((location) => ({ value: location.guid, label: location.name, titleIcon: privateTitleIcon(location, t) })),
        ]}
        selected={[storageLocationGuid || BUY_NO_STORAGE_LOCATION_OPTION]}
        onSelect={(value) => {
          setSheet(null);
          form.setValue("storageLocationGuid", value === BUY_NO_STORAGE_LOCATION_OPTION ? "" : value);
        }}
        onClose={() => setSheet(null)}
      />
    </View>
  );
}
