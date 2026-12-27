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
import { Switch } from "@/components/ui/switch";
import { transferIntakeLot } from "@/features/business/api/business";
import { useBusinessAction } from "@/features/business/api/use-business";
import { IntakeCollectionSelect } from "@/features/business/components/intake-collection-select";
import { intakeCollectionPrefill } from "@/features/business/lib/intake-collection-prefill";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { useCollections } from "@/features/collections/api/use-collections";
import { CreateCollectionDialog } from "@/features/collections/components/create-collection-dialog";
import type { IntakeTransferDialogProps } from "@/lib/interfaces/business";
import { toast } from "@/lib/toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconLoader2 } from "@tabler/icons-react";
import { useOnOpen } from "@/hooks/use-on-open";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
  intakeTransferSchema,
  type IntakeTransferFormValues,
} from "@magic-vault/shared";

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
  const [isAddingCollection, setIsAddingCollection] = useState(false);
  const newCollectionPrefill = intakeCollectionPrefill(
    collections.find((collection) => collection.guid === lot.collectionGuid),
    "",
  );
  const form = useForm<IntakeTransferFormValues>({
    resolver: zodResolver(intakeTransferSchema),
    defaultValues: {
      targetCollectionGuid: "",
      deleteSource: true,
    },
    mode: "onChange",
  });

  const firstTargetGuid = targets[0]?.guid;
  useOnOpen(open, () =>
    form.reset({
      targetCollectionGuid: firstTargetGuid ?? "",
      deleteSource: lot.ownsCollection,
    }),
  );

  const target = useWatch({ control: form.control, name: "targetCollectionGuid" });
  const targetCollection = targets.find((collection) => collection.guid === target);

  const submit = async (values: IntakeTransferFormValues) => {
    const result = await run(() =>
      transferIntakeLot(lot.guid, {
        targetCollectionGuid: values.targetCollectionGuid,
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
              name: targetCollection?.name ?? "",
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
                <FieldLabel htmlFor="transfer-target">{t("transfer.target")}</FieldLabel>
                <IntakeCollectionSelect
                  id="transfer-target"
                  collections={targets}
                  value={field.value}
                  onChange={field.onChange}
                  onAddCollection={() => setIsAddingCollection(true)}
                  isInvalid={fieldState.invalid}
                />
                {targets.length === 0 && (
                  <p className="text-xs text-foreground/70">
                    {t("transfer.noTargets")}
                  </p>
                )}
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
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
      <CreateCollectionDialog
        open={isAddingCollection}
        onOpenChange={setIsAddingCollection}
        prefill={newCollectionPrefill}
        locksPrefilledGame={!canChooseOtherGame && newCollectionPrefill !== null}
        offersAllGames={false}
        activatesCreated={false}
        onCreated={(collection) =>
          form.setValue("targetCollectionGuid", collection.guid, { shouldValidate: true })
        }
      />
    </Dialog>
  );
}
