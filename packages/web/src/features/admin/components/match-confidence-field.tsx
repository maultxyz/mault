import { SettingsSection } from "@/components/settings-section";
import { Button } from "@/components/ui/button";
import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import type { MatchConfidenceFieldProps } from "@/lib/interfaces/admin";
import { IconRestore } from "@tabler/icons-react";
import { useId } from "react";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function MatchConfidenceField({ form, onRestoreDefaults }: MatchConfidenceFieldProps) {
  const { t } = useTranslation("admin");
  const switchId = useId();
  const descriptionId = `${switchId}-description`;

  return (
    <SettingsSection
      heading={t("matchConfidence.heading")}
      description={t("matchConfidence.description")}
      action={
        <Button type="button" variant="outline" onClick={onRestoreDefaults}>
          <IconRestore />
          {t("appSettings.restoreDefaults")}
        </Button>
      }
    >
      <Field orientation="horizontal" className="items-start justify-between">
        <FieldContent>
          <FieldLabel htmlFor={switchId}>{t("matchConfidence.label")}</FieldLabel>
          <FieldDescription id={descriptionId}>{t("matchConfidence.hint")}</FieldDescription>
        </FieldContent>
        <Controller
          control={form.control}
          name="showsMatchConfidence"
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
    </SettingsSection>
  );
}
