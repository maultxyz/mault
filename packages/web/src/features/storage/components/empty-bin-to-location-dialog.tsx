import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Callout } from "@/components/callout";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { useBinFillLevels } from "@/features/scanner/api/use-bin-fill-levels";
import { useStorageAccess } from "@/features/storage/api/use-storage-access";
import { useStorageLocations } from "@/features/storage/api/use-storage-locations";
import { StorageUpgradeNote } from "@/features/storage/components/storage-upgrade-note";
import { lastUsedLocationGuid } from "@/features/storage/lib/last-used-location";
import {
  EMPTY_BIN_NEW_LOCATION,
  EMPTY_BIN_NO_LOCATION,
} from "@/lib/constants/storage";
import type { EmptyBinToLocationDialogProps } from "@/lib/interfaces/storage";
import {
  emptyBinLocationSchema,
  type EmptyBinLocationFormValues,
} from "@/schemas/storage.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconAlertTriangle, IconLoader2 } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { PrivateName } from "@/components/private-name";
import { PrivateLockIcon } from "@/components/private-lock-icon";
import { useCollections } from "@/features/collections/api/use-collections";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import {
  collectionGuidFromMoveTarget,
  collectionMoveTarget,
} from "@/features/storage/lib/move-target";
import { BIN_EMPTY_INTO_COLLECTION_FLAG } from "@/lib/constants/bins";

