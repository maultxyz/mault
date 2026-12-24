import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useExportMarketplaces } from "@/features/business/api/use-marketplace-listings-enabled";
import { useOrg } from "@/features/companies/api/use-organization";
import {
  addCsvExportTemplate,
  csvExportTemplatesQueryOptions,
  updateCsvExportTemplate,
} from "@/features/csv-export-templates/api/csv-export-templates";
import { CsvExportColumnEditor } from "@/features/csv-export-templates/components/csv-export-column-editor";
import type { CsvExportTemplateDialogProps } from "@/lib/interfaces/csv-export-templates";
import { toast } from "@/lib/toast";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CSV_EXPORT_TEMPLATE_NAME_MAX_LENGTH,
  DEFAULT_CSV_EXPORT_TEMPLATE_COPY_COLUMNS,
  csvExportTemplateFormSchema,
  marketplaceByKey,
  type CsvExportTemplate,
  type CsvExportTemplateFormValues,
  type CsvExportTemplateInput,
  type Game,
} from "@magic-vault/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useId } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

function formValues(template: CsvExportTemplate | null, games: Game[]): CsvExportTemplateFormValues {
  if (template) {
    return {
      name: template.name,
      gameGuid: template.gameGuid,
      marketplace: template.marketplace ?? null,
      columns: template.columns.map((column) => ({ ...column, header: column.header ?? "" })),
    };
  }
  return {
    name: "",
    gameGuid: games[0]?.guid ?? "",
    marketplace: null,
    columns: DEFAULT_CSV_EXPORT_TEMPLATE_COPY_COLUMNS.map((key) => ({ source: "copy" as const, key, header: "" })),
  };
}

function toInput(values: CsvExportTemplateFormValues, sendsMarketplace: boolean): CsvExportTemplateInput {
  return {
    name: values.name,
    gameGuid: values.gameGuid,
    ...(sendsMarketplace ? { marketplace: values.marketplace } : {}),
    columns: values.columns.map((column) => ({
      source: column.source,
      key: column.key,
      header: column.header.trim() || null,
    })),
  };
}

export function CsvExportTemplateDialog({ open, onOpenChange, template, games }: CsvExportTemplateDialogProps) {
  const { t } = useTranslation("settings");
  const { activeOrg } = useOrg();
  const queryClient = useQueryClient();
  const marketplaces = useExportMarketplaces();
  const nameId = useId();
  const marketplaceLabelId = useId();
  const marketplaceDescriptionId = useId();
  const gameLabelId = useId();
  const columnsHeadingId = useId();
  const {
    control,
    register,
    handleSubmit,
    reset,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<CsvExportTemplateFormValues>({
    resolver: zodResolver(csvExportTemplateFormSchema),
    defaultValues: formValues(template, games),
  });
  const gameGuid = useWatch({ control, name: "gameGuid" });
  const game = games.find((candidate) => candidate.guid === gameGuid);

  useEffect(() => {
    if (open) reset(formValues(template, games));
  }, [open, template, games, reset]);

  const save = useMutation({
    mutationFn: (input: CsvExportTemplateInput) =>
      template ? updateCsvExportTemplate(template.guid, input) : addCsvExportTemplate(input),
    onSuccess: (result) => {
      if (!result.success || !result.data) {
        toast.error(result.message || t("csvExports.dialog.saveFailed"));
        return;
      }
      queryClient.setQueryData(csvExportTemplatesQueryOptions(activeOrg?.id, true).queryKey, result.data);
      onOpenChange(false);
    },
    onError: () => toast.error(t("csvExports.dialog.saveFailed")),
  });

  const changeGame = (nextGameGuid: string) => {
    setValue("gameGuid", nextGameGuid);
    setValue(
      "columns",
      getValues("columns").filter((column) => column.source === "copy"),
    );
  };

  return (
    <Dialog drawerOnMobile={false} open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <form
          onSubmit={handleSubmit((values) => save.mutate(toInput(values, marketplaces.length > 0)))}
          className="flex flex-col gap-5 md:gap-4"
        >
          <DialogHeader>
            <DialogTitle>
              {template ? t("csvExports.dialog.editTitle") : t("csvExports.dialog.addTitle")}
            </DialogTitle>
            <DialogDescription>{t("csvExports.dialog.description")}</DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <Field data-invalid={!!errors.name} className="flex-1">
              <Label htmlFor={nameId}>{t("csvExports.dialog.name")}</Label>
              <Input
                id={nameId}
                autoFocus
                maxLength={CSV_EXPORT_TEMPLATE_NAME_MAX_LENGTH}
                {...register("name")}
              />
              <FieldError errors={[errors.name]} />
            </Field>
            <Field className="sm:w-56">
              <Label id={gameLabelId}>{t("csvExports.dialog.game")}</Label>
              <Controller
                control={control}
                name="gameGuid"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    disabled={!!template}
                    onValueChange={(value) => {
                      if (typeof value === "string" && value !== field.value) changeGame(value);
                    }}
                  >
                    <SelectTrigger aria-labelledby={gameLabelId}>
                      <SelectValue>{game?.name ?? template?.gameName ?? null}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {games.map((candidate) => (
                        <SelectItem key={candidate.guid} value={candidate.guid}>
                          {candidate.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {template && (
                <p className="text-xs text-foreground/70">{t("csvExports.dialog.gameLocked")}</p>
              )}
            </Field>
          </div>

          {marketplaces.length > 0 && (
            <Field>
              <Label id={marketplaceLabelId}>{t("csvExports.dialog.marketplace")}</Label>
              <Controller
                control={control}
                name="marketplace"
                render={({ field }) => (
                  <Select
                    value={field.value ?? ""}
                    onValueChange={(value) => field.onChange(marketplaceByKey(value)?.key ?? null)}
                  >
                    <SelectTrigger aria-labelledby={marketplaceLabelId} aria-describedby={marketplaceDescriptionId}>
                      <SelectValue>
                        {marketplaceByKey(field.value)?.name ?? t("csvExports.dialog.marketplaceNone")}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">{t("csvExports.dialog.marketplaceNone")}</SelectItem>
                      {marketplaces.map((marketplace) => (
                        <SelectItem key={marketplace.key} value={marketplace.key}>
                          {marketplace.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <p id={marketplaceDescriptionId} className="text-xs text-foreground/70">
                {t("csvExports.dialog.marketplaceDescription")}
              </p>
            </Field>
          )}

          <section aria-labelledby={columnsHeadingId} className="flex flex-col gap-3 md:gap-2">
            <div className="flex flex-col gap-0.5">
              <h3 id={columnsHeadingId} className="text-sm font-semibold">
                {t("csvExports.dialog.columnsHeading")}
              </h3>
              <p className="text-xs text-foreground/70">{t("csvExports.dialog.columnsDescription")}</p>
            </div>
            <CsvExportColumnEditor control={control} register={register} game={game} />
          </section>

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              {t("csvExports.dialog.cancel")}
            </DialogClose>
            <Button type="submit" disabled={save.isPending}>
              {t("csvExports.dialog.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
