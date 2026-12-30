import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createIntakeLot } from "@/features/business/api/business";
import {
  useBusinessAccess,
  useBusinessAction,
} from "@/features/business/api/use-business";
import { useBusinessWorkflowEnabled } from "@/features/business/api/use-business-stages";
import { BuyStartScanPileChoice } from "@/features/business/components/buy-start-scan-pile-choice";
import { IntakeCollectionSelect } from "@/features/business/components/intake-collection-select";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useScanPile } from "@/features/scanner/api/use-scan-pile";
import { useScanPileFiling } from "@/features/scanner/api/use-scan-pile-filing";
import { MOBILE_SCAN_PILE_PATH } from "@/lib/constants/nav";
import { toast } from "@/lib/toast";
import {
  readBuyStartMemory,
  writeBuyStartMemory,
} from "@/features/business/lib/buy-start-memory";
import { intakeCollectionPrefill } from "@/features/business/lib/intake-collection-prefill";
import { useCollections } from "@/features/collections/api/use-collections";
import { CreateCollectionDialog } from "@/features/collections/components/create-collection-dialog";
import { storageLocationsQueryOptions } from "@/features/storage/api/storage-locations";
import {
  BUY_NO_STORAGE_LOCATION_OPTION,
  BUY_START_DEFAULT_VALUES,
} from "@/lib/constants/business";
import { SCANNER_PATH } from "@/lib/constants/scanner";
import type { BuyStartDialogProps } from "@/lib/interfaces/business";
import {
  BUY_SOURCE_TYPES,
  buyStartSchema,
  type BuyStartFormValues,
  type BuyStartRequest,
} from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { IconChevronDown, IconLoader2 } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useOnOpen } from "@/hooks/use-on-open";
import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { PrivateLockIcon } from "@/components/private-lock-icon";

