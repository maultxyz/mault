import { Callout } from "@/components/callout";
import { SaveBar } from "@/components/save-bar";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { BinPickListFields } from "@/features/bins/components/bin-pick-list-fields";
import { RuleGroupEditor } from "@/features/bins/components/rule-group-editor";
import { RuleSummary } from "@/features/bins/components/rule-summary";
import { BinSettingRow } from "@/features/bins/components/bin-setting-row";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  BIN_SETTINGS_LIST_CLASS,
  DEFAULT_CATCH_ALL_MATCH_PERCENT,
  DEFAULT_MAX_COPIES,
  NO_OVERFLOW_VALUE,
  REPACK_ALLOW_DUPLICATES_VALUE,
  REPACK_PRIORITY_AUTO_VALUE,
} from "@/lib/constants/bins";
import { emptyRuleGroup } from "@/lib/rule-groups";
import {
  binFormValuesFromConfig,
  binFormValuesMatch,
  binSaveInputFromForm,
  isClaimedOverflowBin,
} from "@/features/bins/lib/bin-drafts";
import {
  binConfigSchema,
  type BinConfigFormValues,
} from "@/schemas/sort-bins.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  BinConfig,
  BinRuleGroup,
  formatDecklist,
  getOverflowSources,
  getRepackPackBins,
  isOverflowTarget,
  OVERRIDE_PRIORITY_MAX,
  REPACK_UNIQUE_BY_NAME,
  REPACK_UNIQUE_BY_PRINTING,
  binCheckOrder,
  moveCheckedFirstBin,
  sortOverrideBins,
  sortRepackPackBins,
  type CheckFirstMoveDirection,
} from "@magic-vault/shared";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { IconArrowsExchange } from "@tabler/icons-react";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useShowsRuleList } from "@/features/bins/api/use-shows-rule-list";
import { BinRuleTransferDialog } from "@/features/bins/components/bin-rule-transfer-dialog";
import { BinMatchPreview } from "@/features/bins/components/bin-match-preview";
import { BinEmptyIntoCollectionRow } from "@/features/bins/components/bin-empty-into-collection-row";
import { CheckFirstOrderControl } from "@/features/bins/components/check-first-order-control";
import { Controller, useForm, type Resolver } from "react-hook-form";
import type {
  BinConfigPanelProps,
  BinSortSource,
} from "@/lib/interfaces/bins";
import { useTranslation } from "react-i18next";

function groupOverridesByPriority(order: BinConfig[]): BinConfig[][] {
  return order.reduce<BinConfig[][]>((groups, config) => {
    const last = groups[groups.length - 1];
    if (
      last &&
      config.overridePriority != null &&
      last[0].overridePriority === config.overridePriority
    ) {
      last.push(config);
    } else {
      groups.push([config]);
    }
    return groups;
  }, []);
}

