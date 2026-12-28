import { CSV_IMPORT_NAME_MAX_LENGTH } from "@magic-vault/shared";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AppText } from "@/components/ui/app-text";
import { CollapsibleSection } from "@/components/ui/collapsible-section";
import { Surface } from "@/components/ui/surface";
import { TextField } from "@/components/ui/text-field";
import { PickImportLines } from "@/features/business/components/pick-import-lines";
import { SPACING } from "@/lib/constants/theme";
import type { PickImportOrderCardProps } from "@/lib/interfaces/business";

export function PickImportOrderCard({ control, order, index, isNameEditable }: PickImportOrderCardProps) {
  const { t } = useTranslation();
  const name = order.reference ?? t("business.pickImport.review.noOrder");
  const quantity = order.lines.reduce((sum, line) => sum + line.quantity, 0);
  return (
    <Surface style={{ gap: SPACING.sm }}>
      {isNameEditable ? (
        <Controller
          control={control}
          name={`orderNames.${index}`}
          render={({ field }) => (
            <TextField
              label={t("business.pickImport.review.orderName", { name })}
              placeholder={name}
              value={field.value ?? ""}
              maxLength={CSV_IMPORT_NAME_MAX_LENGTH}
              onBlur={field.onBlur}
              onChangeText={field.onChange}
            />
          )}
        />
      ) : (
        <AppText weight="medium">{name}</AppText>
      )}
      <AppText size="xs" tone="secondary">
        {[
          t("business.pickImport.orders.lineCount", { count: order.lines.length }),
          t("business.pickImport.orders.quantity", { count: quantity }),
        ].join(" · ")}
      </AppText>
      <CollapsibleSection title={t("business.pickImport.review.showCards")}>
        <PickImportLines lines={order.lines} />
      </CollapsibleSection>
    </Surface>
  );
}
