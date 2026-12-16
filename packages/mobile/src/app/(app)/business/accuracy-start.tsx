import { zodResolver } from "@hookform/resolvers/zod";
import {
  ACCURACY_DEFAULT_SAMPLE_SIZE,
  ACCURACY_SAMPLE_SIZES,
  accuracyCheckSchema,
  type AccuracyCheckFormValues,
} from "@magic-vault/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SwitchRow } from "@/components/ui/switch-row";
import { createAccuracyCheck } from "@/features/business/api/accuracy";
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import { useTheme } from "@/hooks/use-theme";
import { BUSINESS_ACCURACY_CHECK_PATH, BUSINESS_ACCURACY_QUERY_KEY } from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";

export default function StartAccuracyCheckScreen() {
  const { collectionGuid } = useLocalSearchParams<{ collectionGuid: string }>();
  const { t } = useTranslation();
  const colors = useTheme();
  const queryClient = useQueryClient();
  const { collections } = useScanTarget();
  const collectionName = collections.find((candidate) => candidate.guid === collectionGuid)?.name ?? "";
  const form = useForm<AccuracyCheckFormValues>({
    resolver: zodResolver(accuracyCheckSchema),
    defaultValues: { sampleSize: ACCURACY_DEFAULT_SAMPLE_SIZE, unreviewedOnly: true },
  });

  const create = useMutation({
    mutationFn: (values: AccuracyCheckFormValues) =>
      createAccuracyCheck({ collectionGuid, intakeLotGuid: null, ...values }),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: BUSINESS_ACCURACY_QUERY_KEY });
      router.back();
      router.push({ pathname: BUSINESS_ACCURACY_CHECK_PATH, params: { guid: created.guid } });
    },
  });

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader
        title={t("business.accuracy.startTitle")}
        subtitle={t("business.accuracy.startDescription", { name: collectionName })}
      />
      <PinnedActionsLayout
        actions={
          <Button
            size="lg"
            icon="checkAll"
            label={t("business.accuracy.start")}
            loading={create.isPending}
            onPress={form.handleSubmit((values) => create.mutate(values))}
          />
        }
      >
        {create.isError ? (
          <Callout
            tone="destructive"
            title={t("business.accuracy.startFailed")}
            description={create.error instanceof Error ? create.error.message : undefined}
          />
        ) : null}
        <Controller
          control={form.control}
          name="sampleSize"
          render={({ field }) => (
            <View style={{ gap: SPACING.xs }}>
              <AppText size="sm" weight="medium">
                {t("business.accuracy.sampleSize")}
              </AppText>
              <SegmentedControl<string>
                value={String(field.value)}
                onChange={(value) => field.onChange(Number(value))}
                options={ACCURACY_SAMPLE_SIZES.map((size) => ({
                  value: String(size),
                  label: t("business.accuracy.sampleCards", { count: size }),
                }))}
              />
              <AppText size="xs" tone="secondary">
                {t("business.accuracy.sampleHint")}
              </AppText>
            </View>
          )}
        />
        <Controller
          control={form.control}
          name="unreviewedOnly"
          render={({ field }) => (
            <SwitchRow title={t("business.accuracy.unreviewedOnly")} value={field.value} onValueChange={field.onChange} />
          )}
        />
      </PinnedActionsLayout>
    </View>
  );
}
