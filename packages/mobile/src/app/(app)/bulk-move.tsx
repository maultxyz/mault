import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import {
  BULK_MOVE_RULES_MAX,
  BULK_MOVE_STAY_TARGET,
  bulkMoveRulesFormSchema,
  collectionGuidFromMoveTarget,
  collectionMoveTarget,
  planBulkMove,
  type BulkMovePlan,
  type BulkMoveRulesFormValues,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { SelectField } from "@/components/ui/select-field";
import { Surface } from "@/components/ui/surface";
import { useToast } from "@/components/ui/toast-provider";
import { useMoveRuleFields } from "@/features/cards/api/use-move-rule-fields";
import { useRunBulkMoves } from "@/features/cards/api/use-run-bulk-moves";
import { readBulkMoveSelection } from "@/features/cards/lib/bulk-move-selection-store";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { billingQueryOptions } from "@/features/org/api/billing";
import { RuleGroupEditor } from "@/features/rules/components/rule-group-editor";
import { emptyRules } from "@/features/rules/lib/rules";
import { useLeaveGuard } from "@/features/settings/lib/use-leave-guard";
import { splitCardsByMoveRules, storageLocationsQueryOptions } from "@/features/storage/api/storage";
import { useActiveOrgId } from "@/hooks/use-org";
import { useTheme } from "@/hooks/use-theme";
import { SPACING } from "@/lib/constants/theme";
import { MIN_TOUCH_TARGET } from "@/lib/constants/ui";
import { errorMessageWithReason } from "@/lib/error-reason";
import { translateFormErrorMessage } from "@/lib/form-validation";
import { privateTitleIcon } from "@/lib/private-title-icon";

export default function BulkMoveScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const { showToast } = useToast();
  const orgId = useActiveOrgId();
  const [selection] = useState(readBulkMoveSelection);
  const [plan, setPlan] = useState<BulkMovePlan | null>(null);
  const [editedTarget, setEditedTarget] = useState<"fallbackTarget" | `rules.${number}.target` | null>(null);
  const billing = useQuery(billingQueryOptions(orgId));
  const canUseStorage = !!billing.data && billing.data.storage !== false;
  const collections = useQuery(collectionsQueryOptions(orgId));
  const locations = useQuery(storageLocationsQueryOptions(orgId, canUseStorage));
  const runMoves = useRunBulkMoves(selection);

  const sourceCollections = useMemo(() => {
    const sourceGuids = new Set(selection?.references.map((reference) => reference.collectionGuid));
    return (collections.data ?? []).filter((collection) => sourceGuids.has(collection.guid));
  }, [collections.data, selection]);
  const game = sourceCollections[0]?.game ?? null;
  const fieldDefinitions = useMoveRuleFields(game);
  const freeformOptions = sourceCollections.some((collection) => collection.lang !== "en");
  const onlySourceGuid = sourceCollections.length === 1 ? sourceCollections[0].guid : null;

  const targetOptions = [
    { value: BULK_MOVE_STAY_TARGET, label: t("moveRules.stay") },
    ...(canUseStorage ? (locations.data ?? []) : [])
      .filter((location) => location.guid !== selection?.storageLocationGuid)
      .map((location) => ({ value: location.guid, label: location.name, titleIcon: privateTitleIcon(location, t) })),
    ...(collections.data ?? [])
      .filter((collection) => collection.guid !== onlySourceGuid && !!game && collection.game?.guid === game.guid)
      .map((collection) => ({
        value: collectionMoveTarget(collection.guid),
        label: collection.name,
        titleIcon: privateTitleIcon(collection, t),
      })),
  ];
  const targetName = (target: string) => targetOptions.find((option) => option.value === target)?.label ?? null;

  const form = useForm<BulkMoveRulesFormValues>({
    resolver: zodResolver(bulkMoveRulesFormSchema),
    defaultValues: { rules: [{ rules: emptyRules(), target: "" }], fallbackTarget: BULK_MOVE_STAY_TARGET },
  });
  const { fields, append, remove, move } = useFieldArray({ control: form.control, name: "rules", keyName: "fieldKey" });
  const { errors, isDirty } = form.formState;
  const { leaveWithoutGuard } = useLeaveGuard({
    isGuarded: isDirty || runMoves.isPending,
    title: t("common.discardTitle"),
    description: t("moveRules.leave"),
    stayLabel: t("common.keepEditing"),
    leaveLabel: t("common.discard"),
  });

  const checkCards = useMutation({
    mutationFn: async (values: BulkMoveRulesFormValues) => {
      const split = await splitCardsByMoveRules({
        scanIds: (selection?.references ?? []).map((reference) => reference.scanId),
        rules: values.rules.map((rule) => rule.rules),
      });
      return planBulkMove(split, values);
    },
    onSuccess: setPlan,
    onError: (error) =>
      showToast({ message: errorMessageWithReason(t("moveRules.checkFailed"), error, t), tone: "destructive" }),
  });

  const run = ({ moves, stayingCount }: BulkMovePlan) =>
    runMoves.mutate(moves, {
      onSuccess: ({ remainingMoves, hasMoved, isQueued, error }) => {
        if (hasMoved) selection?.onFinished();
        if (error) {
          showToast({ message: errorMessageWithReason(t("moveRules.failed"), error, t), tone: "destructive" });
        }
        if (remainingMoves.length > 0) {
          setPlan({ moves: remainingMoves, stayingCount });
          return;
        }
        if (!isQueued) showToast({ message: t("moveRules.done"), tone: "success" });
        leaveWithoutGuard();
      },
    });

  const hasStartedMoving = !!plan && !!runMoves.data?.hasMoved;
  const goBack = () => {
    if (plan && !hasStartedMoving && !runMoves.isPending) setPlan(null);
    else router.back();
  };
  const movingCount = plan?.moves.reduce((total, { scanIds }) => total + scanIds.length, 0) ?? 0;
  const loadError = collections.isError && !collections.data ? collections : locations.isError && !locations.data ? locations : null;
  const isLoading = collections.isPending || billing.isPending || (canUseStorage && locations.isPending);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader title={t("moveRules.title")} onBack={goBack} />
      {loadError ? (
        <QueryErrorState
          error={loadError.error}
          onRetry={() => void loadError.refetch()}
          isRetrying={loadError.isRefetching}
        />
      ) : isLoading ? (
        <PinnedActionsLayout>
          <ListSkeleton rows={3} hasTrailing={false} />
        </PinnedActionsLayout>
      ) : plan ? (
        <PinnedActionsLayout
          actions={
            <>
              <Button
                label={t("moveRules.moveCount", { count: movingCount })}
                loading={runMoves.isPending}
                disabled={movingCount === 0}
                onPress={() => run(plan)}
              />
              {hasStartedMoving ? null : (
                <Button
                  variant="secondary"
                  label={t("moveRules.back")}
                  disabled={runMoves.isPending}
                  onPress={() => setPlan(null)}
                />
              )}
            </>
          }
        >
          <AppText accessibilityLiveRegion="polite" tone="secondary">
            {movingCount === 0 ? t("moveRules.nothingMoves") : t("moveRules.planLabel")}
          </AppText>
          <ListGroup>
            {plan.moves.map(({ target, scanIds }) => (
              <ListRow
                key={target}
                icon={collectionGuidFromMoveTarget(target) ? "collections" : "storage"}
                title={targetName(target) ?? ""}
                value={t("moveRules.cardCount", { count: scanIds.length })}
              />
            ))}
            {plan.stayingCount > 0 ? (
              <ListRow title={t("moveRules.stay")} value={t("moveRules.cardCount", { count: plan.stayingCount })} />
            ) : null}
          </ListGroup>
        </PinnedActionsLayout>
      ) : (
        <PinnedActionsLayout
          actions={
            <Button
              label={t("moveRules.check")}
              loading={checkCards.isPending}
              disabled={!selection}
              onPress={form.handleSubmit((values) => checkCards.mutate(values))}
            />
          }
        >
          <AppText size="sm" tone="secondary">
            {t("moveRules.description")}
          </AppText>
          {fields.map((ruleField, index) => {
            const number = index + 1;
            const conditionsError = errors.rules?.[index]?.rules?.message;
            return (
              <Surface key={ruleField.fieldKey} style={{ gap: SPACING.md }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
                  <AppText weight="medium" accessibilityRole="header" style={{ flex: 1 }}>
                    {t("moveRules.rule", { number })}
                  </AppText>
                  <IconButton
                    icon="arrowUp"
                    variant="plain"
                    size={MIN_TOUCH_TARGET}
                    accessibilityLabel={t("moveRules.moveUp", { number })}
                    disabled={index === 0}
                    onPress={() => move(index, index - 1)}
                  />
                  <IconButton
                    icon="arrowDown"
                    variant="plain"
                    size={MIN_TOUCH_TARGET}
                    accessibilityLabel={t("moveRules.moveDown", { number })}
                    disabled={index === fields.length - 1}
                    onPress={() => move(index, index + 1)}
                  />
                  <IconButton
                    icon="trash"
                    variant="plain"
                    size={MIN_TOUCH_TARGET}
                    accessibilityLabel={t("moveRules.remove", { number })}
                    disabled={fields.length === 1}
                    onPress={() => remove(index)}
                  />
                </View>
                <Controller
                  control={form.control}
                  name={`rules.${index}.rules`}
                  render={({ field }) => (
                    <RuleGroupEditor
                      group={field.value}
                      onChange={field.onChange}
                      fieldDefinitions={fieldDefinitions}
                      freeformOptions={freeformOptions}
                    />
                  )}
                />
                {conditionsError ? (
                  <AppText size="xs" accessibilityRole="alert" style={{ color: colors.destructiveForeground }}>
                    {translateFormErrorMessage(t, String(conditionsError))}
                  </AppText>
                ) : null}
                <Controller
                  control={form.control}
                  name={`rules.${index}.target`}
                  render={({ field, fieldState }) => (
                    <SelectField
                      label={t("moveRules.target")}
                      value={targetName(field.value)}
                      placeholder={t("moveRules.choose")}
                      error={
                        fieldState.error?.message ? translateFormErrorMessage(t, fieldState.error.message) : undefined
                      }
                      onPress={() => setEditedTarget(`rules.${index}.target`)}
                    />
                  )}
                />
              </Surface>
            );
          })}
          {fields.length < BULK_MOVE_RULES_MAX ? (
            <ListGroup>
              <ListRow
                icon="plus"
                title={t("moveRules.add")}
                onPress={() => append({ rules: emptyRules(), target: "" })}
              />
            </ListGroup>
          ) : null}
          <Controller
            control={form.control}
            name="fallbackTarget"
            render={({ field }) => (
              <SelectField
                label={t("moveRules.everythingElse")}
                value={targetName(field.value)}
                onPress={() => setEditedTarget("fallbackTarget")}
              />
            )}
          />
        </PinnedActionsLayout>
      )}
      <OptionSheet
        visible={editedTarget !== null}
        title={t("moveRules.target")}
        options={targetOptions}
        selected={editedTarget ? [form.getValues(editedTarget)] : []}
        searchPlaceholder={t("moveRules.search")}
        onSelect={(target) => {
          if (editedTarget) form.setValue(editedTarget, target, { shouldDirty: true, shouldValidate: true });
          setEditedTarget(null);
        }}
        onClose={() => setEditedTarget(null)}
      />
    </View>
  );
}
