import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SaveBar } from "@/components/save-bar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { RuleGroupEditor } from "@/features/bins/components/rule-group-editor";
import { CardOnlyRuleFields } from "@/features/bins/api/rule-field-scope";
import {
  repackConfigSchema,
  type RepackConfigFormValues,
} from "@/schemas/sort-bins.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { REPACK_ALLOW_DUPLICATES_VALUE } from "@/lib/constants/bins";
import {
  getRepackSiftBin,
  REPACK_ALLOWED_DUPLICATES_MAX,
  REPACK_UNIQUE_BY_NAME,
  REPACK_UNIQUE_BY_PRINTING,
  type RepackSlot,
} from "@magic-vault/shared";
import { IconInfoCircle, IconPlus, IconTrash } from "@tabler/icons-react";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { emptyRuleGroup } from "@/lib/rule-groups";

function createSlot(): RepackSlot {
  return { id: crypto.randomUUID(), rule: emptyRuleGroup(), targetCount: 1 };
}

export function RepackPanel() {
  const { t } = useTranslation("bins");
  const {
    configs,
    fieldDefinitions,
    selectedSet,
    isPresetMutating,
    setRepackConfig,
    effectiveMode,
    isModeDirty,
  } = useBinConfigs();

  const form = useForm({
    resolver: zodResolver(repackConfigSchema),
    defaultValues: {
      repackUniqueBy: REPACK_UNIQUE_BY_PRINTING,
      repackSiftRules: null,
      repackSlots: [createSlot()],
      repackMultiplePacks: false,
      repackAllowedDuplicates: 0,
    },
  });
  const isAllowedDuplicatesEnabled = useFeatureFlag("repackDuplicates");
  const uniqueBy = useWatch({ control: form.control, name: "repackUniqueBy" });
  const uniqueByKeyPrefix = isAllowedDuplicatesEnabled ? "copyLimit" : "uniqueBy";

  const selectedSetRef = useRef(selectedSet);
  selectedSetRef.current = selectedSet;
  const selectedSetGuid = selectedSet?.guid;
  useEffect(() => {
    const set = selectedSetRef.current;
    if (!selectedSetGuid || !set) return;
    form.reset({
      repackUniqueBy: set.repackUniqueBy ?? REPACK_ALLOW_DUPLICATES_VALUE,
      repackSiftRules: set.repackSiftRules,
      repackSlots:
        set.repackSlots.length > 0 ? set.repackSlots : [createSlot()],
      repackMultiplePacks: set.repackMultiplePacks,
      repackAllowedDuplicates: set.repackAllowedDuplicates ?? 0,
    });
  }, [selectedSetGuid, form]);

  const handleSave = useCallback(
    async (values: RepackConfigFormValues) => {
      try {
        const saved = await setRepackConfig({
          isRepackMode: true,
          repackSlots: values.repackSlots,
          repackUniqueBy:
            values.repackUniqueBy === REPACK_ALLOW_DUPLICATES_VALUE
              ? null
              : values.repackUniqueBy,
          repackSiftRules: values.repackSiftRules,
          repackMultiplePacks: values.repackMultiplePacks,
          ...(isAllowedDuplicatesEnabled && {
            repackAllowedDuplicates: values.repackAllowedDuplicates,
          }),
        });
        if (saved) form.reset(values);
      } catch {}
    },
    [setRepackConfig, form, isAllowedDuplicatesEnabled],
  );

  const siftBin = getRepackSiftBin(configs);

  const uniqueByFields = useMemo(
    () => fieldDefinitions.filter((field) => field.field !== "name"),
    [fieldDefinitions],
  );

  const uniqueByLabel = (value: string) => {
    if (value === REPACK_ALLOW_DUPLICATES_VALUE)
      return t(`repackPanel.${uniqueByKeyPrefix}Allow`);
    if (value === REPACK_UNIQUE_BY_PRINTING)
      return t(`repackPanel.${uniqueByKeyPrefix}Printing`);
    if (value === REPACK_UNIQUE_BY_NAME) return t(`repackPanel.${uniqueByKeyPrefix}Name`);
    const field = fieldDefinitions.find((f) => f.field === value);
    return t(`repackPanel.${uniqueByKeyPrefix}Field`, { field: field?.label ?? value });
  };

  if (isModeDirty) return null;

  if (!effectiveMode.isRepackMode) return null;

  return (
    <CardOnlyRuleFields>
      <form
        id="repack-form"
        onSubmit={form.handleSubmit(handleSave)}
        className="flex flex-col gap-3 md:gap-2"
        data-tour="repack-panel"
      >
        <Controller
          name="repackUniqueBy"
          control={form.control}
          render={({ field }) => (
            <Field className="gap-1.5" data-tour="repack-duplicates">
              <span className="flex items-center gap-1.5">
                <FieldLabel>{t(`repackPanel.${uniqueByKeyPrefix}Label`)}</FieldLabel>
                <Tooltip>
                  <TooltipTrigger
                    aria-label={t(`repackPanel.${uniqueByKeyPrefix}Description`)}
                    className="text-foreground/70 hover:text-foreground transition-colors"
                  >
                    <IconInfoCircle className="size-3.5" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    {t(`repackPanel.${uniqueByKeyPrefix}Description`)}
                  </TooltipContent>
                </Tooltip>
              </span>
              <Select
                value={field.value}
                onValueChange={(value) =>
                  field.onChange(value ?? REPACK_ALLOW_DUPLICATES_VALUE)
                }
              >
                <SelectTrigger
                  className="w-full max-w-72"
                  aria-label={t(`repackPanel.${uniqueByKeyPrefix}Label`)}
                >
                  <SelectValue>{uniqueByLabel(field.value)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value={REPACK_ALLOW_DUPLICATES_VALUE}>
                      {t(`repackPanel.${uniqueByKeyPrefix}Allow`)}
                    </SelectItem>
                    <SelectItem value={REPACK_UNIQUE_BY_PRINTING}>
                      {t(`repackPanel.${uniqueByKeyPrefix}Printing`)}
                    </SelectItem>
                    <SelectItem value={REPACK_UNIQUE_BY_NAME}>
                      {t(`repackPanel.${uniqueByKeyPrefix}Name`)}
                    </SelectItem>
                  </SelectGroup>
                  {uniqueByFields.length > 0 && (
                    <>
                      <SelectSeparator />
                      <SelectGroup>
                        {uniqueByFields.map((meta) => (
                          <SelectItem key={meta.field} value={meta.field}>
                            {t(`repackPanel.${uniqueByKeyPrefix}Field`, {
                              field: meta.label,
                            })}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </>
                  )}
                </SelectContent>
              </Select>
            </Field>
          )}
        />

        {isAllowedDuplicatesEnabled &&
          uniqueBy !== REPACK_ALLOW_DUPLICATES_VALUE && (
            <Controller
              name="repackAllowedDuplicates"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field
                  className="gap-1.5"
                  data-invalid={fieldState.error ? true : undefined}
                >
                  <FieldLabel htmlFor="repack-allowed-duplicates">
                    {t("repackPanel.allowedDuplicatesLabel")}
                  </FieldLabel>
                  <Input
                    id="repack-allowed-duplicates"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={REPACK_ALLOWED_DUPLICATES_MAX}
                    className="max-w-24"
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={Number.isNaN(field.value) ? "" : field.value}
                    onChange={(event) =>
                      field.onChange(event.target.valueAsNumber)
                    }
                    aria-invalid={!!fieldState.error}
                    aria-describedby="repack-allowed-duplicates-hint"
                  />
                  <FieldDescription id="repack-allowed-duplicates-hint">
                    {t("repackPanel.allowedDuplicatesDescription")}
                  </FieldDescription>
                  {fieldState.error && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
          )}

        <Controller
          name="repackMultiplePacks"
          control={form.control}
          render={({ field }) => (
            <div
              className="flex items-center gap-2"
              data-tour="repack-multiple-packs"
            >
              <Switch
                aria-label={t("repackPanel.multiplePacksLabel")}
                checked={field.value}
                onCheckedChange={field.onChange}
              />
              <span className="flex items-center gap-1.5">
                <FieldLabel>{t("repackPanel.multiplePacksLabel")}</FieldLabel>
                <Tooltip>
                  <TooltipTrigger
                    aria-label={t("repackPanel.multiplePacksDescription")}
                    className="text-foreground/70 hover:text-foreground transition-colors"
                  >
                    <IconInfoCircle className="size-3.5" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    {t("repackPanel.multiplePacksDescription")}
                  </TooltipContent>
                </Tooltip>
              </span>
            </div>
          )}
        />

        <Controller
          name="repackSiftRules"
          control={form.control}
          render={({ field }) => (
            <div className="flex flex-col gap-2" data-tour="repack-sift">
              <div className="flex items-center gap-2">
                <Switch
                  aria-label={t("repackPanel.siftLabel")}
                  checked={field.value != null}
                  onCheckedChange={(checked) =>
                    field.onChange(checked ? emptyRuleGroup() : null)
                  }
                />
                <span className="flex items-center gap-1.5">
                  <FieldLabel>{t("repackPanel.siftLabel")}</FieldLabel>
                  <Tooltip>
                    <TooltipTrigger
                      aria-label={t("repackPanel.siftDescription")}
                      className="text-foreground/70 hover:text-foreground transition-colors"
                    >
                      <IconInfoCircle className="size-3.5" />
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs">
                      {t("repackPanel.siftDescription")}
                    </TooltipContent>
                  </Tooltip>
                </span>
              </div>
              {field.value != null && (
                <div className="flex flex-col gap-2 rounded-card border bg-card p-3 md:p-2.5">
                  <p className="text-xs text-foreground/70">
                    {siftBin
                      ? t("repackPanel.siftHint", { bin: siftBin.binNumber })
                      : t("repackPanel.siftNoBin")}
                  </p>
                  <RuleGroupEditor
                    group={field.value}
                    onChange={field.onChange}
                  />
                </div>
              )}
            </div>
          )}
        />

        <Controller
          name="repackSlots"
          control={form.control}
          render={({ field }) => (
            <div className="flex flex-col gap-2" data-tour="repack-slots">
              <Label>{t("repackPanel.slotsLabel")}</Label>
              <ScrollArea>
                <div className="flex flex-col gap-3 md:gap-2 pr-2">
                  {field.value.map((slot, index) => (
                    <div
                      key={slot.id}
                      className="flex flex-col gap-2 rounded-card border bg-card p-3 md:p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Field className="flex-1 gap-1">
                          <FieldLabel htmlFor={`repack-slot-count-${slot.id}`}>
                            {t("repackPanel.slotCountLabel")}
                          </FieldLabel>
                          <Input
                            id={`repack-slot-count-${slot.id}`}
                            type="number"
                            min={1}
                            className="max-w-24"
                            value={slot.targetCount}
                            onChange={(e) => {
                              const next = [...field.value];
                              next[index] = {
                                ...slot,
                                targetCount: Math.max(
                                  1,
                                  Number(e.target.value) || 1,
                                ),
                              };
                              field.onChange(next);
                            }}
                          />
                        </Field>
                        <Button
                          aria-label={t("common:a11y.remove")}
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            field.onChange(
                              field.value.filter((_, i) => i !== index),
                            )
                          }
                        >
                          <IconTrash />
                        </Button>
                      </div>
                      <RuleGroupEditor
                        group={slot.rule}
                        onChange={(updated) => {
                          const next = [...field.value];
                          next[index] = { ...slot, rule: updated };
                          field.onChange(next);
                        }}
                      />
                    </div>
                  ))}
                </div>
              </ScrollArea>
              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  data-tour="repack-add-slot"
                  onClick={() => field.onChange([...field.value, createSlot()])}
                >
                  <IconPlus /> {t("repackPanel.addSlot")}
                </Button>
              </div>
            </div>
          )}
        />
      </form>
      <SaveBar
        show={form.formState.isDirty}
        formId="repack-form"
        isSaving={isPresetMutating}
        onDiscard={() => form.reset()}
        saveButtonDataTour="repack-save"
      />
      <UnsavedChangesGuard isDirty={form.formState.isDirty} />
    </CardOnlyRuleFields>
  );
}
