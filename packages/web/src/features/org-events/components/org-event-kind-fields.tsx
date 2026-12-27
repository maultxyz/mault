import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { gamesQueryOptions } from "@/features/games/api/games";
import type { OrgEventKindFieldsProps } from "@/lib/interfaces/org-events";
import {
  ORG_EVENT_ACTIVITIES,
  ORG_EVENT_FORMAT_SUGGESTIONS,
  ORG_EVENT_PRIZES_MAX_LENGTH,
  ORG_EVENT_SHORT_DETAIL_MAX_LENGTH,
  hasOrgEventField,
  type OrgEventKindField,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function OrgEventKindFields({ form, formId }: OrgEventKindFieldsProps) {
  const { t } = useTranslation("org-profile");
  const {
    control,
    register,
    formState: { errors },
  } = form;
  const kind = useWatch({ control, name: "kind" });
  const games = useQuery(gamesQueryOptions);
  const id = (name: string) => `${formId}-${name}`;
  const has = (field: OrgEventKindField) => hasOrgEventField(kind, field);

  return (
    <>
      {has("booth") && (
        <Field data-invalid={!!errors.booth}>
          <Label htmlFor={id("booth")}>{t("events.boothLabel")}</Label>
          <Input
            id={id("booth")}
            maxLength={ORG_EVENT_SHORT_DETAIL_MAX_LENGTH}
            placeholder={t("events.boothPlaceholder")}
            {...register("booth")}
          />
          <FieldError errors={[errors.booth]} />
        </Field>
      )}
      {has("activities") && (
        <Controller
          control={control}
          name="activities"
          render={({ field }) => (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-control font-medium">
                {t("events.activitiesLabel")}
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {ORG_EVENT_ACTIVITIES.map((activity) => (
                  <Label key={activity} className="font-normal">
                    <Checkbox
                      checked={field.value.includes(activity)}
                      onCheckedChange={(isChecked) =>
                        field.onChange(
                          isChecked
                            ? [...field.value, activity]
                            : field.value.filter((other) => other !== activity),
                        )
                      }
                    />
                    {t(`events.activities.${activity}`)}
                  </Label>
                ))}
              </div>
            </fieldset>
          )}
        />
      )}
      <div className="grid gap-x-3 gap-y-4 empty:hidden sm:grid-cols-2">
        {has("game") && (
          <Field data-invalid={!!errors.game}>
            <Label htmlFor={id("game")}>{t("events.gameLabel")}</Label>
            <Input
              id={id("game")}
              list={id("games")}
              maxLength={ORG_EVENT_SHORT_DETAIL_MAX_LENGTH}
              {...register("game")}
            />
            <datalist id={id("games")}>
              {games.data?.map((game) => <option key={game.guid} value={game.name} />)}
            </datalist>
            <FieldError errors={[errors.game]} />
          </Field>
        )}
        {has("format") && (
          <Field data-invalid={!!errors.format}>
            <Label htmlFor={id("format")}>{t("events.formatLabel")}</Label>
            <Input
              id={id("format")}
              list={id("formats")}
              maxLength={ORG_EVENT_SHORT_DETAIL_MAX_LENGTH}
              placeholder={t("events.formatPlaceholder")}
              {...register("format")}
            />
            <datalist id={id("formats")}>
              {ORG_EVENT_FORMAT_SUGGESTIONS.map((format) => (
                <option key={format} value={format} />
              ))}
            </datalist>
            <FieldError errors={[errors.format]} />
          </Field>
        )}
        {has("entryFee") && (
          <Field data-invalid={!!errors.entryFee}>
            <Label htmlFor={id("fee")}>{t("events.entryFeeLabel")}</Label>
            <Input
              id={id("fee")}
              maxLength={ORG_EVENT_SHORT_DETAIL_MAX_LENGTH}
              placeholder={t("events.entryFeePlaceholder")}
              {...register("entryFee")}
            />
            <FieldError errors={[errors.entryFee]} />
          </Field>
        )}
        {has("maxPlayers") && (
          <Field data-invalid={!!errors.maxPlayers}>
            <Label htmlFor={id("players")}>{t("events.maxPlayersLabel")}</Label>
            <Input id={id("players")} inputMode="numeric" maxLength={4} {...register("maxPlayers")} />
            <FieldError errors={[errors.maxPlayers]} />
          </Field>
        )}
      </div>
      {has("prizes") && (
        <Field data-invalid={!!errors.prizes}>
          <Label htmlFor={id("prizes")}>{t("events.prizesLabel")}</Label>
          <Textarea
            id={id("prizes")}
            maxLength={ORG_EVENT_PRIZES_MAX_LENGTH}
            placeholder={t("events.prizesPlaceholder")}
            {...register("prizes")}
          />
          <FieldError errors={[errors.prizes]} />
        </Field>
      )}
    </>
  );
}
