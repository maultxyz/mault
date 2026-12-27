import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Field, FieldError } from "@/components/ui/field";
import { RuleFieldScopeProvider } from "@/features/bins/api/rule-field-scope";
import { useUsesRuleLogicBuilder } from "@/features/bins/api/use-uses-rule-logic-builder";
import { RuleConditionsEditor } from "@/features/bins/components/rule-conditions-editor";
import { findCardsMatchingRules } from "@/features/cards/api/cards-matching-rules";
import { CardExportMenuItems } from "@/features/cards/components/card-export-menu-items";
import { useMoveRulesSample } from "@/features/storage/api/use-move-rules-sample";
import { MoveRulePreview } from "@/features/storage/components/move-rule-preview";
import type { ExportByRulesFormProps } from "@/lib/interfaces/cards";
import { newRuleGroup } from "@/lib/rule-groups";
import { toast } from "@/lib/toast";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  EXPORT_RULES_MAX,
  exportedCardsOfPreview,
  exportRulesFormSchema,
  previewMoveRules,
  type ExportRulesFormValues,
} from "@magic-vault/shared";
import { IconChevronDown, IconDownload, IconLoader2, IconPlus, IconTrash } from "@tabler/icons-react";
import { useDeferredValue, useMemo } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function ExportByRulesForm({
  scope,
  sourceCollectionGuids,
  loadScanIds,
  adapters,
  offersPhotoZip,
  isPhotoZipLocked,
  onExportCsv,
  onExportPhotos,
  onClose,
}: ExportByRulesFormProps) {
  const { t } = useTranslation("storage");
  const usesRuleLogicBuilder = useUsesRuleLogicBuilder();
  const newRule = () => ({ rules: newRuleGroup(usesRuleLogicBuilder) });
  const form = useForm<ExportRulesFormValues>({
    resolver: zodResolver(exportRulesFormSchema),
    defaultValues: { rules: [newRule()] },
  });
  const { errors, isSubmitting } = form.formState;
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "rules",
    keyName: "fieldKey",
  });
  const sample = useMoveRulesSample(sourceCollectionGuids);
  const watchedRules = useDeferredValue(useWatch({ control: form.control, name: "rules" }));
  const exportedExamples = useMemo(
    () =>
      exportedCardsOfPreview(
        previewMoveRules(sample.cards, watchedRules.map((rule) => rule.rules), scope.fieldDefinitions),
      ),
    [sample.cards, watchedRules, scope.fieldDefinitions],
  );

  const exportMatching = (exportCards: (scanIds: string[]) => void) =>
    void form.handleSubmit(async ({ rules }) => {
      try {
        const scanIds = await findCardsMatchingRules({
          scanIds: await loadScanIds(),
          rules: rules.map((rule) => rule.rules),
        });
        if (scanIds.length === 0) {
          toast.error(t("exportRules.none"));
          return;
        }
        onClose();
        exportCards(scanIds);
      } catch (error) {
        console.error("Failed to find the cards matching export rules:", error);
        toast.error((error instanceof Error && error.message) || t("exportRules.failed"));
      }
    })();

  return (
    <RuleFieldScopeProvider scope={scope}>
      <div className="-mx-4 flex min-h-0 flex-col gap-3 overflow-y-auto px-4">
        <ol className="flex flex-col gap-3">
          {fields.map((ruleField, index) => {
            const number = index + 1;
            const ruleErrors = errors.rules?.[index];
            return (
              <li key={ruleField.fieldKey} className="flex flex-col gap-2 rounded-lg border border-border p-3">
                <div className="flex items-center gap-1.5">
                  <h3 className="flex-1 text-sm font-medium">{t("moveRules.rule", { number })}</h3>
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
                    render={({ field }) => <RuleConditionsEditor group={field.value} onChange={field.onChange} />}
                  />
                  <FieldError errors={[ruleErrors?.rules]} />
                </Field>
              </li>
            );
          })}
        </ol>
        <Button
          type="button"
          variant="outline"
          className="self-start"
          disabled={fields.length >= EXPORT_RULES_MAX}
          onClick={() => append(newRule())}
        >
          <IconPlus />
          {t("moveRules.add")}
        </Button>
        <MoveRulePreview
          cards={exportedExamples}
          total={sample.cards.length}
          isLoading={sample.isLoading}
          isError={sample.isError}
          isForExport
        />
      </div>
      <DialogFooter>
        <Button variant="outline" disabled={isSubmitting} onClick={onClose}>
          {t("moveDialog.cancel")}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button disabled={isSubmitting} />}>
            {isSubmitting ? (
              <IconLoader2 className="animate-spin motion-reduce:animate-none" />
            ) : (
              <IconDownload />
            )}
            {isSubmitting ? t("exportRules.checking") : t("exportRules.export")}
            <IconChevronDown />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="top">
            <CardExportMenuItems
              adapters={adapters}
              offersPhotoZip={offersPhotoZip}
              isPhotoZipLocked={isPhotoZipLocked}
              onExportCsv={(adapter) => exportMatching((scanIds) => onExportCsv(adapter, scanIds))}
              onExportPhotos={() => exportMatching(onExportPhotos)}
            />
          </DropdownMenuContent>
        </DropdownMenu>
      </DialogFooter>
    </RuleFieldScopeProvider>
  );
}