export function BinConfigPanel({
  showTitle = true,
  hidesRules = false,
}: BinConfigPanelProps) {
  const { t } = useTranslation("bins");
  const {
    selectedConfig: config,
    save,
    saveAsync,
    configs: savedConfigs,
    draftConfigs: configs,
    keepsBinDrafts,
    usesRuleBuilder,
    usesBinCopyRules,
    binDrafts,
    setBinDraft,
    clearBinDrafts,
    setSelectedBin,
    apiDocsUrl,
    isPending,
    fieldDefinitions,
    ruleFieldDefinitions,
    setBinFormDirty,
    effectiveMode,
    isModeDirty,
    selectedSet,
  } = useBinConfigs();

  const showsRuleList = useShowsRuleList();
  const hasSorterTools = useFeatureFlag("mobileSorterTools");
  const ordersByFlow = keepsBinDrafts && showsRuleList;
  const autoAssignField = effectiveMode.autoAssignField;
  const autoAssignFieldLabel =
    ruleFieldDefinitions.find((f) => f.field === autoAssignField)?.label ??
    autoAssignField;

  const form = useForm<BinConfigFormValues>({
    resolver: zodResolver(binConfigSchema) as Resolver<BinConfigFormValues>,
    defaultValues: {
      isCatchAll: false,
      isOverride: false,
      overridePriority: null,
      repackPriority: null,
      isDisabled: false,
      rules: emptyRuleGroup(),
      maxCopies: null,
      maxCopiesBy: REPACK_UNIQUE_BY_PRINTING,
      maxCards: null,
      overflowBin: null,
      emptyIntoCollectionGuid: null,
      lowMatchPercent: null,
      pickList: null,
    },
  });

  const binDraftsRef = useRef(binDrafts);
  const configRef = useRef(config);

  useEffect(() => {
    binDraftsRef.current = binDrafts;
    configRef.current = config;
  });

  useEffect(() => {
    if (!keepsBinDrafts) return;
    const binNumber = config.binNumber;
    const subscription = form.watch(() => {
      const values = form.getValues();
      setBinDraft(
        binNumber,
        binFormValuesMatch(values, binFormValuesFromConfig(configRef.current))
          ? null
          : values,
      );
    });
    return () => subscription.unsubscribe();
  }, [form, config.binNumber, keepsBinDrafts, setBinDraft]);

  useEffect(() => {
    const draft = keepsBinDrafts
      ? binDraftsRef.current[config.binNumber]
      : undefined;
    form.reset(binFormValuesFromConfig(config));
    if (draft) form.reset(draft, { keepDefaultValues: true });
  }, [config, form, keepsBinDrafts]);

  const hasBinDrafts = Object.keys(binDrafts).length > 0;
  const hasUnsavedChanges = keepsBinDrafts
    ? hasBinDrafts || form.formState.isDirty
    : form.formState.isDirty;

  useEffect(() => {
    setBinFormDirty(hasUnsavedChanges);
  }, [hasUnsavedChanges, setBinFormDirty]);

  useEffect(() => () => setBinFormDirty(false), [setBinFormDirty]);

  const isOnlyCatchAll =
    config.isCatchAll &&
    configs.filter((c) => c.isCatchAll && c.binNumber !== config.binNumber)
      .length === 0;

  const rulesLocked =
    effectiveMode.isRepackMode ||
    effectiveMode.isAlphabetMode ||
    effectiveMode.isChaosMode ||
    effectiveMode.isOrderSortMode;
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const canTransferRules =
    !rulesLocked && !autoAssignField && config.rules.conditions.length > 0;

  const overflowSources = useMemo(
    () => getOverflowSources(configs, config.binNumber).map((c) => c.binNumber),
    [configs, config.binNumber],
  );

  const saveContextFor = useCallback(
    (binNumber: number) => ({
      rulesLocked,
      autoAssignField,
      isClaimedOverflow: isClaimedOverflowBin(configs, binNumber),
    }),
    [rulesLocked, autoAssignField, configs],
  );

  const handleSave = useCallback(
    (values: BinConfigFormValues) => {
      if (!values.isCatchAll && isOnlyCatchAll) {
        form.setError("isCatchAll", {
          message: t("binConfigPanel.needCatchAllError"),
        });
        return;
      }
      save(binSaveInputFromForm(config, values, saveContextFor(config.binNumber)));
    },
    [config, save, isOnlyCatchAll, form, t, saveContextFor],
  );

  const saveAllDrafts = useCallback(async () => {
    if (!(await form.trigger())) return;
    if (!configs.some((draftConfig) => draftConfig.isCatchAll)) {
      form.setError("isCatchAll", {
        message: t("binConfigPanel.needCatchAllError"),
      });
      return;
    }
    const drafted = savedConfigs
      .filter((savedConfig) => binDrafts[savedConfig.binNumber])
      .map((savedConfig) => ({
        savedConfig,
        values: binDrafts[savedConfig.binNumber],
      }));
    const invalid = drafted.find(
      ({ values }) => !binConfigSchema.safeParse(values).success,
    );
    if (invalid) {
      setSelectedBin(invalid.savedConfig.binNumber);
      return;
    }
    const catchAllFirst = [
      ...drafted.filter(({ values }) => values.isCatchAll),
      ...drafted.filter(({ values }) => !values.isCatchAll),
    ];
    for (const { savedConfig, values } of catchAllFirst) {
      const saved = await saveAsync(
        binSaveInputFromForm(
          savedConfig,
          values,
          saveContextFor(savedConfig.binNumber),
        ),
      );
      if (!saved) return;
      setBinDraft(savedConfig.binNumber, null);
    }
  }, [
    form,
    configs,
    savedConfigs,
    binDrafts,
    t,
    setSelectedBin,
    saveAsync,
    saveContextFor,
    setBinDraft,
  ]);

  const handleClear = useCallback(() => {
    if (isOnlyCatchAll) {
      form.setError("isCatchAll", {
        message: t("binConfigPanel.needCatchAllError"),
      });
      return;
    }
    form.reset(
      {
        isCatchAll: false,
        isOverride: false,
        overridePriority: null,
        repackPriority: form.getValues("repackPriority"),
        isDisabled: form.getValues("isDisabled"),
        rules: emptyRuleGroup(),
        maxCopies: null,
        maxCopiesBy: REPACK_UNIQUE_BY_PRINTING,
        maxCards: form.getValues("maxCards"),
        overflowBin: null,
        emptyIntoCollectionGuid: form.getValues("emptyIntoCollectionGuid"),
        lowMatchPercent: null,
        pickList: null,
      },
      { keepDefaultValues: true },
    );
  }, [form, isOnlyCatchAll, t]);

  const isCatchAll = form.watch("isCatchAll");
  const maxCopies = form.watch("maxCopies");
  const maxCopiesBy = form.watch("maxCopiesBy");
  const copiesSelection =
    maxCopies == null ? REPACK_ALLOW_DUPLICATES_VALUE : maxCopiesBy;
  const copiesByFields = useMemo(
    () => fieldDefinitions.filter((field) => field.field !== "name"),
    [fieldDefinitions],
  );
  const copiesByLabel = (value: string) => {
    if (value === REPACK_ALLOW_DUPLICATES_VALUE)
      return t("binConfigPanel.copiesAllow");
    if (value === REPACK_UNIQUE_BY_PRINTING)
      return t("binConfigPanel.copiesByPrinting");
    if (value === REPACK_UNIQUE_BY_NAME)
      return t("binConfigPanel.copiesByName");
    const field = fieldDefinitions.find((f) => f.field === value);
    return t("binConfigPanel.copiesByField", { field: field?.label ?? value });
  };
  const isDisabled = form.watch("isDisabled");
  const isOverride = form.watch("isOverride");
  const overflowBin = form.watch("overflowBin");
  const isClaimedOverflow = !isCatchAll && overflowSources.length > 0;
  const draftPickList = form.watch("pickList");
  const isPickList = !isCatchAll && draftPickList != null;
  const sortSourceItems: { key: BinSortSource; label: string }[] = [
    { key: "rules", label: t("binConfigPanel.sortSourceRules") },
    { key: "pickList", label: t("binConfigPanel.sortSourcePickList") },
  ];
  const sortSourceField = !isCatchAll && !isClaimedOverflow && (
    <Field className="max-w-md gap-1.5">
      <FieldLabel>{t("binConfigPanel.sortSourceLabel")}</FieldLabel>
      <ButtonGroup aria-label={t("binConfigPanel.sortSourceLabel")}>
        {sortSourceItems.map((item) => {
          const active = (isPickList ? "pickList" : "rules") === item.key;
          return (
            <Button
              key={item.key}
              type="button"
              variant={active ? "outline-selected" : "outline"}
              aria-pressed={active}
              onClick={() => {
                if (active) return;
                form.setValue(
                  "pickList",
                  item.key === "pickList"
                    ? {
                        mode: config.pickList?.mode ?? "until_found",
                        decklist: config.pickList
                          ? formatDecklist(config.pickList.entries)
                          : "",
                      }
                    : null,
                  { shouldDirty: true },
                );
              }}
            >
              {item.label}
            </Button>
          );
        })}
      </ButtonGroup>
      <FieldDescription>
        {isPickList
          ? t("binConfigPanel.sortSourcePickListDescription")
          : t("binConfigPanel.sortSourceRulesDescription")}
      </FieldDescription>
    </Field>
  );
  const overflowOptions = useMemo(
    () =>
      configs.filter(
        (c) =>
          c.binNumber !== config.binNumber &&
          !c.isCatchAll &&
          !c.isDisabled &&
          (c.binNumber === config.overflowBin ||
            isOverflowTarget(configs, c.binNumber) ||
            (c.rules.conditions.length === 0 && !c.isOverride)),
      ),
    [configs, config.binNumber, config.overflowBin],
  );
  const draftRules = form.watch("rules") as BinRuleGroup;
  const draftPriority = form.watch("overridePriority");
  const hasCatchAllRules = isCatchAll && draftRules.conditions.length > 0;
  const showPriority =
    !autoAssignField &&
    (hasCatchAllRules || (!isCatchAll && !isClaimedOverflow && isOverride));

  const overrideOrder = useMemo(
    () =>
      sortOverrideBins(
        configs.map((c) =>
          c.binNumber === config.binNumber
            ? {
                ...c,
                rules: draftRules,
                isCatchAll,
                isOverride: !isCatchAll && isOverride,
                isDisabled: !isCatchAll && isDisabled,
                overridePriority: Number.isNaN(draftPriority)
                  ? null
                  : draftPriority,
              }
            : isCatchAll && c.isCatchAll
              ? { ...c, isCatchAll: false }
              : c,
        ),
      ).filter((c) => c.isCatchAll || !c.isDisabled),
    [
      configs,
      config.binNumber,
      draftRules,
      isCatchAll,
      isOverride,
      isDisabled,
      draftPriority,
    ],
  );

  const priorityOrderText =
    overrideOrder.length > 1 &&
    t("binConfigPanel.priorityOrder", {
      order: groupOverridesByPriority(overrideOrder)
        .map((group) => {
          const names = group.map((c) =>
            c.isCatchAll
              ? t("binConfigPanel.priorityOrderCatchAll", {
                  number: c.binNumber,
                })
              : t("binLabel", { number: c.binNumber }),
          );
          return names.length > 1
            ? t("binConfigPanel.priorityOrderTie", {
                bins: names.join(" / "),
              })
            : names[0];
        })
        .join(", "),
    });

  const checkedFirstSteps = binCheckOrder(configs).filter(
    (step) => step.kind === "first",
  );
  const checkedFirstPosition =
    checkedFirstSteps.findIndex(
      (step) => step.binNumber === config.binNumber,
    ) + 1;

  const moveCheckedFirst = (direction: CheckFirstMoveDirection) => {
    const priorities = moveCheckedFirstBin(
      configs,
      config.binNumber,
      direction,
    );
    if (!priorities) return;
    for (const [binNumber, priority] of priorities) {
      if (binNumber === config.binNumber) {
        form.setValue("overridePriority", priority, { shouldDirty: true });
        continue;
      }
      const savedConfig = savedConfigs.find(
        (candidate) => candidate.binNumber === binNumber,
      );
      if (!savedConfig) continue;
      const baseline = binFormValuesFromConfig(savedConfig);
      const next = {
        ...(binDrafts[binNumber] ?? baseline),
        overridePriority: priority,
      };
      setBinDraft(binNumber, binFormValuesMatch(next, baseline) ? null : next);
    }
  };

  const checkFirstOrderRow = showPriority &&
    checkedFirstPosition > 0 &&
    checkedFirstSteps.length > 1 && (
      <BinSettingRow
        key="priority"
        id="bin-check-first-order"
        label={t("ruleBuilder.checkFirst.positionLabel")}
        description={t("ruleBuilder.order.hint")}
        control={
          <CheckFirstOrderControl
            position={checkedFirstPosition}
            count={checkedFirstSteps.length}
            onMove={moveCheckedFirst}
          />
        }
      />
    );

  const priorityNumberRow = showPriority && (
    <BinSettingRow
      key="priority"
      id="bin-override-priority"
      label={t("binConfigPanel.priorityLabel")}
      description={t("binConfigPanel.priorityDescription")}
      control={
        <Controller
          name="overridePriority"
          control={form.control}
          render={({ field }) => (
            <Input
              id="bin-override-priority"
              type="number"
              min={1}
              max={OVERRIDE_PRIORITY_MAX}
              step={1}
              className="w-20 text-right"
              placeholder={t("binConfigPanel.priorityPlaceholder")}
              value={
                field.value == null || Number.isNaN(field.value)
                  ? ""
                  : field.value
              }
              onChange={(e) =>
                field.onChange(
                  e.target.value === "" ? null : Number(e.target.value),
                )
              }
            />
          )}
        />
      }
    >
      {priorityOrderText && (
        <p className="text-xs text-foreground/70">{priorityOrderText}</p>
      )}
      <FieldError errors={[form.formState.errors.overridePriority]} />
    </BinSettingRow>
  );

  const mobileOrderRow = showPriority &&
    checkedFirstPosition > 0 &&
    checkedFirstSteps.length > 1 && (
      <BinSettingRow
        key="priority"
        id="bin-check-first-order"
        label={t("ruleBuilder.checkFirst.positionLabel")}
        control={
          <span className="text-xs text-foreground/70">
            {t("ruleBuilder.checkFirst.position", {
              position: checkedFirstPosition,
              count: checkedFirstSteps.length,
            })}
          </span>
        }
      />
    );

  const ordersOnOwnScreen = hasSorterTools && showsRuleList;
  const priorityRow = keepsBinDrafts
    ? checkFirstOrderRow
    : ordersOnOwnScreen
      ? mobileOrderRow
      : priorityNumberRow;

  const disableRow = !isCatchAll && (
    <BinSettingRow
      key="disabled"
      id="bin-disabled"
      label={t("binConfigPanel.disabledLabel")}
      description={t("binConfigPanel.disabledDescription")}
      control={
        <Controller
          name="isDisabled"
          control={form.control}
          render={({ field }) => (
            <Switch
              id="bin-disabled"
              aria-label={t("binConfigPanel.disabledLabel")}
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          )}
        />
      }
    />
  );

  const repackPackBins = useMemo(
    () =>
      effectiveMode.isRepackMode && selectedSet
        ? getRepackPackBins(configs, selectedSet)
        : [],
    [effectiveMode.isRepackMode, selectedSet, configs],
  );
  const isRepackPackBin =
    !isCatchAll &&
    !isDisabled &&
    repackPackBins.some((c) => c.binNumber === config.binNumber);
  const draftRepackPriority = form.watch("repackPriority");
  const repackPriorityOptions = Array.from(
    {
      length: Math.max(repackPackBins.length, draftRepackPriority ?? 0),
    },
    (_, i) => i + 1,
  );
  const repackFillOrder = useMemo(
    () =>
      sortRepackPackBins(
        repackPackBins.map((c) =>
          c.binNumber === config.binNumber
            ? { ...c, repackPriority: draftRepackPriority }
            : c,
        ),
      ),
    [repackPackBins, config.binNumber, draftRepackPriority],
  );

  const repackPriorityRow = isRepackPackBin && (
    <BinSettingRow
      key="repack-priority"
      id="bin-repack-priority"
      label={t("binConfigPanel.repackPriorityLabel")}
      description={t("binConfigPanel.repackPriorityDescription")}
      control={
        <Select
          value={
            draftRepackPriority == null
              ? REPACK_PRIORITY_AUTO_VALUE
              : String(draftRepackPriority)
          }
          onValueChange={(value) =>
            form.setValue(
              "repackPriority",
              !value || value === REPACK_PRIORITY_AUTO_VALUE
                ? null
                : Number(value),
              { shouldDirty: true },
            )
          }
        >
          <SelectTrigger
            id="bin-repack-priority"
            className="w-40"
            aria-label={t("binConfigPanel.repackPriorityLabel")}
          >
            <SelectValue>
              {draftRepackPriority == null
                ? t("binConfigPanel.repackPriorityAuto")
                : t("binCard.priority", { priority: draftRepackPriority })}
            </SelectValue>
          </SelectTrigger>
          <SelectContent align="end">
            <SelectGroup>
              <SelectItem value={REPACK_PRIORITY_AUTO_VALUE}>
                {t("binConfigPanel.repackPriorityAuto")}
              </SelectItem>
              {repackPriorityOptions.map((priority) => (
                <SelectItem key={priority} value={String(priority)}>
                  {t("binCard.priority", { priority })}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      }
    >
      {repackFillOrder.length > 1 && (
        <p className="text-xs text-foreground/70">
          {t("binConfigPanel.repackPriorityOrder", {
            order: repackFillOrder
              .map((c) => t("binLabel", { number: c.binNumber }))
              .join(", "),
          })}
        </p>
      )}
    </BinSettingRow>
  );

  const overflowRow = !isDisabled && (
    <BinSettingRow
      key="overflow"
      id="bin-overflow"
      label={t("binConfigPanel.overflowLabel")}
      description={
        overflowOptions.length === 0
          ? t("binConfigPanel.overflowNoOptions")
          : t("binConfigPanel.overflowDescription")
      }
      control={
        <Select
          value={overflowBin == null ? NO_OVERFLOW_VALUE : String(overflowBin)}
          onValueChange={(value) =>
            form.setValue(
              "overflowBin",
              !value || value === NO_OVERFLOW_VALUE ? null : Number(value),
              { shouldDirty: true },
            )
          }
        >
          <SelectTrigger
            id="bin-overflow"
            className="w-40"
            aria-label={t("binConfigPanel.overflowLabel")}
          >
            <SelectValue>
              {overflowBin == null
                ? t("binConfigPanel.overflowNone")
                : t("binLabel", { number: overflowBin })}
            </SelectValue>
          </SelectTrigger>
          <SelectContent align="end">
            <SelectGroup>
              <SelectItem value={NO_OVERFLOW_VALUE}>
                {t("binConfigPanel.overflowNone")}
              </SelectItem>
              {overflowOptions.map((c) => (
                <SelectItem key={c.binNumber} value={String(c.binNumber)}>
                  {t("binLabel", { number: c.binNumber })}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      }
    />
  );

  const overrideRow = !autoAssignField && !isCatchAll && !isClaimedOverflow && (
    <BinSettingRow
      key="override"
      id="bin-override"
      label={
        usesRuleBuilder
          ? t("ruleBuilder.checkFirst.label")
          : t("binConfigPanel.overrideLabel")
      }
      description={
        usesRuleBuilder
          ? t("ruleBuilder.checkFirst.description")
          : t("binConfigPanel.overrideDescription")
      }
      control={
        <Controller
          name="isOverride"
          control={form.control}
          render={({ field }) => (
            <Switch
              id="bin-override"
              aria-label={
                usesRuleBuilder
                  ? t("ruleBuilder.checkFirst.label")
                  : t("binConfigPanel.overrideLabel")
              }
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          )}
        />
      }
    />
  );

  const copiesRow = !autoAssignField &&
    !isCatchAll &&
    !isClaimedOverflow &&
    (!usesBinCopyRules || config.maxCopies != null) && (
    <BinSettingRow
      key="copies"
      id="bin-copies-by"
      label={t("binConfigPanel.copiesLabel")}
      description={t("binConfigPanel.maxCopiesDescription")}
      control={
        <Select
          value={copiesSelection}
          onValueChange={(value) => {
            if (!value || value === REPACK_ALLOW_DUPLICATES_VALUE) {
              form.setValue("maxCopies", null, { shouldDirty: true });
              return;
            }
            form.setValue("maxCopiesBy", value, { shouldDirty: true });
            if (maxCopies == null) {
              form.setValue("maxCopies", DEFAULT_MAX_COPIES, {
                shouldDirty: true,
              });
            }
          }}
        >
          <SelectTrigger
            id="bin-copies-by"
            className="w-48"
            aria-label={t("binConfigPanel.copiesLabel")}
          >
            <SelectValue>{copiesByLabel(copiesSelection)}</SelectValue>
          </SelectTrigger>
          <SelectContent align="end">
            <SelectGroup>
              <SelectItem value={REPACK_ALLOW_DUPLICATES_VALUE}>
                {t("binConfigPanel.copiesAllow")}
              </SelectItem>
              <SelectItem value={REPACK_UNIQUE_BY_PRINTING}>
                {t("binConfigPanel.copiesByPrinting")}
              </SelectItem>
              <SelectItem value={REPACK_UNIQUE_BY_NAME}>
                {t("binConfigPanel.copiesByName")}
              </SelectItem>
            </SelectGroup>
            {copiesByFields.length > 0 && (
              <>
                <SelectSeparator />
                <SelectGroup>
                  {copiesByFields.map((meta) => (
                    <SelectItem key={meta.field} value={meta.field}>
                      {t("binConfigPanel.copiesByField", { field: meta.label })}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </>
            )}
          </SelectContent>
        </Select>
      }
    >
      {maxCopies != null && (
        <Controller
          name="maxCopies"
          control={form.control}
          render={({ field }) => (
            <div className="flex items-center gap-2">
              <span className="text-xs text-foreground/70">
                {t("binConfigPanel.maxCopiesPrefix")}
              </span>
              <Input
                id="bin-max-copies-count"
                type="number"
                min={1}
                className="w-20"
                aria-label={t("binConfigPanel.maxCopiesCountLabel")}
                value={
                  field.value == null || Number.isNaN(field.value)
                    ? ""
                    : field.value
                }
                onChange={(e) =>
                  field.onChange(
                    e.target.value === "" ? Number.NaN : Number(e.target.value),
                  )
                }
              />
              <span className="text-xs text-foreground/70">
                {t("binConfigPanel.maxCopiesSuffix")}
              </span>
            </div>
          )}
        />
      )}
      <FieldError errors={[form.formState.errors.maxCopies]} />
    </BinSettingRow>
  );

  const maxCardsRow = !isDisabled && (
    <BinSettingRow
      key="max-cards"
      id="bin-max-cards"
      label={t("binConfigPanel.maxCardsLabel")}
      description={t("binConfigPanel.maxCardsDescription")}
      control={
        <Controller
          name="maxCards"
          control={form.control}
          render={({ field, fieldState }) => (
            <Input
              id="bin-max-cards"
              type="number"
              min={1}
              inputMode="numeric"
              className="w-24"
              placeholder={t("binConfigPanel.maxCardsPlaceholder")}
              aria-invalid={fieldState.invalid}
              value={field.value == null || Number.isNaN(field.value) ? "" : field.value}
              onChange={(e) =>
                field.onChange(e.target.value === "" ? null : Number(e.target.value))
              }
            />
          )}
        />
      }
    >
      <FieldError errors={[form.formState.errors.maxCards]} />
    </BinSettingRow>
  );

  const lowMatchRow = (
    <Controller
      key="low-match"
      name="lowMatchPercent"
      control={form.control}
      render={({ field }) => (
        <BinSettingRow
          id="bin-low-match"
          label={t("binConfigPanel.lowMatchLabel")}
          description={t("binConfigPanel.lowMatchDescription")}
          control={
            <Switch
              id="bin-low-match"
              aria-label={t("binConfigPanel.lowMatchLabel")}
              checked={field.value != null}
              onCheckedChange={(checked) =>
                field.onChange(checked ? DEFAULT_CATCH_ALL_MATCH_PERCENT : null)
              }
            />
          }
        >
          {field.value != null && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-foreground/70">
                {t("binConfigPanel.lowMatchPrefix")}
              </span>
              <Input
                id="bin-low-match-percent"
                type="number"
                min={1}
                max={100}
                className="w-20"
                aria-label={t("binConfigPanel.lowMatchLabel")}
                value={Number.isNaN(field.value) ? "" : field.value}
                onChange={(e) =>
                  field.onChange(
                    e.target.value === "" ? Number.NaN : Number(e.target.value),
                  )
                }
              />
              <span className="text-xs text-foreground/70">
                {t("binConfigPanel.lowMatchSuffix")}
              </span>
            </div>
          )}
          <FieldError errors={[form.formState.errors.lowMatchPercent]} />
        </BinSettingRow>
      )}
    />
  );

  const catchAllToggle = (
    <Controller
      name="isCatchAll"
      control={form.control}
      render={({ field }) => (
        <Button
          type="button"
          variant={field.value ? "outline-selected" : "outline"}
          data-tour="catch-all-toggle"
          onClick={() => {
            form.setValue("rules", emptyRuleGroup(), {
              shouldDirty: true,
            });
            form.setValue("lowMatchPercent", null, {
              shouldDirty: true,
            });
            form.setValue("isOverride", false, { shouldDirty: true });
            form.setValue("overridePriority", null, { shouldDirty: true });
            form.setValue("repackPriority", null, { shouldDirty: true });
            form.setValue("isDisabled", false, { shouldDirty: true });
            form.setValue("pickList", null, { shouldDirty: true });
            if (!field.value && keepsBinDrafts) {
              for (const savedConfig of savedConfigs) {
                const draft = binDrafts[savedConfig.binNumber];
                if (
                  savedConfig.binNumber !== config.binNumber &&
                  draft?.isCatchAll
                ) {
                  setBinDraft(savedConfig.binNumber, {
                    ...draft,
                    isCatchAll: false,
                  });
                }
              }
            }
            field.onChange(!field.value);
          }}
        >
          {usesRuleBuilder
            ? field.value
              ? t("ruleBuilder.takesEverythingElse")
              : t("ruleBuilder.useForEverythingElse")
            : field.value
              ? t("binConfigPanel.catchAllEnabled")
              : t("binConfigPanel.setCatchAll")}
        </Button>
      )}
    />
  );

  const catchAllNotice = isCatchAll && (
    <p className="-mt-2 mb-4 text-xs text-foreground/70">
      {usesRuleBuilder
        ? t("ruleBuilder.everythingElseDescription")
        : t("binConfigPanel.catchAllDescription")}
    </p>
  );

  const catchAllError = form.formState.errors.isCatchAll && (
    <FieldError errors={[form.formState.errors.isCatchAll]} />
  );

  const saveControls = (
    <>
      <SaveBar
        show={hasUnsavedChanges}
        {...(keepsBinDrafts
          ? { onSave: () => void saveAllDrafts() }
          : { formId: "bin-config-form" })}
        isSaving={isPending}
        onDiscard={() => {
          clearBinDrafts();
          form.reset();
        }}
        saveButtonDataTour="save-bin-config"
      />
      <UnsavedChangesGuard isDirty={hasUnsavedChanges} />
    </>
  );

  if (isModeDirty) {
    return <Callout>{t("binConfigPanel.modeChangePending")}</Callout>;
  }

  if (rulesLocked) {
    return (
      <>
        <form
          id="bin-config-form"
          onSubmit={form.handleSubmit(handleSave)}
          className="flex flex-col"
        >
          <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            {showTitle && (
              <h2 className="font-heading text-sm font-semibold">
                {t("binLabel", { number: config.binNumber })}
              </h2>
            )}
            {catchAllToggle}
          </div>
          {catchAllNotice}
          <div className={BIN_SETTINGS_LIST_CLASS}>
            {isCatchAll ? lowMatchRow : [disableRow, repackPriorityRow]}
          </div>
          {catchAllError}
        </form>
        {saveControls}
      </>
    );
  }

  if (effectiveMode.scanOnly) {
    return (
      <div className="flex flex-col gap-3 md:gap-2">
        <div className="flex items-center gap-4">
          {showTitle && (
            <h2 className="font-heading text-sm font-semibold">
              {t("binLabel", { number: config.binNumber })}
            </h2>
          )}
          {config.isCatchAll && (
            <Button type="button" variant="outline-selected" disabled>
              {t("binConfigPanel.catchAllEnabled")}
            </Button>
          )}
        </div>
        <Callout>{t("binConfigPanel.scanOnlyLocked")}</Callout>
      </div>
    );
  }

  const rulesSection = !isClaimedOverflow && (
    <section className="flex flex-col gap-3 md:gap-2">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="font-heading text-sm font-semibold">
            {isCatchAll
              ? usesRuleBuilder
                ? t("ruleBuilder.everythingElseRulesLabel")
                : t("binConfigPanel.catchAllRulesLabel")
              : t("binConfigPanel.rulesLabel")}
          </h3>
          <p className="text-xs text-foreground/70">
            {isCatchAll
              ? usesRuleBuilder
                ? t("ruleBuilder.everythingElseRulesDescription")
                : t("binConfigPanel.catchAllRulesDescription")
              : t("binConfigPanel.rulesSectionDescription")}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {canTransferRules && (
            <Button
              type="button"
              variant="outline"
              disabled={form.formState.isDirty}
              title={
                form.formState.isDirty
                  ? t("binRuleTransfer.saveFirst")
                  : undefined
              }
              onClick={() => setIsTransferOpen(true)}
            >
              <IconArrowsExchange />
              {t("binRuleTransfer.button")}
            </Button>
          )}
          {apiDocsUrl && (
            <a
              href={apiDocsUrl}
              target="_blank"
              rel="noreferrer"
              className="shrink-0 text-xs text-foreground/70 transition-colors hover:text-foreground"
            >
              {t("binConfigPanel.apiDocsLink")}
            </a>
          )}
        </div>
      </div>
      {!isCatchAll && autoAssignField ? (
        config.rules.conditions.length > 0 ? (
          <RuleSummary rules={config.rules} />
        ) : (
          <Callout>
            {t("binConfigPanel.autoAssignWaiting", {
              field: autoAssignFieldLabel,
            })}
          </Callout>
        )
      ) : (
        <Controller
          name="rules"
          control={form.control}
          render={({ field }) => (
            <RuleGroupEditor
              group={field.value as BinRuleGroup}
              onChange={field.onChange}
            />
          )}
        />
      )}
      {usesRuleBuilder && !isDisabled && (
        <BinMatchPreview binNumber={config.binNumber} />
      )}
    </section>
  );

  const emptyIntoCollectionRow = (
    <BinEmptyIntoCollectionRow
      key="empty-into-collection"
      control={form.control}
      gameGuid={selectedSet?.game?.guid ?? undefined}
    />
  );
  const settingsRows = (
    isPickList
      ? [disableRow, maxCardsRow, emptyIntoCollectionRow]
      : isCatchAll
        ? [lowMatchRow, maxCardsRow, emptyIntoCollectionRow]
        : ordersByFlow
          ? [disableRow, maxCardsRow, overflowRow, copiesRow, emptyIntoCollectionRow]
          : [
              disableRow,
              maxCardsRow,
              overflowRow,
              copiesRow,
              emptyIntoCollectionRow,
              overrideRow,
              isOverride && priorityRow,
            ]
  ).filter(Boolean);
  const advancedRows = (
    isPickList || !isCatchAll ? [] : [priorityRow]
  ).filter(Boolean);

  return (
    <>
      <form
        id="bin-config-form"
        onSubmit={form.handleSubmit(handleSave)}
        className="flex flex-col"
      >
        <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          {showTitle && (
            <h2 className="font-heading text-sm font-semibold">
              {t("binLabel", { number: config.binNumber })}
            </h2>
          )}
          {catchAllToggle}
        </div>
        {catchAllNotice}
        <ScrollArea>
          <div className="flex flex-col gap-6 md:gap-2 pb-2">
            {isDisabled && (
              <Callout>{t("binConfigPanel.disabledNotice")}</Callout>
            )}
            {sortSourceField}
            {isPickList ? (
              <BinPickListFields
                control={form.control}
                binGuid={config.pickList ? config.guid : undefined}
                savedPickList={config.pickList}
              />
            ) : (
              <>
                {isClaimedOverflow && (
                  <Callout>
                    {t("binConfigPanel.overflowTargetNotice", {
                      bins: overflowSources.join(", "),
                      count: overflowSources.length,
                    })}
                  </Callout>
                )}
                {!hidesRules && rulesSection}
              </>
            )}
            {settingsRows.length > 0 && (
              <section className="flex flex-col gap-2">
                <h3 className="font-heading text-sm font-semibold">
                  {t("binConfigPanel.settingsTitle")}
                </h3>
                <div className={BIN_SETTINGS_LIST_CLASS}>{settingsRows}</div>
              </section>
            )}
            {advancedRows.length > 0 && (
              <Accordion>
                <AccordionItem value="advanced" className="border-b-0">
                  <AccordionTrigger className="py-1">
                    {t("binConfigPanel.advancedTitle")}
                  </AccordionTrigger>
                  <AccordionContent className="pt-2">
                    <div className={BIN_SETTINGS_LIST_CLASS}>
                      {advancedRows}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            )}
          </div>
        </ScrollArea>
        {catchAllError}
        {form.formState.errors.rules && (
          <FieldError errors={[form.formState.errors.rules]} />
        )}
        <div className="mt-2 flex justify-end gap-2">
          <Button
            type="button"
            variant="destructive"
            onClick={handleClear}
            disabled={isPending}
          >
            {t("binConfigPanel.clear")}
          </Button>
        </div>
      </form>
      {saveControls}
      <BinRuleTransferDialog
        source={config}
        open={isTransferOpen}
        onOpenChange={setIsTransferOpen}
      />
    </>
  );
}
