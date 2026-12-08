import { LabelSetupPanel } from "@/components/label-print-layout";
import { LabelSheetOptionFields } from "@/components/label-sheet-option-fields";
import { Switch } from "@/components/ui/switch";
import { PRICING_SELLING_PATH } from "@/lib/constants/business";
import { LABEL_SHEET_TEMPLATES } from "@/lib/constants/label-sheets";
import type { PriceLabelSetupProps } from "@/lib/interfaces/price-labels";
import { isLabelRoll } from "@/lib/label-sheet";
import { useController } from "react-hook-form";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function PriceLabelSetup({ form }: PriceLabelSetupProps) {
  const { t } = useTranslation("business");
  const { t: tCommon } = useTranslation("common");
  const { field: showsPricesField } = useController({ control: form.control, name: "showsPrices" });
  const { field: showsBarcodesField } = useController({ control: form.control, name: "showsBarcodes" });
  const { field: templateField } = useController({ control: form.control, name: "templateId" });
  const { field: startPositionField, fieldState: startPositionState } = useController({
    control: form.control,
    name: "startPosition",
  });
  const printTip = tCommon(
    isLabelRoll(LABEL_SHEET_TEMPLATES[templateField.value])
      ? "labelSheets.rollPrintTip"
      : "labelSheets.printTip",
  );
  return (
    <LabelSetupPanel printTip={printTip}>
      <div data-tour="labels-sheet">
        <LabelSheetOptionFields
          idPrefix="price-label"
          templateId={templateField.value}
          onTemplateIdChange={templateField.onChange}
          startPositionField={startPositionField}
          startPositionError={startPositionState.error}
        />
      </div>
      <div data-tour="labels-prices" className="flex flex-col gap-3 border-t pt-3 md:gap-2 md:pt-2">
        <div className="grid gap-3 md:grid-cols-2 md:gap-x-4 md:gap-y-2">
          <label className="flex items-start justify-between gap-3">
            <span className="flex flex-col">
              <span className="text-control font-medium">{t("priceLabels.form.showPrices")}</span>
              <span className="text-xs text-foreground/70">{t("priceLabels.form.showPricesHint")}</span>
            </span>
            <Switch
              aria-label={t("priceLabels.form.showPrices")}
              checked={showsPricesField.value}
              onCheckedChange={showsPricesField.onChange}
            />
          </label>
          <label className="flex items-start justify-between gap-3">
            <span className="flex flex-col">
              <span className="text-control font-medium">{t("priceLabels.form.showBarcodes")}</span>
              <span className="text-xs text-foreground/70">{t("priceLabels.form.showBarcodesHint")}</span>
            </span>
            <Switch
              aria-label={t("priceLabels.form.showBarcodes")}
              checked={showsBarcodesField.value}
              onCheckedChange={showsBarcodesField.onChange}
            />
          </label>
        </div>
        {showsPricesField.value && (
          <p className="text-xs text-foreground/70">
            <Trans
              t={t}
              i18nKey="priceLabels.form.sellPriceHint"
              components={{
                settingsLink: (
                  <Link
                    to={PRICING_SELLING_PATH}
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  />
                ),
              }}
            />
          </p>
        )}
      </div>
    </LabelSetupPanel>
  );
}
