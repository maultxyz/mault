import { ConfirmDialog } from "@/components/confirm-dialog";
import { SettingsSection } from "@/components/settings-section";
import { Button } from "@/components/ui/button";
import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { clearDataSection } from "@/features/admin/api/app-settings";
import type { DataSectionSwitchesProps } from "@/lib/interfaces/admin";
import { requestWithToasts } from "@/lib/request-with-toasts";
import { ADMIN_DATA_SECTION_KEYS } from "@/lib/constants/match-validations";
import type { DataSectionKey } from "@magic-vault/shared";
import { IconRestore, IconTrash } from "@tabler/icons-react";
import { useId, useState } from "react";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function DataSectionSwitches({
  form,
  savedDataSections,
  onRestoreDefaults,
}: DataSectionSwitchesProps) {
  const { t } = useTranslation("admin");
  const idPrefix = useId();
  const [sectionToClear, setSectionToClear] = useState<DataSectionKey | null>(null);
  const [isClearing, setIsClearing] = useState(false);

  const clearStoredData = async (key: DataSectionKey) => {
    setIsClearing(true);
    await requestWithToasts(() => clearDataSection(key), {
      successMessage: t("dataSections.clearStarted"),
      failureMessage: t("dataSections.clearFailed"),
      onSuccess: () => setSectionToClear(null),
    });
    setIsClearing(false);
  };

  return (
    <SettingsSection
      heading={t("dataSections.heading")}
      description={t("dataSections.description")}
      action={
        <Button type="button" variant="outline" onClick={onRestoreDefaults}>
          <IconRestore />
          {t("appSettings.restoreDefaults")}
        </Button>
      }
    >
      {ADMIN_DATA_SECTION_KEYS.map((key) => {
        const switchId = `${idPrefix}-${key}`;
        const descriptionId = `${switchId}-description`;
        const isSavedAsOff = savedDataSections?.[key] === false;
        return (
          <Field key={key} orientation="horizontal" className="items-start justify-between">
            <FieldContent>
              <FieldLabel htmlFor={switchId}>{t(`dataSections.sections.${key}.label`)}</FieldLabel>
              <FieldDescription id={descriptionId}>
                {t(`dataSections.sections.${key}.description`)}
              </FieldDescription>
              {isSavedAsOff && (
                <div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSectionToClear(key)}
                  >
                    <IconTrash />
                    {t(`dataSections.sections.${key}.clear`)}
                  </Button>
                </div>
              )}
            </FieldContent>
            <Controller
              control={form.control}
              name={`dataSections.${key}`}
              render={({ field }) => (
                <Switch
                  id={switchId}
                  aria-describedby={descriptionId}
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </Field>
        );
      })}
      <ConfirmDialog
        open={sectionToClear !== null}
        onOpenChange={(open) => {
          if (!open) setSectionToClear(null);
        }}
        title={sectionToClear ? t(`dataSections.sections.${sectionToClear}.clear`) : ""}
        description={
          sectionToClear ? t(`dataSections.sections.${sectionToClear}.clearConfirm`) : ""
        }
        confirmLabel={t("dataSections.clearConfirmLabel")}
        cancelLabel={t("cancel")}
        isPending={isClearing}
        destructive
        onConfirm={() => {
          if (sectionToClear) void clearStoredData(sectionToClear);
        }}
      />
    </SettingsSection>
  );
}
