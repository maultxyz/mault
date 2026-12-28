import {
  ORG_EVENT_ACTIVITIES,
  ORG_EVENT_PRIZES_MAX_LENGTH,
  ORG_EVENT_SHORT_DETAIL_MAX_LENGTH,
  hasOrgEventField,
} from "@magic-vault/shared";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AppText } from "@/components/ui/app-text";
import { SwitchRow } from "@/components/ui/switch-row";
import { TextField } from "@/components/ui/text-field";
import { ORG_EVENT_TEXT_FIELDS } from "@/lib/constants/org-events";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { OrgEventKindFieldsProps } from "@/lib/interfaces/org-events";

export function OrgEventKindFields({ control }: OrgEventKindFieldsProps) {
  const { t } = useTranslation();
  const kind = useWatch({ control, name: "kind" });

  return (
    <>
      {hasOrgEventField(kind, "activities") ? (
        <Controller
          control={control}
          name="activities"
          render={({ field }) => (
            <>
              <AppText weight="semibold" accessibilityRole="header">
                {t("settings.orgEvents.activitiesLabel")}
              </AppText>
              {ORG_EVENT_ACTIVITIES.map((activity) => (
                <SwitchRow
                  key={activity}
                  title={t(`settings.orgEvents.activities.${activity}`)}
                  value={field.value.includes(activity)}
                  onValueChange={(isOn) =>
                    field.onChange(
                      isOn ? [...field.value, activity] : field.value.filter((other) => other !== activity),
                    )
                  }
                />
              ))}
            </>
          )}
        />
      ) : null}
      {ORG_EVENT_TEXT_FIELDS.filter((name) => hasOrgEventField(kind, name)).map((name) => (
        <Controller
          key={name}
          control={control}
          name={name}
          render={({ field, fieldState }) => (
            <TextField
              label={t(`settings.orgEvents.${name}Label`)}
              placeholder={
                name === "game" || name === "maxPlayers" ? undefined : t(`settings.orgEvents.${name}Placeholder`)
              }
              value={field.value}
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              multiline={name === "prizes"}
              keyboardType={name === "maxPlayers" ? "number-pad" : "default"}
              maxLength={
                name === "prizes"
                  ? ORG_EVENT_PRIZES_MAX_LENGTH
                  : name === "maxPlayers"
                    ? 4
                    : ORG_EVENT_SHORT_DETAIL_MAX_LENGTH
              }
              error={translateFormErrorMessage(t, fieldState.error?.message)}
            />
          )}
        />
      ))}
    </>
  );
}
