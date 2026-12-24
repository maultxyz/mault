import { zodResolver } from "@hookform/resolvers/zod";
import {
  formValidationMessage,
  isSalesChannel,
  orderDecklistWithChannelSchema,
  parseDecklist,
  type OrderDecklistFormValues,
} from "@magic-vault/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { OptionSheet } from "@/components/ui/option-sheet";
import { SelectField } from "@/components/ui/select-field";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { TextField } from "@/components/ui/text-field";
import { createOrder } from "@/features/business/api/business";
import { useMobileSellingToolsEnabled } from "@/features/business/api/use-mobile-selling-tools-enabled";
import { useSalesChannelsEnabled } from "@/features/business/api/use-sales-channels-enabled";
import { salesChannelOptions } from "@/features/business/lib/sales-channel-options";
import { useTheme } from "@/hooks/use-theme";
import { BUSINESS_ORDERS_QUERY_KEY, ORDER_DECKLIST_DEFAULT_VALUES } from "@/lib/constants/business";
import { translateFormErrorMessage } from "@/lib/form-validation";

export default function NewPickScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const queryClient = useQueryClient();
  const form = useForm<OrderDecklistFormValues>({
    resolver: zodResolver(orderDecklistWithChannelSchema),
    defaultValues: ORDER_DECKLIST_DEFAULT_VALUES,
  });
  const isSellingToolsEnabled = useMobileSellingToolsEnabled();
  const asksForSalesChannel = useSalesChannelsEnabled();
  const [isSalesChannelSheetOpen, setIsSalesChannelSheetOpen] = useState(false);
  const submit = form.handleSubmit((values) => {
    if (asksForSalesChannel && !values.salesChannel) {
      form.setError("salesChannel", { message: formValidationMessage("salesChannelRequired") });
      return;
    }
    create.mutate(values);
  });
  const create = useMutation({
    mutationFn: (values: OrderDecklistFormValues) =>
      createOrder({
        name: values.name.trim(),
        source: "generic",
        ...(asksForSalesChannel ? { salesChannel: values.salesChannel } : {}),
        lines: parseDecklist(values.decklist).map((entry) => ({
          name: entry.name,
          quantity: entry.quantity,
          setCode: entry.setCode,
          collectorNumber: entry.collectorNumber,
          isFoil: entry.isFoil,
        })),
      }),
    onSuccess: ({ guid }) => {
      void queryClient.invalidateQueries({ queryKey: BUSINESS_ORDERS_QUERY_KEY });
      if (!guid) return;
      router.back();
      router.push({ pathname: "/business/order/[guid]", params: { guid } });
    },
  });

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader title={t("business.picks.new")} subtitle={t("business.picks.newDescription")} />
      <PinnedActionsLayout
        actions={
          <Button
            size="lg"
            label={t("business.picks.create")}
            loading={create.isPending}
            onPress={() => void submit()}
          />
        }
      >
        {isSellingToolsEnabled ? (
          <Button
            variant="secondary"
            icon="upload"
            label={t("business.pickImport.openImport")}
            onPress={() => {
              router.back();
              router.push("/business/pick-import");
            }}
          />
        ) : null}
        {create.isError ? (
          <Callout
            tone="destructive"
            title={t("business.picks.createFailed")}
            description={create.error instanceof Error ? create.error.message : undefined}
          />
        ) : null}
        <Controller
          control={form.control}
          name="name"
          render={({ field, fieldState }) => (
            <TextField
              label={t("business.picks.nameLabel")}
              placeholder={t("business.picks.namePlaceholder")}
              value={field.value}
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              error={fieldState.error ? translateFormErrorMessage(t, fieldState.error.message) : undefined}
            />
          )}
        />
        {asksForSalesChannel ? (
          <Controller
            control={form.control}
            name="salesChannel"
            render={({ field, fieldState }) => (
              <>
                <SelectField
                  label={t("business.salesChannels.label")}
                  value={field.value ? t(`business.salesChannels.names.${field.value}`) : null}
                  placeholder={t("business.salesChannels.choose")}
                  onPress={() => setIsSalesChannelSheetOpen(true)}
                  error={fieldState.error ? translateFormErrorMessage(t, fieldState.error.message) : undefined}
                />
                <OptionSheet
                  visible={isSalesChannelSheetOpen}
                  title={t("business.salesChannels.label")}
                  description={t("business.salesChannels.hint")}
                  options={salesChannelOptions(t)}
                  selected={field.value ? [field.value] : []}
                  onSelect={(value) => {
                    field.onChange(isSalesChannel(value) ? value : null);
                    form.clearErrors("salesChannel");
                    setIsSalesChannelSheetOpen(false);
                  }}
                  onClose={() => setIsSalesChannelSheetOpen(false)}
                />
              </>
            )}
          />
        ) : null}
        <Controller
          control={form.control}
          name="decklist"
          render={({ field, fieldState }) => (
            <TextField
              label={t("business.picks.cardsLabel")}
              placeholder={t("business.picks.cardsPlaceholder")}
              multiline
              autoCapitalize="none"
              value={field.value}
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              error={fieldState.error ? translateFormErrorMessage(t, fieldState.error.message) : undefined}
            />
          )}
        />
      </PinnedActionsLayout>
    </View>
  );
}
