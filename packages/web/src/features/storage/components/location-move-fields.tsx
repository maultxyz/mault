import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MoveTargetSelect } from "@/features/storage/components/move-target-select";
import { EMPTY_BIN_NEW_LOCATION } from "@/lib/constants/storage";
import type { LocationMoveFieldsProps } from "@/lib/interfaces/storage";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function LocationMoveFields({
  form,
  locations,
  showLocations = true,
  collections = [],
  idPrefix,
}: LocationMoveFieldsProps) {
  const { t } = useTranslation("storage");
  const locationGuid = form.watch("locationGuid");

  const hasCollections = collections.length > 0;

  return (
    <>
      <Controller
        name="locationGuid"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid || undefined}>
            <FieldLabel htmlFor={`${idPrefix}-location`}>
              {hasCollections
                ? t("moveDialog.targetLabel")
                : t("emptyDialog.locationLabel")}
            </FieldLabel>
            <MoveTargetSelect
              id={`${idPrefix}-location`}
              value={field.value}
              onValueChange={field.onChange}
              locations={locations}
              showLocations={showLocations}
              collections={collections}
              offersNewLocation
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      {locationGuid === EMPTY_BIN_NEW_LOCATION && (
        <Controller
          name="newName"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor={`${idPrefix}-new-location`}>
                {t("emptyDialog.newLocationName")}
              </FieldLabel>
              <Input
                {...field}
                id={`${idPrefix}-new-location`}
                placeholder={t("emptyDialog.newLocationPlaceholder")}
                aria-invalid={fieldState.invalid}
                autoFocus
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      )}
    </>
  );
}
