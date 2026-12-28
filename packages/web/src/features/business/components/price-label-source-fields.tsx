import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { intakeLotsQueryOptions } from "@/features/business/api/business";
import { useCollections } from "@/features/collections/api/use-collections";
import { storageLocationsQueryOptions } from "@/features/storage/api/storage-locations";
import {
  PRICE_LABEL_INTAKE_LOTS_PAGE,
  PRICE_LABEL_SOURCE_GUID_PARAM,
  PRICE_LABEL_SOURCE_PARAM,
} from "@/lib/constants/price-labels";
import type {
  PriceLabelSourceFieldsProps,
  PriceLabelSourceOption,
} from "@/lib/interfaces/price-labels";
import { PRICE_LABEL_SOURCES, type PriceLabelSource } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useController, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

export function PriceLabelSourceFields({ form, orgId, loadedSourceName }: PriceLabelSourceFieldsProps) {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const [, setSearchParams] = useSearchParams();
  const { collections } = useCollections();
  const source = useWatch({ control: form.control, name: "source" });
  const { data: locations = [] } = useQuery({
    ...storageLocationsQueryOptions(orgId),
    enabled: source === "location",
  });
  const { data: lotPage } = useQuery({
    ...intakeLotsQueryOptions(orgId, PRICE_LABEL_INTAKE_LOTS_PAGE),
    enabled: source === "lot",
  });
  const { field: sourceField } = useController({ control: form.control, name: "source" });
  const { field: sourceGuidField } = useController({ control: form.control, name: "sourceGuid" });

  const sourceOptions: PriceLabelSourceOption[] =
    source === "collection"
      ? collections.map((collection) => ({ guid: collection.guid, name: collection.name }))
      : source === "location"
        ? locations.map((location) => ({ guid: location.guid, name: location.name }))
        : (lotPage?.items ?? []).map((lot) => ({ guid: lot.guid, name: lot.customerName }));
  const selectedSourceName =
    sourceOptions.find((option) => option.guid === sourceGuidField.value)?.name ?? loadedSourceName;
  if (
    sourceGuidField.value &&
    selectedSourceName &&
    !sourceOptions.some((option) => option.guid === sourceGuidField.value)
  ) {
    sourceOptions.unshift({ guid: sourceGuidField.value, name: selectedSourceName });
  }

  const rememberSource = (nextSource: PriceLabelSource, nextGuid: string) =>
    setSearchParams(
      nextGuid
        ? { [PRICE_LABEL_SOURCE_PARAM]: nextSource, [PRICE_LABEL_SOURCE_GUID_PARAM]: nextGuid }
        : { [PRICE_LABEL_SOURCE_PARAM]: nextSource },
      { replace: true },
    );
  const changeSource = (nextSource: PriceLabelSource) => {
    rememberSource(nextSource, "");
    sourceField.onChange(nextSource);
    form.setValue("sourceGuid", "");
    form.setValue("deselectedScanIds", []);
    form.setValue("customPrices", {});
  };
  const changeSourceGuid = (nextGuid: string) => {
    rememberSource(source, nextGuid);
    sourceGuidField.onChange(nextGuid);
    form.setValue("deselectedScanIds", []);
    form.setValue("customPrices", {});
  };

  return (
    <div data-tour="labels-source" className="grid gap-3 md:gap-2">
      {isMobile ? (
        <ResponsiveSegmented<PriceLabelSource>
          label={t("priceLabels.form.source")}
          items={PRICE_LABEL_SOURCES.map((sourceOption) => ({
            key: sourceOption,
            label: t(`priceLabels.sources.${sourceOption}`),
          }))}
          value={source}
          onChange={changeSource}
        />
      ) : (
        <Field>
          <FieldLabel htmlFor="price-label-source">{t("priceLabels.form.source")}</FieldLabel>
          <Select
            value={source}
            onValueChange={(value) => {
              if (value) changeSource(value as PriceLabelSource);
            }}
          >
            <SelectTrigger id="price-label-source" className="w-full">
              <SelectValue>{t(`priceLabels.sources.${source}`)}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {PRICE_LABEL_SOURCES.map((sourceOption) => (
                <SelectItem key={sourceOption} value={sourceOption}>
                  {t(`priceLabels.sources.${sourceOption}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}
      <Field>
        <FieldLabel htmlFor="price-label-source-item">
          {t(`priceLabels.sourceItems.${source}`)}
        </FieldLabel>
        <Select
          value={sourceGuidField.value || null}
          onValueChange={(value) => {
            if (value) changeSourceGuid(value);
          }}
        >
          <SelectTrigger id="price-label-source-item" className="w-full">
            <SelectValue>
              {selectedSourceName ?? t(`priceLabels.sourcePlaceholders.${source}`)}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {sourceOptions.map((option) => (
              <SelectItem key={option.guid} value={option.guid}>
                {option.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </div>
  );
}