export function BuyStartDialog({
  open,
  onOpenChange,
  defaultCollectionGuid,
  onStarted,
  opensScannerAfterStart = true,
}: BuyStartDialogProps) {
  const { t } = useTranslation("business");
  const navigate = useNavigate();
  const { orgId } = useBusinessAccess();
  const { collections, activeCollection, activateCollection } = useCollections();
  const { data: locations = [] } = useQuery({
    ...storageLocationsQueryOptions(orgId),
    enabled: !!orgId && open,
  });
  const run = useBusinessAction();
  const canCreateCollection = useBusinessWorkflowEnabled();
  const [isAddingCollection, setIsAddingCollection] = useState(false);
  const form = useForm<BuyStartFormValues>({
    resolver: zodResolver(buyStartSchema),
    defaultValues: BUY_START_DEFAULT_VALUES,
    mode: "onChange",
  });
  const sourceType = useWatch({ control: form.control, name: "sourceType" });

  const customerName = useWatch({ control: form.control, name: "name" });
  const chosenCollectionGuid = useWatch({ control: form.control, name: "collectionGuid" });
  const newCollectionPrefill = intakeCollectionPrefill(
    collections.find((collection) => collection.guid === chosenCollectionGuid),
    customerName.trim(),
  );

  const memory = open ? readBuyStartMemory(orgId) : null;
  const isMobile = useIsMobile();
  const pile = useScanPile();
  const pileFiling = useScanPileFiling(pile);
  const isScanPileChoiceEnabled = useFeatureFlag("intakeScanPileChoice");
  const asksAboutScanPile = isMobile && isScanPileChoiceEnabled && pile.isEnabled && pile.cards.length > 0;
  const [scanPileChoiceValues, setScanPileChoiceValues] = useState<BuyStartFormValues | null>(null);
  const [isStartingWithScanPile, setIsStartingWithScanPile] = useState(false);
  const hasCollection = (guid: string | undefined) =>
    collections.some((collection) => collection.guid === guid);
  const initialCollectionGuid =
    [defaultCollectionGuid, memory?.collectionGuid].find(hasCollection) ??
    activeCollection?.guid ??
    collections[0]?.guid ??
    "";

  useOnOpen(open, () => setScanPileChoiceValues(null));
  useOnOpen(open, () =>
    form.reset({
      ...BUY_START_DEFAULT_VALUES,
      collectionGuid: initialCollectionGuid,
      storageLocationGuid: memory?.storageLocationGuid ?? "",
    }),
  );

  useEffect(() => {
    if (open && initialCollectionGuid && !form.getValues("collectionGuid")) {
      form.setValue("collectionGuid", initialCollectionGuid, { shouldValidate: true });
    }
  }, [open, initialCollectionGuid, form]);

  useEffect(() => {
    const current = form.getValues("storageLocationGuid");
    if (current && locations.length > 0 && !locations.some((location) => location.guid === current)) {
      form.setValue("storageLocationGuid", "");
    }
  }, [locations, form]);

  const submit = async (values: BuyStartFormValues) => {
    if (asksAboutScanPile) {
      setScanPileChoiceValues(values);
      return;
    }
    await startBuy({ values, usesScanPile: false });
  };

  const saveScanPileToCollection = () => {
    setScanPileChoiceValues(null);
    onOpenChange(false);
    navigate(MOBILE_SCAN_PILE_PATH);
  };

  const startWithScanPile = async () => {
    if (!scanPileChoiceValues) return;
    setIsStartingWithScanPile(true);
    try {
      await startBuy({ values: scanPileChoiceValues, usesScanPile: true });
    } finally {
      setIsStartingWithScanPile(false);
      setScanPileChoiceValues(null);
    }
  };

  const startBuy = async ({ values, usesScanPile }: BuyStartRequest) => {
    const isCustomer = values.sourceType === "customer";
    const result = await run(
      () =>
        createIntakeLot({
          sourceType: values.sourceType,
          collectionGuid: values.collectionGuid,
          destinationStorageLocationGuid: values.storageLocationGuid || null,
          customerName: values.name,
          customerContact: isCustomer ? values.contact || null : null,
          notes: values.notes || null,
        }),
      t("intake.created"),
      { refreshes: ["intake"] },
    );
    if (!result?.data) return;
    const collectionGuid = result.data.collectionGuid ?? values.collectionGuid;
    const intakeCollection = collections.find((collection) => collection.guid === collectionGuid);
    if (usesScanPile && intakeCollection) {
      const pileCardCount = pile.cards.length;
      const { filedScanIds } = await pileFiling.fileIntoCollection(intakeCollection);
      const leftInPileCount = pileCardCount - filedScanIds.length;
      if (leftInPileCount > 0) toast.info(t("intake.scanPile.left", { count: leftInPileCount }));
    }
    writeBuyStartMemory(orgId, {
      collectionGuid,
      storageLocationGuid: values.storageLocationGuid,
    });
    onOpenChange(false);
    onStarted?.(result.data.guid);
    if (collectionGuid !== activeCollection?.guid) {
      await activateCollection(collectionGuid);
    }
    if (opensScannerAfterStart) navigate(SCANNER_PATH);
  };

  const contactField = sourceType === "customer" && (
    <Controller
      name="contact"
      control={form.control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid || undefined}>
          <FieldLabel htmlFor="buy-contact">{t("intake.customerContact")}</FieldLabel>
          <Input
            {...field}
            id="buy-contact"
            placeholder={t("intake.customerContactPlaceholder")}
            aria-invalid={fieldState.invalid}
          />
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
  const notesField = (
    <Controller
      name="notes"
      control={form.control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid || undefined}>
          <FieldLabel htmlFor="buy-notes">{t("intake.notes")}</FieldLabel>
          <Textarea {...field} id="buy-notes" rows={3} aria-invalid={fieldState.invalid} />
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
  const hasErrorInDetails = !!form.formState.errors.contact || !!form.formState.errors.notes;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {scanPileChoiceValues ? (
          <BuyStartScanPileChoice
            pileCardCount={pile.cards.length}
            isStarting={isStartingWithScanPile}
            onUseForIntake={startWithScanPile}
            onSaveToCollection={saveScanPileToCollection}
            onCancel={() => setScanPileChoiceValues(null)}
          />
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{t("intake.newTitle")}</DialogTitle>
              <DialogDescription>{t("intake.newDescription")}</DialogDescription>
            </DialogHeader>
            <form
              id="buy-start-form"
              className="flex flex-col gap-3 md:gap-2"
              onSubmit={form.handleSubmit(submit)}
            >
              <Controller
                name="sourceType"
                control={form.control}
                render={({ field }) => (
                  <Field>
                    <FieldLabel>{t("intake.sourceType")}</FieldLabel>
                    <ResponsiveSegmented
                      label={t("intake.sourceType")}
                      items={BUY_SOURCE_TYPES.map((type) => ({
                        key: type,
                        label: t(`intake.sourceTypes.${type}`),
                      }))}
                      value={field.value}
                      onChange={field.onChange}
                    />
                  </Field>
                )}
              />
              <Controller
                name="name"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="buy-name">{t(`intake.nameLabels.${sourceType}`)}</FieldLabel>
                    <Input
                      {...field}
                      id="buy-name"
                      autoFocus
                      placeholder={t(`intake.namePlaceholders.${sourceType}`)}
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              {!isMobile && contactField}
              <Controller
                name="collectionGuid"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="buy-collection">{t("intake.collection")}</FieldLabel>
                    <IntakeCollectionSelect
                      id="buy-collection"
                      collections={collections}
                      value={field.value}
                      onChange={field.onChange}
                      onAddCollection={canCreateCollection ? () => setIsAddingCollection(true) : undefined}
                      isInvalid={fieldState.invalid}
                    />
                    <FieldDescription>{t("intake.collectionHint")}</FieldDescription>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="storageLocationGuid"
                control={form.control}
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="buy-location">{t("intake.storageLocation")}</FieldLabel>
                    <Select
                      value={field.value || BUY_NO_STORAGE_LOCATION_OPTION}
                      onValueChange={(value) =>
                        field.onChange(
                          !value || value === BUY_NO_STORAGE_LOCATION_OPTION ? "" : value,
                        )
                      }
                    >
                      <SelectTrigger id="buy-location">
                        <SelectValue>
                          {locations.find((location) => location.guid === field.value)?.name ??
                            t("intake.noStorageLocation")}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={BUY_NO_STORAGE_LOCATION_OPTION}>
                          {t("intake.noStorageLocation")}
                        </SelectItem>
                        {locations.map((location) => (
                          <SelectItem key={location.guid} value={location.guid}>
                            {location.name}
                            <PrivateLockIcon isPrivate={location.isPrivate} />
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldDescription>{t("intake.storageLocationHint")}</FieldDescription>
                  </Field>
                )}
              />
              {isMobile ? (
                <details className="group" open={hasErrorInDetails || undefined}>
                  <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between rounded-sm text-sm font-medium [&::-webkit-details-marker]:hidden">
                    {t("intake.contactAndNotes")}
                    <IconChevronDown
                      aria-hidden
                      className="size-4 text-foreground/70 transition-transform group-open:rotate-180 motion-reduce:transition-none"
                    />
                  </summary>
                  <div className="flex flex-col gap-3 pt-2">
                    {contactField}
                    {notesField}
                  </div>
                </details>
              ) : (
                notesField
              )}
            </form>
            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                {t("actions.cancel")}
              </Button>
              <Button
                type="submit"
                form="buy-start-form"
                disabled={!form.formState.isValid || form.formState.isSubmitting}
              >
                {form.formState.isSubmitting && <IconLoader2 className="animate-spin" />}
                {t("intake.start")}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
      <CreateCollectionDialog
        open={isAddingCollection}
        onOpenChange={setIsAddingCollection}
        prefill={newCollectionPrefill}
        offersAllGames={false}
        activatesCreated={false}
        onCreated={(collection) =>
          form.setValue("collectionGuid", collection.guid, { shouldValidate: true })
        }
      />
    </Dialog>
  );
}