export function EmptyBinToLocationDialog({
  binNumber,
  step,
  title,
  description,
  dismissLabel,
  preferLocation = true,
  asksForLocation = true,
  requestedLocationGuid,
  collectionGuid,
  onOpenChange,
  onConfirm,
}: EmptyBinToLocationDialogProps) {
  const { t } = useTranslation("storage");
  const { locations, isLoading: locationsLoading, create } =
    useStorageLocations();
  const { isLocked: isStorageLocked } = useStorageAccess();
  const { configs, selectedSet } = useBinConfigs();
  const { collections } = useCollections();
  const movesIntoCollections = useFeatureFlag(BIN_EMPTY_INTO_COLLECTION_FLAG);
  const gameGuid = selectedSet?.game?.guid;
  const targetCollections =
    movesIntoCollections && asksForLocation && gameGuid
      ? collections.filter(
          (collection) =>
            collection.guid !== collectionGuid &&
            !collection.sortsByGame &&
            collection.game?.guid === gameGuid,
        )
      : [];
  const hasTargetCollections = targetCollections.length > 0;
  const isLocked = (isStorageLocked && !hasTargetCollections) || !asksForLocation;
  const showsLocations = !isStorageLocked;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fillLevels = useBinFillLevels();
  const open = binNumber != null;
  const claimedLocation =
    configs.find((config) => config.binNumber === binNumber)
      ?.claimedStorageLocation ?? null;
  const binCardCount =
    fillLevels.find((level) => level.binNumber === binNumber)?.count ?? 0;
  const isLastStep = !step || step.index >= step.total;

  const form = useForm<EmptyBinLocationFormValues>({
    resolver: zodResolver(emptyBinLocationSchema),
    defaultValues: { locationGuid: "", newName: "" },
  });

  const lastPickedRef = useRef<string | null>(null);
  const latestRef = useRef({
    locations,
    preferLocation,
    isLocked,
    claimedLocationGuid: claimedLocation?.guid ?? null,
    requestedLocationGuid,
  });
  latestRef.current = {
    locations,
    preferLocation,
    isLocked,
    claimedLocationGuid: claimedLocation?.guid ?? null,
    requestedLocationGuid,
  };

  useEffect(() => {
    if (!open || locationsLoading) return;
    const { locations, preferLocation, isLocked, claimedLocationGuid, requestedLocationGuid } =
      latestRef.current;
    const fallback =
      isLocked || isStorageLocked || !preferLocation
        ? EMPTY_BIN_NO_LOCATION
        : locations.length > 0
          ? ""
          : EMPTY_BIN_NEW_LOCATION;
    const lastPicked = lastPickedRef.current;
    const claimed =
      claimedLocationGuid &&
      locations.some((l) => l.guid === claimedLocationGuid)
        ? claimedLocationGuid
        : null;
    const requested =
      requestedLocationGuid &&
      locations.some((l) => l.guid === requestedLocationGuid)
        ? requestedLocationGuid
        : null;
    const lastUsed =
      requested ??
      claimed ??
      (lastPicked && locations.some((l) => l.guid === lastPicked)
        ? lastPicked
        : lastUsedLocationGuid(locations));
    form.reset({
      locationGuid: isLocked || isStorageLocked ? fallback : (lastUsed ?? fallback),
      newName: "",
    });
  }, [open, binNumber, locationsLoading, form, isStorageLocked]);

  const locationGuid = form.watch("locationGuid");
  const chosenLocation = locations.find((l) => l.guid === locationGuid) ?? null;
  const roomInChosenLocation =
    claimedLocation && locationGuid === claimedLocation.guid
      ? claimedLocation.remainingSlots
      : chosenLocation?.capacity != null
        ? Math.max(
            0,
            chosenLocation.capacity -
              (chosenLocation.usedSlots ?? chosenLocation.cardCount),
          )
        : null;
  const overflowingLocationName =
    roomInChosenLocation != null && binCardCount > roomInChosenLocation
      ? (chosenLocation?.name ?? claimedLocation?.name ?? null)
      : null;

  const handleSubmit = async (values: EmptyBinLocationFormValues) => {
    if (!open) return;
    setIsSubmitting(true);
    try {
      if (values.locationGuid === EMPTY_BIN_NO_LOCATION) {
        await onConfirm({});
        return;
      }
      const moveToCollectionGuid = collectionGuidFromMoveTarget(values.locationGuid);
      if (moveToCollectionGuid) {
        await onConfirm({ moveToCollectionGuid });
        return;
      }
      const guid =
        values.locationGuid === EMPTY_BIN_NEW_LOCATION
          ? await create({ name: values.newName })
          : values.locationGuid;
      if (!guid) return;
      lastPickedRef.current = guid;
      await onConfirm({ locationGuid: guid, collectionGuid });
    } finally {
      setIsSubmitting(false);
    }
  };

  const optionLabel = (value: string) => {
    if (value === EMPTY_BIN_NEW_LOCATION) return t("emptyDialog.newLocation");
    if (value === EMPTY_BIN_NO_LOCATION) return t("emptyDialog.noLocation");
    const targetCollectionGuid = collectionGuidFromMoveTarget(value);
    if (targetCollectionGuid) {
      const collection = targetCollections.find((c) => c.guid === targetCollectionGuid);
      return <PrivateName name={collection?.name ?? ""} isPrivate={collection?.isPrivate} />;
    }
    const location = locations.find((l) => l.guid === value);
    return <PrivateName name={location?.name ?? ""} isPrivate={location?.isPrivate} />;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {title ??
              (step
                ? t("emptyDialog.stepTitle", {
                    bin: binNumber,
                    index: step.index,
                    total: step.total,
                  })
                : t("emptyDialog.title", { bin: binNumber }))}
          </DialogTitle>
          <DialogDescription>
            {description ??
              (step
                ? t("emptyDialog.allFullDescription", { bin: binNumber })
                : !asksForLocation && selectedSet?.isRepackMode
                  ? t("emptyDialog.packDescription", { bin: binNumber })
                  : isLocked
                    ? t("emptyDialog.lockedDescription", { bin: binNumber })
                    : t("emptyDialog.description"))}
          </DialogDescription>
          {asksForLocation && binCardCount > 0 && (
            <p className="text-xs text-foreground/70">
              {t("emptyDialog.binCount", { bin: binNumber, count: binCardCount })}
            </p>
          )}
        </DialogHeader>
        <form
          id="empty-bin-location-form"
          onSubmit={form.handleSubmit(handleSubmit)}
          className="flex flex-col gap-4 md:gap-2"
        >
          {!asksForLocation ? null : isLocked ? (
            <p className="text-xs text-foreground/70">
              <StorageUpgradeNote />
            </p>
          ) : (
            <>
              <Controller
                name="locationGuid"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="empty-bin-location">
                      {hasTargetCollections
                        ? t("moveDialog.targetLabel")
                        : t("emptyDialog.locationLabel")}
                    </FieldLabel>
                    <Select
                      value={field.value || null}
                      onValueChange={(value) => field.onChange(value ?? "")}
                    >
                      <SelectTrigger id="empty-bin-location" className="w-full">
                        <SelectValue placeholder={t("emptyDialog.placeholder")}>
                          {field.value ? optionLabel(field.value) : undefined}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {showsLocations && (
                          <SelectGroup>
                            {hasTargetCollections && (
                              <SelectLabel>{t("moveDialog.locationsGroup")}</SelectLabel>
                            )}
                            {locations.map((location) => (
                              <SelectItem key={location.guid} value={location.guid}>
                                <span className="flex w-full items-center justify-between gap-3">
                                  <span className="truncate">{location.name}</span>
                                  <PrivateLockIcon isPrivate={location.isPrivate} />
                                  <span className="shrink-0 text-xs text-foreground/70 tabular-nums">
                                    {location.capacity != null
                                      ? t("emptyDialog.locationFill", {
                                          used: location.usedSlots ?? location.cardCount,
                                          capacity: location.capacity,
                                        })
                                      : t("emptyDialog.locationCount", {
                                          count: location.cardCount,
                                        })}
                                  </span>
                                </span>
                              </SelectItem>
                            ))}
                            <SelectItem value={EMPTY_BIN_NEW_LOCATION}>
                              {t("emptyDialog.newLocation")}
                            </SelectItem>
                          </SelectGroup>
                        )}
                        {hasTargetCollections && (
                          <>
                            {showsLocations && <SelectSeparator />}
                            <SelectGroup>
                              <SelectLabel>{t("moveDialog.collectionsGroup")}</SelectLabel>
                              {targetCollections.map((collection) => (
                                <SelectItem
                                  key={collection.guid}
                                  value={collectionMoveTarget(collection.guid)}
                                >
                                  {collection.name}
                                  <PrivateLockIcon isPrivate={collection.isPrivate} />
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </>
                        )}
                        <SelectSeparator />
                        <SelectItem value={EMPTY_BIN_NO_LOCATION}>
                          {t("emptyDialog.noLocation")}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
              {claimedLocation && locationGuid === claimedLocation.guid && (
                <p className="text-xs text-foreground/70">
                  {t("emptyDialog.claimedHint", {
                    location: claimedLocation.name,
                  })}
                </p>
              )}
              {overflowingLocationName && (
                <Callout variant="warning" icon={IconAlertTriangle}>
                  {t("emptyDialog.claimOverflow", {
                    location: overflowingLocationName,
                    count: binCardCount,
                    room: roomInChosenLocation,
                  })}
                </Callout>
              )}
              {locationGuid === EMPTY_BIN_NEW_LOCATION && (
                <Controller
                  name="newName"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid || undefined}>
                      <FieldLabel htmlFor="empty-bin-new-location">
                        {t("emptyDialog.newLocationName")}
                      </FieldLabel>
                      <Input
                        {...field}
                        id="empty-bin-new-location"
                        placeholder={t("emptyDialog.newLocationPlaceholder")}
                        aria-invalid={fieldState.invalid}
                        autoFocus
                      />
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />
              )}
            </>
          )}
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {dismissLabel ??
              (step ? t("emptyDialog.notNow") : t("emptyDialog.cancel"))}
          </Button>
          <Button
            type="submit"
            form="empty-bin-location-form"
            disabled={isSubmitting}
          >
            {isSubmitting && <IconLoader2 className="animate-spin" />}
            {!step
              ? t("emptyDialog.confirm")
              : isLastStep
                ? t("emptyDialog.confirmResume")
                : t("emptyDialog.confirmNext")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
