import { EmptyState } from "@/components/empty-state";
import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { STORAGE_LABEL_SHEET_KINDS } from "@magic-vault/shared";
import type { StorageLabelSelectionProps } from "@/lib/interfaces/storage-labels";
import { IconBox } from "@tabler/icons-react";
import { useId } from "react";
import { Controller, useController } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function StorageLabelSelection({ form, locations }: StorageLabelSelectionProps) {
  const { t } = useTranslation("storage");
  const headingId = useId();
  const { field: sheetKindField } = useController({ control: form.control, name: "sheetKind" });
  const printsBatchDividers = sheetKindField.value === "batchDividers";
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        <h2 id={headingId} className="text-sm font-medium">
          {t("labels.form.kindLabel")}
        </h2>
        <ResponsiveSegmented
          label={t("labels.form.kindLabel")}
          items={STORAGE_LABEL_SHEET_KINDS.map((kind) => ({
            key: kind,
            label: t(`labels.form.kinds.${kind}`),
          }))}
          value={sheetKindField.value}
          onChange={sheetKindField.onChange}
        />
        {printsBatchDividers && (
          <p className="text-xs text-foreground/70">{t("labels.dividers.formDescription")}</p>
        )}
      </div>
      {printsBatchDividers && (
        <Field className="rounded-card border bg-card p-4 md:p-3">
          <FieldLabel htmlFor="storage-label-custom-dividers">
            {t("labels.dividers.customLabel")}
          </FieldLabel>
          <Textarea
            id="storage-label-custom-dividers"
            placeholder={t("labels.dividers.customPlaceholder")}
            {...form.register("customDividerText")}
          />
          <FieldDescription>{t("labels.dividers.customDescription")}</FieldDescription>
        </Field>
      )}
      {locations.length === 0 ? (
        <EmptyState icon={IconBox} title={t("page.emptyTitle")} description={t("page.emptyDescription")} />
      ) : (
        <Controller
          name="locationGuids"
          control={form.control}
          render={({ field }) => {
            const selectedGuids = new Set(field.value);
            const allSelected = selectedGuids.size === locations.length;
            const toggle = (locationGuid: string, checked: boolean) => {
              const next = new Set(selectedGuids);
              if (checked) next.add(locationGuid);
              else next.delete(locationGuid);
              field.onChange(locations.map((location) => location.guid).filter((guid) => next.has(guid)));
            };
            return (
              <fieldset className="flex flex-col gap-1 rounded-card border bg-card p-2">
                <div className="flex items-center justify-between gap-1.5 pl-2">
                  <legend className="text-sm font-medium tabular-nums">
                    {t("labels.form.locations", { count: selectedGuids.size })}
                  </legend>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => field.onChange(allSelected ? [] : locations.map((location) => location.guid))}
                  >
                    {allSelected ? t("labels.form.selectNone") : t("labels.form.selectAll")}
                  </Button>
                </div>
                <ul className="flex flex-col">
                  {locations.map((location) => {
                    const checkboxId = `storage-label-location-${location.guid}`;
                    return (
                      <li key={location.guid}>
                        <Field
                          orientation="horizontal"
                          className="rounded-md px-2 py-1.5 hover:bg-foreground/6"
                        >
                          <Checkbox
                            id={checkboxId}
                            checked={selectedGuids.has(location.guid)}
                            onCheckedChange={(checked) => toggle(location.guid, checked === true)}
                          />
                          <FieldLabel htmlFor={checkboxId} className="min-w-0 flex-1 truncate font-normal">
                            {location.name}
                          </FieldLabel>
                        </Field>
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
            );
          }}
        />
      )}
    </section>
  );
}
