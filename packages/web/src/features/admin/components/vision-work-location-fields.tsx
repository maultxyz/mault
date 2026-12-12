import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { SettingsSection } from "@/components/settings-section";
import { Button } from "@/components/ui/button";
import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field";
import type { VisionWorkLocationFieldsProps } from "@/lib/interfaces/admin";
import {
  VISION_WORK_KINDS,
  VISION_WORK_LOCATIONS,
  type VisionWorkLocation,
} from "@magic-vault/shared";
import { IconRestore } from "@tabler/icons-react";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function VisionWorkLocationFields({ form, onRestoreDefaults }: VisionWorkLocationFieldsProps) {
  const { t } = useTranslation("admin");
  const locationItems = VISION_WORK_LOCATIONS.map((location) => ({
    key: location,
    label: t(`visionWork.locations.${location}`),
  }));

  return (
    <SettingsSection
      heading={t("visionWork.heading")}
      description={t("visionWork.description")}
      action={
        <Button type="button" variant="outline" onClick={onRestoreDefaults}>
          <IconRestore />
          {t("appSettings.restoreDefaults")}
        </Button>
      }
    >
      {VISION_WORK_KINDS.map((kind) => (
        <Field key={kind}>
          <FieldContent>
            <FieldLabel>{t(`visionWork.kinds.${kind}.label`)}</FieldLabel>
            <FieldDescription>{t(`visionWork.kinds.${kind}.description`)}</FieldDescription>
          </FieldContent>
          <Controller
            control={form.control}
            name={`visionWork.${kind}`}
            render={({ field }) => (
              <ResponsiveSegmented<VisionWorkLocation>
                items={locationItems}
                value={field.value}
                onChange={field.onChange}
                label={t(`visionWork.kinds.${kind}.label`)}
              />
            )}
          />
        </Field>
      ))}
    </SettingsSection>
  );
}
