import { zodResolver } from "@hookform/resolvers/zod";
import {
  addOrderLines,
  isSalesChannel,
  orderEditSchema,
  orderLineLabel,
  parseOrderImport,
  toOrderLineInput,
  TRADE_SALES_CHANNEL,
  type OrderEditFormValues,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { IconButton } from "@/components/ui/icon-button";
import { NumberTextField } from "@/components/ui/number-text-field";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { SelectField } from "@/components/ui/select-field";
import { Surface } from "@/components/ui/surface";
import { TextField } from "@/components/ui/text-field";
import { orderQueryOptions, updateOrder } from "@/features/business/api/business";
import { useBusinessAction } from "@/features/business/api/use-business-action";
import { useSalesChannelsEnabled } from "@/features/business/api/use-sales-channels-enabled";
import { salesChannelOptions } from "@/features/business/lib/sales-channel-options";
import { useConditionScale } from "@/hooks/use-condition-grades";
import { useTheme } from "@/hooks/use-theme";
import { ORDER_EDIT_DEFAULT_VALUES } from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import { translateFormErrorMessage } from "@/lib/form-validation";

export default function OrderEditScreen() {
  const { guid } = useLocalSearchParams<{ guid: string }>();
  const { t } = useTranslation();
  const colors = useTheme();
  const order = useQuery(orderQueryOptions(guid));
  const { run } = useBusinessAction();
  const conditionScale = useConditionScale();
  const hasSalesChannels = useSalesChannelsEnabled();
  const [isSalesChannelSheetOpen, setIsSalesChannelSheetOpen] = useState(false);
  const form = useForm<OrderEditFormValues>({
    resolver: zodResolver(orderEditSchema),
    defaultValues: ORDER_EDIT_DEFAULT_VALUES,
  });
  const { fields, replace, remove } = useFieldArray({ control: form.control, name: "lines" });
  const cardsToAdd = useWatch({ control: form.control, name: "cardsToAdd" });
  const linesToAdd = parseOrderImport(cardsToAdd, conditionScale).lines;
  const detail = order.data;
  const editsSalesChannel = hasSalesChannels && !!detail && detail.salesChannel !== TRADE_SALES_CHANNEL;
  const loadedGuid = useRef<string | null>(null);

  useEffect(() => {
    if (!detail || loadedGuid.current === detail.guid) return;
    loadedGuid.current = detail.guid;
    form.reset({
      name: detail.name,
      salesChannel: isSalesChannel(detail.salesChannel) ? detail.salesChannel : null,
      lines: detail.lines.map(toOrderLineInput),
      cardsToAdd: "",
    });
  }, [detail, form]);

  const addCards = () => {
    replace(addOrderLines(form.getValues("lines"), linesToAdd));
    form.setValue("cardsToAdd", "");
  };

  const submit = form.handleSubmit(async (values) => {
    const saved = await run(
      () =>
        updateOrder(guid, {
          name: values.name,
          ...(editsSalesChannel ? { salesChannel: values.salesChannel ?? null } : {}),
          lines: addOrderLines(values.lines, parseOrderImport(values.cardsToAdd, conditionScale).lines),
        }),
      t("business.order.edited"),
    );
    if (saved) router.back();
  });
  const linesError = form.formState.errors.lines?.message ?? form.formState.errors.lines?.root?.message;

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader title={t("business.order.editTitle")} subtitle={detail?.name ?? null} onBack={() => router.back()} />
      <PinnedActionsLayout
        actions={
          detail ? (
            <Button
              size="lg"
              label={t("business.order.saveEdit")}
              loading={form.formState.isSubmitting}
              onPress={() => void submit()}
            />
          ) : null
        }
      >
        {order.isPending ? (
          <FormSkeleton />
        ) : !detail ? (
          <QueryErrorState error={order.error} onRetry={() => void order.refetch()} isRetrying={order.isFetching} />
        ) : (
          <>
            <Controller
              control={form.control}
              name="name"
              render={({ field, fieldState }) => (
                <TextField
                  label={t("business.picks.nameLabel")}
                  value={field.value}
                  onBlur={field.onBlur}
                  onChangeText={field.onChange}
                  error={fieldState.error ? translateFormErrorMessage(t, fieldState.error.message) : undefined}
                />
              )}
            />
            {editsSalesChannel ? (
              <Controller
                control={form.control}
                name="salesChannel"
                render={({ field }) => (
                  <>
                    <SelectField
                      label={t("business.salesChannels.label")}
                      value={field.value ? t(`business.salesChannels.names.${field.value}`) : null}
                      placeholder={t("business.salesChannels.choose")}
                      onPress={() => setIsSalesChannelSheetOpen(true)}
                    />
                    <OptionSheet
                      visible={isSalesChannelSheetOpen}
                      title={t("business.salesChannels.label")}
                      options={salesChannelOptions(t)}
                      selected={field.value ? [field.value] : []}
                      onSelect={(value) => {
                        field.onChange(isSalesChannel(value) ? value : null);
                        setIsSalesChannelSheetOpen(false);
                      }}
                      onClose={() => setIsSalesChannelSheetOpen(false)}
                    />
                  </>
                )}
              />
            ) : null}
            <View style={{ gap: SPACING.sm }}>
              <AppText weight="semibold" accessibilityRole="header">
                {t("business.order.lines")}
              </AppText>
              <AppText size="sm" tone="secondary">
                {t("business.order.editDescription")}
              </AppText>
              {linesError ? (
                <AppText size="sm" tone="destructive" accessibilityRole="alert">
                  {translateFormErrorMessage(t, linesError)}
                </AppText>
              ) : null}
              {fields.map((line, index) => (
                <Surface key={line.id} style={{ gap: SPACING.sm }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <AppText weight="medium">{orderLineLabel(line)}</AppText>
                      {line.condition || line.isFoil ? (
                        <AppText size="xs" tone="secondary">
                          {[line.condition, line.isFoil ? t("cards.foil") : null].filter(Boolean).join(" · ")}
                        </AppText>
                      ) : null}
                    </View>
                    <IconButton
                      icon="trash"
                      accessibilityLabel={t("business.order.removeLine", { name: line.name })}
                      onPress={() => remove(index)}
                    />
                  </View>
                  <View style={{ flexDirection: "row", gap: SPACING.sm }}>
                    <View style={{ flex: 1 }}>
                      <Controller
                        control={form.control}
                        name={`lines.${index}.quantity`}
                        render={({ field, fieldState }) => (
                          <NumberTextField
                            label={t("business.order.quantity")}
                            value={Number.isFinite(field.value) ? field.value : null}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            error={fieldState.error ? translateFormErrorMessage(t, fieldState.error.message) : undefined}
                          />
                        )}
                      />
                    </View>
                    <View style={{ flex: 2 }}>
                      <Controller
                        control={form.control}
                        name={`lines.${index}.orderRef`}
                        render={({ field }) => (
                          <TextField
                            label={t("business.order.orderRef")}
                            value={field.value ?? ""}
                            autoCapitalize="none"
                            onBlur={() => {
                              field.onChange(field.value?.trim() || null);
                              field.onBlur();
                            }}
                            onChangeText={(value) => field.onChange(value || null)}
                          />
                        )}
                      />
                    </View>
                  </View>
                </Surface>
              ))}
            </View>
            <View style={{ gap: SPACING.sm }}>
              <Controller
                control={form.control}
                name="cardsToAdd"
                render={({ field }) => (
                  <TextField
                    label={t("business.order.addCardsLabel")}
                    placeholder={t("business.order.addCardsPlaceholder")}
                    multiline
                    autoCapitalize="none"
                    value={field.value}
                    onBlur={field.onBlur}
                    onChangeText={field.onChange}
                  />
                )}
              />
              <AppText size="sm" tone="secondary">
                {t("business.order.addCardsHint")}
              </AppText>
              <Button
                variant="secondary"
                icon="plus"
                label={t("business.order.addCards")}
                disabled={linesToAdd.length === 0}
                onPress={addCards}
              />
            </View>
          </>
        )}
      </PinnedActionsLayout>
    </View>
  );
}
