import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useCollections } from "@/features/collections/api/use-collections";
import { useRaspberryPiScan } from "@/features/raspberry-pis/api/use-raspberry-pis";
import { RASPBERRY_PI_RUN_FORM_ID } from "@/lib/constants/raspberry-pis";
import type { RaspberryPiRunDialogProps } from "@/lib/interfaces/raspberry-pis";
import {
  CARD_CONDITIONS,
  DEFAULT_CARD_CONDITION,
  raspberryPiRunFormSchema,
  type CardCondition,
  type RaspberryPiRunFormValues,
} from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconLoader2 } from "@tabler/icons-react";
import { useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { PrivateLockIcon } from "@/components/private-lock-icon";
import { PrivateName } from "@/components/private-name";

export function RaspberryPiRunDialog({ host, open, onOpenChange }: RaspberryPiRunDialogProps) {
  const { t } = useTranslation("machines");
  const { t: tCards } = useTranslation("cards");
  const { collections, activeCollection } = useCollections();
  const scan = useRaspberryPiScan(host.guid);
  const defaultCollectionGuid = activeCollection?.guid ?? collections[0]?.guid ?? "";
  const values = useMemo<RaspberryPiRunFormValues>(
    () => ({ collectionGuid: defaultCollectionGuid, condition: DEFAULT_CARD_CONDITION, autoFeed: true }),
    [defaultCollectionGuid],
  );
  const form = useForm<RaspberryPiRunFormValues>({
    resolver: zodResolver(raspberryPiRunFormSchema),
    values,
    resetOptions: { keepDirtyValues: true },
  });

  function changeOpen(isOpen: boolean) {
    if (!isOpen) form.reset(values);
    onOpenChange(isOpen);
  }

  async function startRun(values: RaspberryPiRunFormValues) {
    const started = await scan.mutateAsync({ kind: "start", body: values }).then(
      () => true,
      () => false,
    );
    if (started) changeOpen(false);
  }

  return (
    <DynamicDialog
      open={open}
      onOpenChange={changeOpen}
      title={t("hub.run.title", { name: host.name })}
      description={t("hub.run.description")}
      footer={
        <Button type="submit" form={RASPBERRY_PI_RUN_FORM_ID} disabled={scan.isPending} className="w-full">
          {scan.isPending && <IconLoader2 className="animate-spin" />}
          {t("hub.run.start")}
        </Button>
      }
    >
      <form
        id={RASPBERRY_PI_RUN_FORM_ID}
        className="flex flex-col gap-4 md:gap-2"
        onSubmit={form.handleSubmit(startRun)}
      >
        <Controller
          control={form.control}
          name="collectionGuid"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="raspberry-pi-run-collection">{t("hub.run.collectionLabel")}</FieldLabel>
              <Select value={field.value} onValueChange={(collectionGuid) => field.onChange(collectionGuid)}>
                <SelectTrigger id="raspberry-pi-run-collection" className="w-full">
                  <SelectValue>
                    <PrivateName
                      name={
                        collections.find((collection) => collection.guid === field.value)?.name ??
                        t("hub.run.collectionPlaceholder")
                      }
                      isPrivate={collections.find((collection) => collection.guid === field.value)?.isPrivate}
                    />
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {collections.map((collection) => (
                    <SelectItem key={collection.guid} value={collection.guid}>
                      {collection.name}
                      <PrivateLockIcon isPrivate={collection.isPrivate} />
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldDescription>{t("hub.run.collectionDescription")}</FieldDescription>
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="condition"
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor="raspberry-pi-run-condition">{t("hub.run.conditionLabel")}</FieldLabel>
              <Select value={field.value} onValueChange={(condition) => field.onChange(condition as CardCondition)}>
                <SelectTrigger id="raspberry-pi-run-condition" className="w-full">
                  <SelectValue>{tCards(`condition.names.${field.value}`)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {CARD_CONDITIONS.map((condition) => (
                    <SelectItem key={condition} value={condition}>
                      {tCards(`condition.names.${condition}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="autoFeed"
          render={({ field }) => (
            <Field orientation="horizontal">
              <FieldLabel htmlFor="raspberry-pi-run-auto-feed">{t("hub.run.autoFeedLabel")}</FieldLabel>
              <Switch id="raspberry-pi-run-auto-feed" checked={field.value} onCheckedChange={field.onChange} />
            </Field>
          )}
        />
      </form>
    </DynamicDialog>
  );
}
