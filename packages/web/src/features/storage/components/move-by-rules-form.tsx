import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { PrivateName } from "@/components/private-name";
import { RuleFieldScopeProvider } from "@/features/bins/api/rule-field-scope";
import { useUsesRuleLogicBuilder } from "@/features/bins/api/use-uses-rule-logic-builder";
import { RuleConditionsEditor } from "@/features/bins/components/rule-conditions-editor";
import { splitCardsByMoveRules } from "@/features/storage/api/move-rule-split";
import { MoveTargetSelect } from "@/features/storage/components/move-target-select";
import type { MoveByRulesFormProps } from "@/lib/interfaces/storage";
import { newRuleGroup } from "@/lib/rule-groups";
import { toast } from "@/lib/toast";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  BULK_MOVE_RULES_MAX,
  BULK_MOVE_STAY_TARGET,
  bulkMoveRulesFormSchema,
  collectionGuidFromMoveTarget,
  planBulkMove,
  type BulkMovePlan,
  type BulkMoveRulesFormValues,
} from "@magic-vault/shared";
import {
  IconArrowDown,
  IconArrowUp,
  IconBox,
  IconLoader2,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { useEffect, useId, useRef, useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function MoveByRulesForm({
  scanIds,
  scope,
  locations,
  showLocations,
  collections,
  isMoving,
  onMove,
  onMoveToCollection,
  onMovedByRules,
  onClose,
}: MoveByRulesFormProps) {
  const { t } = useTranslation("storage");
  const formId = useId();
  const usesRuleLogicBuilder = useUsesRuleLogicBuilder();
  const [plan, setPlan] = useState<BulkMovePlan | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const planRef = useRef<HTMLDivElement>(null);
  const isShowingPlan = plan !== null;
  const newRule = () => ({
    rules: newRuleGroup(usesRuleLogicBuilder),
    target: "",
  });
  const form = useForm<BulkMoveRulesFormValues>({
    resolver: zodResolver(bulkMoveRulesFormSchema),
    defaultValues: {
      rules: [newRule()],
      fallbackTarget: BULK_MOVE_STAY_TARGET,
    },
  });
  const { errors, isSubmitting } = form.formState;
  const { fields, append, remove, move } = useFieldArray({
    control: form.control,
    name: "rules",
    keyName: "fieldKey",
  });

  useEffect(() => {
    if (isShowingPlan) planRef.current?.focus();
  }, [isShowingPlan]);

  const checkCards = form.handleSubmit(async (values) => {
    const result = await splitCardsByMoveRules({
      scanIds,
      rules: values.rules.map((rule) => rule.rules),
    }).catch(() => null);
    if (!result?.success || !result.data) {
      toast.error(result?.message ?? t("moveRules.checkFailed"));
      return;
    }
    setPlan(planBulkMove(result.data, values));
  });

  const targetOf = (target: string) => {
    const collectionGuid = collectionGuidFromMoveTarget(target);
    return collectionGuid
      ? collections.find((collection) => collection.guid === collectionGuid)
      : locations.find((location) => location.guid === target);
  };

  const runMoves = async ({ moves, stayingCount }: BulkMovePlan) => {
    const movedScanIds: string[] = [];
    let remainingMoves = moves;
    setIsRunning(true);
    try {
      for (const { target, scanIds: targetScanIds } of moves) {
        const collectionGuid = collectionGuidFromMoveTarget(target);
        const hasMoved = collectionGuid
          ? await onMoveToCollection?.(collectionGuid, targetScanIds)
          : await onMove(target, targetScanIds);
        if (!hasMoved) break;
        movedScanIds.push(...targetScanIds);
        remainingMoves = remainingMoves.slice(1);
      }
    } finally {
      setIsRunning(false);
    }
    if (remainingMoves.length === 0) onClose();
    else setPlan({ moves: remainingMoves, stayingCount });
    if (movedScanIds.length > 0) onMovedByRules?.(movedScanIds);
  };

  if (plan) {
    const isBusy = isMoving || isRunning;
    const movingCount = plan.moves.reduce(
      (total, { scanIds: targetScanIds }) => total + targetScanIds.length,
      0,
    );
    return (
      <>
        <div
          ref={planRef}
          tabIndex={-1}
          role="group"
          aria-label={t("moveRules.planLabel")}
          className="flex min-h-0 flex-col gap-2 overflow-y-auto outline-none"
        >
          {movingCount === 0 && <p>{t("moveRules.nothingMoves")}</p>}
          <ul className="flex flex-col divide-y divide-border">
            {plan.moves.map(({ target, scanIds: targetScanIds }) => (
              <li
                key={target}
                className="flex items-center justify-between gap-3 py-2"
              >
                <PrivateName
                  name={targetOf(target)?.name ?? ""}
                  isPrivate={targetOf(target)?.isPrivate}
                />
                <span className="shrink-0">
                  {t("moveRules.cardCount", { count: targetScanIds.length })}
                </span>
              </li>
            ))}
            {plan.stayingCount > 0 && (
              <li className="flex items-center justify-between gap-3 py-2 text-foreground/70">
                <span>{t("moveRules.stay")}</span>
                <span className="shrink-0">
                  {t("moveRules.cardCount", { count: plan.stayingCount })}
                </span>
              </li>
            )}
          </ul>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            disabled={isBusy}
            onClick={() => setPlan(null)}
          >
            {t("moveRules.back")}
          </Button>
          <Button
            disabled={isBusy || movingCount === 0}
            onClick={() => void runMoves(plan)}
          >
            {isBusy ? (
              <IconLoader2 className="animate-spin motion-reduce:animate-none" />
            ) : (
              <IconBox />
            )}
            {t("moveRules.moveCount", { count: movingCount })}
          </Button>
        </DialogFooter>
      </>
    );
  }

  return (
    <RuleFieldScopeProvider scope={scope}>
      <form
        id={formId}
        onSubmit={checkCards}
        className="-mx-4 flex min-h-0 flex-col gap-3 overflow-y-auto px-4"
      >
        <ol className="flex flex-col gap-3">
          {fields.map((ruleField, index) => {
            const number = index + 1;
            const ruleErrors = errors.rules?.[index];
            return (
              <li
                key={ruleField.fieldKey}
                className="flex flex-col gap-2 rounded-lg border border-border p-3"
              >
                <div className="flex items-center gap-1.5">
                  <h3 className="flex-1 text-sm font-medium">
                    {t("moveRules.rule", { number })}
                  </h3>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={t("moveRules.moveUp", { number })}
                    disabled={index === 0}
                    onClick={() => move(index, index - 1)}
                  >
                    <IconArrowUp />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={t("moveRules.moveDown", { number })}
                    disabled={index === fields.length - 1}
                    onClick={() => move(index, index + 1)}
                  >
                    <IconArrowDown />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={t("moveRules.remove", { number })}
                    disabled={fields.length === 1}
                    onClick={() => remove(index)}
                  >
                    <IconTrash />
                  </Button>
                </div>
                <Field
                  data-invalid={!!ruleErrors?.rules || undefined}
                  aria-label={t("moveRules.conditions", { number })}
                >
                  <Controller
                    control={form.control}
                    name={`rules.${index}.rules`}
                    render={({ field }) => (
                      <RuleConditionsEditor
                        group={field.value}
                        onChange={field.onChange}
                      />
                    )}
                  />
                  <FieldError errors={[ruleErrors?.rules]} />
                </Field>
                <Controller
                  control={form.control}
                  name={`rules.${index}.target`}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid || undefined}>
                      <FieldLabel htmlFor={`${formId}-target-${index}`}>
                        {t("moveDialog.targetLabel")}
                      </FieldLabel>
                      <MoveTargetSelect
                        id={`${formId}-target-${index}`}
                        value={field.value}
                        onValueChange={field.onChange}
                        locations={locations}
                        showLocations={showLocations}
                        collections={collections}
                        offersStay
                      />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
              </li>
            );
          })}
        </ol>
        <Button
          type="button"
          variant="outline"
          className="self-start"
          disabled={fields.length >= BULK_MOVE_RULES_MAX}
          onClick={() => append(newRule())}
        >
          <IconPlus />
          {t("moveRules.add")}
        </Button>
        <Controller
          control={form.control}
          name="fallbackTarget"
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor={`${formId}-fallback`}>
                {t("moveRules.everythingElse")}
              </FieldLabel>
              <MoveTargetSelect
                id={`${formId}-fallback`}
                value={field.value}
                onValueChange={field.onChange}
                locations={locations}
                showLocations={showLocations}
                collections={collections}
                offersStay
              />
            </Field>
          )}
        />
      </form>
      <DialogFooter>
        <Button variant="outline" disabled={isSubmitting} onClick={onClose}>
          {t("moveDialog.cancel")}
        </Button>
        <Button type="submit" form={formId} disabled={isSubmitting}>
          {isSubmitting && (
            <IconLoader2 className="animate-spin motion-reduce:animate-none" />
          )}
          {t("moveRules.check")}
        </Button>
      </DialogFooter>
    </RuleFieldScopeProvider>
  );
}
