import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Crypto from "expo-crypto";
import { router, useNavigation, usePreventRemove } from "expo-router";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import {
  getRepackSiftBin,
  REPACK_UNIQUE_BY_NAME,
  REPACK_UNIQUE_BY_PRINTING,
  type RepackSlot,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Callout } from "@/components/ui/callout";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { SaveBar } from "@/components/ui/save-bar";
import { SectionHeader } from "@/components/ui/section-header";
import { SectionSkeleton } from "@/components/ui/section-skeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { Surface } from "@/components/ui/surface";
import { SwitchRow } from "@/components/ui/switch-row";
import { SwitchRowSkeleton } from "@/components/ui/switch-row-skeleton";
import { binSetsQueryOptions } from "@/features/devices/api/devices";
import { billingQueryOptions } from "@/features/org/api/billing";
import { setRepackConfig } from "@/features/rules/api/bin-sets";
import { useRulesData } from "@/features/rules/api/use-rules-data";
import { RuleGroupEditor } from "@/features/rules/components/rule-group-editor";
import { repackSchema } from "@/features/rules/lib/mode-schema";
import { emptyRules } from "@/features/rules/lib/rules";
import { useActiveOrgId } from "@/hooks/use-org";
import { useTheme } from "@/hooks/use-theme";
import { REPACK_ALLOW_DUPLICATES_VALUE } from "@/lib/constants/rules";
import { FONT_SIZE, SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { MIN_TOUCH_TARGET } from "@/lib/constants/ui";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { RepackFormInput, RepackFormValues } from "@/lib/interfaces/forms";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";

function createSlot(): RepackSlot {
  return { id: Crypto.randomUUID(), rule: emptyRules(), targetCount: 1 };
}

export default function RepackEditorScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const {
    activeSet,
    bins,
    fieldDefinitions,
    freeformOptions,
    isPending: isRulesDataPending,
    isError: isRulesDataError,
    refetch: refetchRulesData,
    isRefetching: isRefetchingRulesData,
  } = useRulesData();
  const [uniqueByOpen, setUniqueByOpen] = useState(false);
  const billing = useQuery(billingQueryOptions(orgId));
  const isAllowedDuplicatesEnabled = billing.data?.featureFlags?.repackDuplicates === true;
  const uniqueByKeyPrefix = isAllowedDuplicatesEnabled ? "copyLimit" : "uniqueBy";
  const editable = !!activeSet?.isActive && !!activeSet.isRepackMode;
  const siftBin = getRepackSiftBin(bins);

  const serverValues = useMemo<RepackFormInput | undefined>(
    () =>
      activeSet
        ? {
            repackUniqueBy: activeSet.repackUniqueBy ?? REPACK_ALLOW_DUPLICATES_VALUE,
            repackSiftRules: activeSet.repackSiftRules,
            repackSlots: activeSet.repackSlots.length > 0 ? activeSet.repackSlots : [createSlot()],
            repackMultiplePacks: activeSet.repackMultiplePacks,
            repackAllowedDuplicates: activeSet.repackAllowedDuplicates ?? 0,
          }
        : undefined,
    [activeSet],
  );
  const form = useForm<RepackFormInput, unknown, RepackFormValues>({
    resolver: zodResolver(repackSchema),
    values: serverValues,
    resetOptions: { keepDirtyValues: true },
  });
  const { isDirty } = form.formState;

  const save = useMutation({
    mutationFn: (values: RepackFormValues) =>
      activeSet
        ? setRepackConfig(activeSet.guid, {
            isRepackMode: true,
            repackSlots: values.repackSlots,
            repackUniqueBy: values.repackUniqueBy === REPACK_ALLOW_DUPLICATES_VALUE ? null : values.repackUniqueBy,
            repackSiftRules: values.repackSiftRules,
            repackMultiplePacks: values.repackMultiplePacks,
            ...(isAllowedDuplicatesEnabled && values.repackAllowedDuplicates != null
              ? { repackAllowedDuplicates: values.repackAllowedDuplicates }
              : {}),
          })
        : Promise.resolve(null),
    onSuccess: (next, values) => {
      if (next) queryClient.setQueryData(binSetsQueryOptions(orgId).queryKey, next);
      form.reset(values);
    },
  });

  usePreventRemove(isDirty && !save.isPending, ({ data }) => {
    Alert.alert(t("common.discardTitle"), t("common.discardDescription"), [
      { text: t("common.keepEditing"), style: "cancel" },
      { text: t("common.discard"), style: "destructive", onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  const uniqueByOptions = [
    { value: REPACK_ALLOW_DUPLICATES_VALUE, label: t(`rules.repack.${uniqueByKeyPrefix}Allow`) },
    { value: REPACK_UNIQUE_BY_PRINTING, label: t(`rules.repack.${uniqueByKeyPrefix}Printing`) },
    { value: REPACK_UNIQUE_BY_NAME, label: t(`rules.repack.${uniqueByKeyPrefix}Name`) },
    ...fieldDefinitions
      .filter((f) => f.field !== "name")
      .map((f) => ({ value: f.field, label: t(`rules.repack.${uniqueByKeyPrefix}Field`, { field: f.label }) })),
  ];
  const uniqueBy = form.watch("repackUniqueBy");

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <PageHeader title={t("rules.repack.title")} subtitle={activeSet?.name} onBack={() => router.back()} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: SCREEN_GUTTER, paddingTop: SCREEN_GUTTER, paddingBottom: SPACING.xxl * 2, gap: SPACING.lg + SPACING.xs }}
      >
        {isRulesDataError && !activeSet ? (
          <QueryErrorState
            title={t("rules.loadFailed")}
            onRetry={() => void refetchRulesData()}
            isRetrying={isRefetchingRulesData}
          />
        ) : isRulesDataPending ? (
          <>
            <Skeleton width="90%" height={FONT_SIZE.sm} />
            <ListSkeleton rows={1} leading="none" hasSubtitle />
            <SwitchRowSkeleton hasDescription />
            <SwitchRowSkeleton hasDescription />
            <SectionSkeleton>
              <ListSkeleton rows={1} hasTrailing={false} />
            </SectionSkeleton>
          </>
        ) : (
          <>
            <AppText size="sm" tone="secondary">
              {t("rules.modes.repack.description")}
            </AppText>

            <ListGroup>
              <ListRow
                title={t(`rules.repack.${uniqueByKeyPrefix}Label`)}
                subtitle={t(`rules.repack.${uniqueByKeyPrefix}Description`)}
                value={uniqueByOptions.find((o) => o.value === uniqueBy)?.label}
                disabled={!editable}
                onPress={() => setUniqueByOpen(true)}
              />
            </ListGroup>

            {isAllowedDuplicatesEnabled && uniqueBy !== REPACK_ALLOW_DUPLICATES_VALUE ? (
              <Controller
                control={form.control}
                name="repackAllowedDuplicates"
                render={({ field, fieldState }) => (
                  <Surface style={{ gap: SPACING.sm }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
                      <AppText weight="medium" style={{ flex: 1 }}>
                        {t("rules.repack.allowedDuplicatesLabel")}
                      </AppText>
                      <Input
                        compact
                        accessibilityLabel={t("rules.repack.allowedDuplicatesLabel")}
                        keyboardType="number-pad"
                        editable={editable}
                        value={field.value == null ? "" : String(field.value)}
                        onChangeText={(text) => {
                          const digits = text.replace(/\D/g, "");
                          field.onChange(digits === "" ? null : Number(digits));
                        }}
                      />
                    </View>
                    <AppText size="xs" tone="secondary">
                      {t("rules.repack.allowedDuplicatesDescription")}
                    </AppText>
                    {fieldState.error?.message ? (
                      <AppText size="xs" accessibilityRole="alert" style={{ color: colors.destructiveForeground }}>
                        {translateFormErrorMessage(t, fieldState.error.message)}
                      </AppText>
                    ) : null}
                  </Surface>
                )}
              />
            ) : null}

            <Controller
              control={form.control}
              name="repackMultiplePacks"
              render={({ field }) => (
                <SwitchRow
                  title={t("rules.repack.multiplePacksLabel")}
                  description={t("rules.repack.multiplePacksDescription")}
                  value={field.value}
                  disabled={!editable}
                  onValueChange={field.onChange}
                />
              )}
            />

            <Controller
              control={form.control}
              name="repackSiftRules"
              render={({ field }) => (
                <View style={{ gap: SPACING.sm }}>
                  <SwitchRow
                    title={t("rules.repack.siftLabel")}
                    description={t("rules.repack.siftDescription")}
                    value={field.value != null}
                    disabled={!editable}
                    onValueChange={(on) => field.onChange(on ? emptyRules() : null)}
                  />
                  {field.value != null ? (
                    <View style={{ gap: SPACING.sm }}>
                      <AppText size="xs" tone="secondary">
                        {siftBin ? t("rules.repack.siftHint", { bin: siftBin.binNumber }) : t("rules.repack.siftNoBin")}
                      </AppText>
                      <RuleGroupEditor
                        group={field.value}
                        onChange={field.onChange}
                        fieldDefinitions={fieldDefinitions}
                        freeformOptions={freeformOptions}
                        disabled={!editable}
                      />
                    </View>
                  ) : null}
                </View>
              )}
            />

            <Controller
              control={form.control}
              name="repackSlots"
              render={({ field }) => (
                <View style={{ gap: SPACING.md }}>
                  <SectionHeader title={t("rules.repack.slotsLabel")} />
                  {field.value.map((slot, index) => {
                    const targetCountError = form.formState.errors.repackSlots?.[index]?.targetCount?.message;
                    return (
                      <Surface key={slot.id} style={{ gap: SPACING.md }}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
                          <AppText weight="medium" style={{ flex: 1 }}>
                            {t("rules.repack.slotCountLabel")}
                          </AppText>
                          <Input
                            compact
                            accessibilityLabel={t("rules.repack.slotCountLabel")}
                            keyboardType="number-pad"
                            editable={editable}
                            value={slot.targetCount == null ? "" : String(slot.targetCount)}
                            onChangeText={(text) => {
                              const digits = text.replace(/\D/g, "");
                              const next = [...field.value];
                              next[index] = { ...slot, targetCount: digits === "" ? null : Number(digits) };
                              field.onChange(next);
                            }}
                          />
                          <IconButton
                            icon="trash"
                            size={MIN_TOUCH_TARGET}
                            accessibilityLabel={t("rules.repack.removeSlot")}
                            disabled={!editable}
                            onPress={() => field.onChange(field.value.filter((_, i) => i !== index))}
                          />
                        </View>
                        {targetCountError ? (
                          <AppText size="xs" accessibilityRole="alert" style={{ color: colors.destructiveForeground }}>
                            {translateFormErrorMessage(t, targetCountError)}
                          </AppText>
                        ) : null}
                        <RuleGroupEditor
                          group={slot.rule}
                          onChange={(rule) => {
                            const next = [...field.value];
                            next[index] = { ...slot, rule };
                            field.onChange(next);
                          }}
                          fieldDefinitions={fieldDefinitions}
                          freeformOptions={freeformOptions}
                          disabled={!editable}
                        />
                      </Surface>
                    );
                  })}
                  <ListGroup>
                    <ListRow
                      icon="plus"
                      title={t("rules.repack.addSlot")}
                      disabled={!editable}
                      onPress={() => field.onChange([...field.value, createSlot()])}
                    />
                  </ListGroup>
                </View>
              )}
            />
          </>
        )}
      </ScrollView>
      <OptionSheet
        visible={uniqueByOpen}
        title={t(`rules.repack.${uniqueByKeyPrefix}Label`)}
        options={uniqueByOptions}
        selected={[uniqueBy]}
        onSelect={(value) => {
          form.setValue("repackUniqueBy", value, { shouldDirty: true });
          setUniqueByOpen(false);
        }}
        onClose={() => setUniqueByOpen(false)}
      />
      <SaveBar
        visible={isDirty && editable}
        saving={save.isPending}
        onSave={form.handleSubmit((values) => save.mutate(values))}
        onDiscard={() => form.reset(undefined, DISCARD_RESET_OPTIONS)}
        errorMessage={save.isError ? t("rules.repack.saveFailed") : undefined}
      />
    </KeyboardAvoidingView>
  );
}
