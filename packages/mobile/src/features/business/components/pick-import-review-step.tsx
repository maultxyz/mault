import {
  isSalesChannel,
  ORDER_NAME_MAX_LENGTH,
  PICK_IMPORT_COMPOSITIONS,
  PICK_IMPORT_CREATE_MODES,
} from "@magic-vault/shared";
import { useState } from "react";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Surface } from "@/components/ui/surface";
import { TextField } from "@/components/ui/text-field";
import { OptionPickerField } from "@/features/business/components/option-picker-field";
import { PickImportLines } from "@/features/business/components/pick-import-lines";
import { PickImportOrderCard } from "@/features/business/components/pick-import-order-card";
import { salesChannelOptions } from "@/features/business/lib/sales-channel-options";
import { PICK_IMPORT_COMPOSITION_KEYS, PICK_IMPORT_SHOWN_ORDERS_STEP } from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { PickImportReviewStepProps } from "@/lib/interfaces/business";

export function PickImportReviewStep({
  control,
  columns,
  composed,
  plainListLines,
  asksForSalesChannel,
}: PickImportReviewStepProps) {
  const { t } = useTranslation();
  const createMode = useWatch({ control, name: "createMode" });
  const [shownOrderCount, setShownOrderCount] = useState<number>(PICK_IMPORT_SHOWN_ORDERS_STEP);
  const { mapping, table } = columns;
  const orders = composed?.orders ?? [];
  const composition = mapping?.composition ?? "single";
  const hasManyOrders = composition !== "single" && orders.length > 1;
  const createsOnePick = !hasManyOrders || createMode === "together";
  const orderColumnIndex = mapping?.columns.orderRef;
  const orderColumn =
    orderColumnIndex === undefined
      ? null
      : table.headers[orderColumnIndex]?.trim() ||
        t("business.pickImport.columns.columnNumber", { index: orderColumnIndex + 1 });
  const compositions = PICK_IMPORT_COMPOSITIONS.filter((option) => option !== "reference" || orderColumn !== null);
  const notes = composed
    ? [
        composed.skippedRows > 0
          ? t("business.pickImport.orders.skippedRows", { count: composed.skippedRows })
          : null,
        composed.emptyOrders > 0
          ? t("business.pickImport.orders.emptyOrders", { count: composed.emptyOrders })
          : null,
        composed.conflicts.length > 0
          ? t("business.pickImport.orders.conflicts", { count: composed.conflicts.length })
          : null,
        composed.unrecognizedLanguages.length > 0
          ? t("business.pickImport.orders.unrecognizedLanguages", { values: composed.unrecognizedLanguages.join(", ") })
          : null,
      ].filter((note) => note !== null)
    : [];

  return (
    <>
      {mapping ? (
        <OptionPickerField
          label={t("business.pickImport.review.split.legend")}
          hint={
            orderColumn === null
              ? t("business.pickImport.review.split.referenceDisabled")
              : t(`business.pickImport.review.split.${PICK_IMPORT_COMPOSITION_KEYS[composition]}Hint`)
          }
          placeholder={t("business.pickImport.review.split.single")}
          options={compositions.map((option) => ({
            value: option,
            label:
              option === "reference" && orderColumn
                ? t("business.pickImport.review.split.referenceWithColumn", { column: orderColumn })
                : t(`business.pickImport.review.split.${PICK_IMPORT_COMPOSITION_KEYS[option]}`),
            description: t(`business.pickImport.review.split.${PICK_IMPORT_COMPOSITION_KEYS[option]}Hint`),
          }))}
          selected={[composition]}
          onSelect={(value) => {
            const next = compositions.find((option) => option === value);
            if (next) columns.chooseComposition(next);
          }}
        />
      ) : null}
      {hasManyOrders ? (
        <Controller
          control={control}
          name="createMode"
          render={({ field }) => (
            <OptionPickerField
              label={t("business.pickImport.review.create.legend")}
              hint={t(`business.pickImport.review.create.${field.value}Hint`)}
              placeholder={t("business.pickImport.review.create.together")}
              options={PICK_IMPORT_CREATE_MODES.map((mode) => ({
                value: mode,
                label: t(`business.pickImport.review.create.${mode}`),
                description: t(`business.pickImport.review.create.${mode}Hint`),
              }))}
              selected={[field.value]}
              onSelect={field.onChange}
            />
          )}
        />
      ) : null}
      {createsOnePick ? (
        <Controller
          control={control}
          name="pickName"
          render={({ field, fieldState }) => (
            <TextField
              label={t("business.pickImport.review.pickName")}
              placeholder={
                hasManyOrders
                  ? t("business.pickImport.batchName", { count: orders.length })
                  : (orders[0]?.reference ?? t("business.pickImport.importedName", { index: 1 }))
              }
              value={field.value}
              maxLength={ORDER_NAME_MAX_LENGTH}
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              error={fieldState.error ? translateFormErrorMessage(t, fieldState.error.message) : undefined}
            />
          )}
        />
      ) : null}
      {asksForSalesChannel ? (
        <Controller
          control={control}
          name="salesChannel"
          render={({ field, fieldState }) => (
            <View style={{ gap: SPACING.xs }}>
              <OptionPickerField
                label={t("business.salesChannels.label")}
                hint={t("business.salesChannels.hint")}
                placeholder={t("business.salesChannels.choose")}
                options={salesChannelOptions(t)}
                selected={field.value ? [field.value] : []}
                onSelect={(value) => field.onChange(isSalesChannel(value) ? value : null)}
              />
              {fieldState.error ? (
                <AppText size="sm" tone="destructive" accessibilityRole="alert">
                  {translateFormErrorMessage(t, fieldState.error.message)}
                </AppText>
              ) : null}
            </View>
          )}
        />
      ) : null}
      {notes.length > 0 ? <Callout tone="info" title={notes.join(" · ")} /> : null}
      {mapping ? (
        <View style={{ gap: SPACING.sm }}>
          <AppText weight="semibold" accessibilityRole="header">
            {t("business.pickImport.review.orders", { count: orders.length })}
          </AppText>
          {composition !== "single" ? (
            <AppText size="sm" tone="secondary">
              {t("business.pickImport.review.ordersHint")}
            </AppText>
          ) : null}
          {orders.slice(0, shownOrderCount).map((order, index) => (
            <PickImportOrderCard
              key={index}
              control={control}
              order={order}
              index={index}
              isNameEditable={composition !== "single"}
            />
          ))}
          {orders.length > shownOrderCount ? (
            <Button
              variant="secondary"
              label={t("business.showMore")}
              onPress={() => setShownOrderCount((count) => count + PICK_IMPORT_SHOWN_ORDERS_STEP)}
            />
          ) : null}
        </View>
      ) : (
        <Surface style={{ gap: SPACING.sm }}>
          <AppText weight="semibold" accessibilityRole="header">
            {t("business.pickImport.review.cards", { count: plainListLines.length })}
          </AppText>
          <PickImportLines lines={plainListLines} />
        </Surface>
      )}
    </>
  );
}
