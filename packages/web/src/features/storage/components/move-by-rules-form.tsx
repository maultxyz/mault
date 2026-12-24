import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { RuleFieldScopeProvider } from "@/features/bins/api/rule-field-scope";
import { useUsesRuleLogicBuilder } from "@/features/bins/api/use-uses-rule-logic-builder";
import { RuleConditionsEditor } from "@/features/bins/components/rule-conditions-editor";
import { useMoveByRules } from "@/features/storage/api/use-move-by-rules";
import { useMoveRulesSample } from "@/features/storage/api/use-move-rules-sample";
import { MoveRulePreview } from "@/features/storage/components/move-rule-preview";
import { MoveTargetSelect } from "@/features/storage/components/move-target-select";
import type { MoveByRulesFormProps } from "@/lib/interfaces/storage";
import { newRuleGroup } from "@/lib/rule-groups";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  BULK_MOVE_RULES_MAX,
  BULK_MOVE_STAY_TARGET,
  bulkMoveRulesFormSchema,
  previewMoveRules,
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
import { useDeferredValue, useId, useMemo } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function MoveByRulesForm({
  scanIds,
  scope,
  locations,
  showLocations,
  collections,
  sourceCollectionGuids,
  sourceLocationGuid,
  onMoved,
  onClose,
}: MoveByRulesFormProps) {
  const { t } = useTranslation("storage");
  const formId = useId();
  const usesRuleLogicBuilder = useUsesRuleLogicBuilder();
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

  const sample = useMoveRulesSample(sourceCollectionGuids);
  const watchedRules = useDeferredValue(
    useWatch({ control: form.control, name: "rules" }),
  );
  const preview = useMemo(
    () =>
      previewMoveRules(
        sample.cards,
        watchedRules.map((rule) => rule.rules),
        scope.fieldDefinitions,
      ),
    [sample.cards, watchedRules, scope.fieldDefinitions],
  );
  const moveByRules = useMoveByRules({
    scanIds,
    sourceCollectionGuids,
    sourceLocationGuid,
  });
  const submit = form.handleSubmit(async (values) => {
    if (!(await moveByRules(values))) return;
    onClose();
    onMoved?.();
  });

  return (
    <RuleFieldScopeProvider scope={scope}>
      <form
        id={formId}
        onSubmit={submit}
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
                <MoveRulePreview
                  cards={preview.cardsByRule[index] ?? []}
                  total={preview.total}
                  isLoading={sample.isLoading}
                  isError={sample.isError}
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
        <MoveRulePreview
          cards={preview.unmatchedCards}
          total={preview.total}
          isLoading={sample.isLoading}
          isError={sample.isError}
        />
      </form>
      <DialogFooter>
        <Button variant="outline" disabled={isSubmitting} onClick={onClose}>
          {t("moveDialog.cancel")}
        </Button>
        <Button type="submit" form={formId} disabled={isSubmitting}>
          {isSubmitting ? (
            <IconLoader2 className="animate-spin motion-reduce:animate-none" />
          ) : (
            <IconBox />
          )}
          {t("moveDialog.confirm")}
        </Button>
      </DialogFooter>
    </RuleFieldScopeProvider>
  );
}
