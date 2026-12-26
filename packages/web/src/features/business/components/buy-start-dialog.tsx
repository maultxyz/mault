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
import { BuyNewCollectionFields } from "@/features/business/components/buy-new-collection-fields";
import {
  readBuyStartMemory,
  writeBuyStartMemory,
} from "@/features/business/lib/buy-start-memory";
import { billingKeys } from "@/features/billing/api/billing";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { useCollections } from "@/features/collections/api/use-collections";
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
  INTAKE_TRANSFER_NEW_COLLECTION_OPTION,
  type BuyStartFormValues,
} from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconLoader2 } from "@tabler/icons-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useOnOpen } from "@/hooks/use-on-open";
import { useEffect } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { PrivateLockIcon } from "@/components/private-lock-icon";
import { PrivateName } from "@/components/private-name";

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
  const queryClient = useQueryClient();
  const canCreateCollection = useBusinessWorkflowEnabled();
  const form = useForm<BuyStartFormValues>({
    resolver: zodResolver(buyStartSchema),
    defaultValues: BUY_START_DEFAULT_VALUES,
    mode: "onChange",
  });
  const sourceType = useWatch({ control: form.control, name: "sourceType" });
  const chosenCollection = useWatch({ control: form.control, name: "collectionGuid" });
  const createsCollection = chosenCollection === INTAKE_TRANSFER_NEW_COLLECTION_OPTION;

  const memory = open ? readBuyStartMemory(orgId) : null;
  const hasCollection = (guid: string | undefined) =>
    collections.some((collection) => collection.guid === guid);
  const initialCollectionGuid =
    [defaultCollectionGuid, memory?.collectionGuid].find(hasCollection) ??
    activeCollection?.guid ??
    collections[0]?.guid ??
    (canCreateCollection ? INTAKE_TRANSFER_NEW_COLLECTION_OPTION : "");

  useOnOpen(open, () =>
    form.reset({
      ...BUY_START_DEFAULT_VALUES,
      collectionGuid: initialCollectionGuid,
      newCollectionGameGuid: activeCollection?.game?.guid ?? "",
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
    const isCustomer = values.sourceType === "customer";
    const result = await run(
      () =>
        createIntakeLot({
          sourceType: values.sourceType,
          ...(createsCollection
            ? {
                newCollection: {
                  name: values.newCollectionName || null,
                  gameGuid: values.newCollectionGameGuid,
                  lang: values.newCollectionLang,
                },
              }
            : { collectionGuid: values.collectionGuid }),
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
    if (createsCollection) {
      void queryClient.invalidateQueries({ queryKey: billingKeys.root() });
      await queryClient.invalidateQueries({ queryKey: collectionsQueryOptions.queryKey });
    }
    writeBuyStartMemory(orgId, {
      collectionGuid: createsCollection ? (memory?.collectionGuid ?? "") : collectionGuid,
      storageLocationGuid: values.storageLocationGuid,
    });
    onOpenChange(false);
    onStarted?.(result.data.guid);
    if (collectionGuid !== activeCollection?.guid) {
      await activateCollection(collectionGuid);
    }
    if (opensScannerAfterStart) navigate(SCANNER_PATH);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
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
          {sourceType === "customer" && (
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
          )}
          <Controller
            name="collectionGuid"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid || undefined}>
                <FieldLabel htmlFor="buy-collection">{t("intake.collection")}</FieldLabel>
                <Select value={field.value} onValueChange={(value) => field.onChange(value ?? "")}>
                  <SelectTrigger id="buy-collection" aria-invalid={fieldState.invalid}>
                    <SelectValue>
                      {createsCollection ? (
                        t("transfer.newCollection")
                      ) : (
                        <PrivateName
                          name={
                            collections.find((collection) => collection.guid === field.value)?.name ??
                            t("intake.chooseCollection")
                          }
                          isPrivate={collections.find((collection) => collection.guid === field.value)?.isPrivate}
                        />
                      )}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {collections.map((collection) => (
                      <SelectItem key={collection.guid} value={collection.guid}>
                        {collection.name}
                        <PrivateLockIcon isPrivate={collection.isPrivate} />
                      </SelectItem>
                    ))}
                    {canCreateCollection && (
                      <SelectItem value={INTAKE_TRANSFER_NEW_COLLECTION_OPTION}>
                        {t("transfer.newCollection")}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                <FieldDescription>{t("intake.collectionHint")}</FieldDescription>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          {createsCollection && <BuyNewCollectionFields form={form} />}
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
      </DialogContent>
    </Dialog>
  );
}
