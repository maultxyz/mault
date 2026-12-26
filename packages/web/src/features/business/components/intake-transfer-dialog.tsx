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
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { transferIntakeLot } from "@/features/business/api/business";
import { useBusinessAction } from "@/features/business/api/use-business";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { useCollections } from "@/features/collections/api/use-collections";
import type { IntakeTransferDialogProps } from "@/lib/interfaces/business";
import { toast } from "@/lib/toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconLoader2 } from "@tabler/icons-react";
import { useOnOpen } from "@/hooks/use-on-open";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
  intakeTransferSchema,
  type IntakeTransferFormValues,
  INTAKE_TRANSFER_NEW_COLLECTION_OPTION,
} from "@magic-vault/shared";
import { PrivateLockIcon } from "@/components/private-lock-icon";
import { PrivateName } from "@/components/private-name";

export function IntakeTransferDialog({
  lot,
  open,
  onOpenChange,
}: IntakeTransferDialogProps) {
  const { t } = useTranslation("business");
  const { collections, activeCollection, activateCollection } = useCollections();
  const run = useBusinessAction();
  const queryClient = useQueryClient();
  const isOpenIntake = lot.status === "open";
  const canChooseOtherGame = isOpenIntake && lot.cardCount === 0;
  const targets = useMemo(
    () =>
      collections.filter(
        (collection) =>
          collection.guid !== lot.collectionGuid &&
          (canChooseOtherGame
            ? collection.game !== null
            : (collection.game?.guid ?? null) === lot.collectionGameGuid),
      ),
    [canChooseOtherGame, collections, lot.collectionGuid, lot.collectionGameGuid],
  );
  const form = useForm<IntakeTransferFormValues>({
    resolver: zodResolver(intakeTransferSchema),
    defaultValues: {
      targetCollectionGuid: INTAKE_TRANSFER_NEW_COLLECTION_OPTION,
      newCollectionName: "",
      deleteSource: true,
    },
    mode: "onChange",
  });

  const firstTargetGuid = targets[0]?.guid;
  useOnOpen(open, () =>
    form.reset({
      targetCollectionGuid: firstTargetGuid ?? INTAKE_TRANSFER_NEW_COLLECTION_OPTION,
      newCollectionName: "",
      deleteSource: lot.ownsCollection,
    }),
  );

  const target = useWatch({ control: form.control, name: "targetCollectionGuid" });
  const isNew = target === INTAKE_TRANSFER_NEW_COLLECTION_OPTION;
  const targetCollection = targets.find((collection) => collection.guid === target);

  const submit = async (values: IntakeTransferFormValues) => {
    const result = await run(() =>
      transferIntakeLot(lot.guid, {
        targetCollectionGuid: isNew ? null : values.targetCollectionGuid,
        newCollectionName: isNew ? values.newCollectionName : null,
        deleteSource: values.deleteSource,
      }),
    );
    if (!result?.data) return;
    const { moved, queuedJob, collectionGuid } = result.data;
    if (isOpenIntake) {
      await queryClient.invalidateQueries({ queryKey: collectionsQueryOptions.queryKey });
      if (activeCollection?.guid === lot.collectionGuid) await activateCollection(collectionGuid);
    }
    if (!queuedJob) {
      toast.success(
        isOpenIntake
          ? t("transfer.change.done", {
              name: isNew ? values.newCollectionName : (targetCollection?.name ?? ""),
            })
          : t("transfer.moved", { count: moved }),
      );
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t(isOpenIntake ? "transfer.change.title" : "transfer.title")}</DialogTitle>
          <DialogDescription>
            {isOpenIntake
              ? t("transfer.change.description")
              : t("transfer.description", { name: lot.collectionName })}
          </DialogDescription>
        </DialogHeader>
        <form
          id="intake-transfer-form"
          className="flex flex-col gap-4 md:gap-2"
          onSubmit={form.handleSubmit(submit)}
        >
          <Controller
            control={form.control}
            name="targetCollectionGuid"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid || undefined}>
                <FieldLabel htmlFor="transfer-target">
                  {t("transfer.target")}
                </FieldLabel>
                <Select
                  value={field.value}
                  onValueChange={(value) => field.onChange(value ?? "")}
                >
                  <SelectTrigger id="transfer-target">
                    <SelectValue>
                      {isNew ? (
                        t("transfer.newCollection")
                      ) : (
                        <PrivateName
                          name={targetCollection?.name ?? t("intake.chooseCollection")}
                          isPrivate={targetCollection?.isPrivate}
                        />
                      )}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {targets.map((collection) => (
                      <SelectItem key={collection.guid} value={collection.guid}>
                        {collection.name}
                        <PrivateLockIcon isPrivate={collection.isPrivate} />
                      </SelectItem>
                    ))}
                    <SelectItem value={INTAKE_TRANSFER_NEW_COLLECTION_OPTION}>
                      {t("transfer.newCollection")}
                    </SelectItem>
                  </SelectContent>
                </Select>
                {targets.length === 0 && (
                  <p className="text-xs text-foreground/70">
                    {t("transfer.noTargets")}
                  </p>
                )}
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          {isNew && (
            <Controller
              control={form.control}
              name="newCollectionName"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid || undefined}>
                  <FieldLabel htmlFor="transfer-name">
                    {t("transfer.newName")}
                  </FieldLabel>
                  <Input
                    {...field}
                    id="transfer-name"
                    placeholder={t("transfer.newNamePlaceholder")}
                    aria-invalid={fieldState.invalid}
                    autoFocus
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
          )}
          {lot.ownsCollection && !isOpenIntake && (
            <Controller
              control={form.control}
              name="deleteSource"
              render={({ field }) => (
                <label className="flex items-center justify-between gap-3">
                  <span className="flex flex-col">
                    <span className="text-sm">
                      {t("transfer.deleteSource", { name: lot.collectionName })}
                    </span>
                    <span className="text-xs text-foreground/70">
                      {t("transfer.deleteSourceHint")}
                    </span>
                  </span>
                  <Switch
                    aria-label={t("transfer.deleteSource", {
                      name: lot.collectionName,
                    })}
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </label>
              )}
            />
          )}
          {lot.ownsCollection && isOpenIntake && (
            <p className="text-xs text-foreground/70">
              {t("transfer.change.ownedHint", { name: lot.collectionName })}
            </p>
          )}
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t(isOpenIntake ? "actions.cancel" : "transfer.later")}
          </Button>
          <Button
            type="submit"
            form="intake-transfer-form"
            disabled={!form.formState.isValid || form.formState.isSubmitting}
          >
            {form.formState.isSubmitting && <IconLoader2 className="animate-spin" />}
            {t(isOpenIntake ? "transfer.change.button" : "transfer.move")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
