import { LoadErrorCallout } from "@/components/load-error-callout";
import { binsQueryOptions } from "@/features/bins/api/sort-bins";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { BinCard } from "@/features/bins/components/bin-card";
import { BinListSkeleton } from "@/features/bins/components/bin-list-skeleton";
import { useOrg } from "@/features/companies/api/use-organization";
import type { BinListProps } from "@/lib/interfaces/bins";
import { useRulePreview } from "@/features/bins/api/use-rule-preview";
import { useShowsRuleList } from "@/features/bins/api/use-shows-rule-list";
import {
  findRuleWarnings,
  getAlphabetPassLabels,
  getOverflowSources,
  getRepackPackBins,
  isRulesMode,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useMemo } from "react";
import { SortTestButton } from "@/features/bins/components/sort-test-button";
import { useBinMachineLayout } from "@/features/bins/api/use-bin-machine-layout";
import { cn } from "@/lib/utils";

export function BinList({ onOpenBin }: BinListProps) {
  const { t } = useTranslation("bins");
  const {
    draftConfigs: configs,
    binDrafts,
    usesRuleBuilder,
    selectedBin,
    setSelectedBin,
    hasCatchAll,
    effectiveMode,
    isModeDirty,
    selectedSet,
  } = useBinConfigs();
  const isAutoAssign = !!effectiveMode.autoAssignField;
  const isScanOnly = effectiveMode.scanOnly;
  const showOverflow = isRulesMode(effectiveMode) && !isModeDirty;
  const alphabetLetters =
    effectiveMode.isAlphabetMode && !isModeDirty
      ? getAlphabetPassLabels(
          configs,
          selectedSet?.alphabetPass ?? 0,
          selectedSet?.alphabetPrefix ?? "",
        )
      : null;
  const repackPackBins =
    effectiveMode.isRepackMode && !isModeDirty && selectedSet
      ? new Set(
          getRepackPackBins(configs, selectedSet).map((bin) => bin.binNumber),
        )
      : null;
  const showsRuleList = useShowsRuleList();
  const preview = useRulePreview();
  const warningCountByBin = useMemo(() => {
    const counts = new Map<number, number>();
    if (!usesRuleBuilder) return counts;
    for (const warning of findRuleWarnings(configs)) {
      if (warning.binNumber == null) continue;
      counts.set(warning.binNumber, (counts.get(warning.binNumber) ?? 0) + 1);
    }
    return counts;
  }, [usesRuleBuilder, configs]);
  const showsRecentCardCounts =
    usesRuleBuilder && !isModeDirty && preview.cards.length > 0;
  const { activeOrg } = useOrg();
  const { isLoading, isError, refetch } = useQuery({
    ...binsQueryOptions,
    enabled: !!activeOrg,
  });
  const binNumbers = useMemo(
    () => configs.map((config) => config.binNumber),
    [configs],
  );
  const layout = useBinMachineLayout(binNumbers);
  const configByBin = useMemo(
    () => new Map(configs.map((config) => [config.binNumber, config])),
    [configs],
  );
  const slots = [
    ...layout.rows.flatMap((row, rowIndex) =>
      row.map((binNumber, slot) => ({
        key: `row-${rowIndex}-${slot}`,
        config: binNumber != null ? configByBin.get(binNumber) : undefined,
        cellClassName: cn(rowIndex > 0 && "border-t", slot === 0 && "border-r"),
      })),
    ),
    ...layout.bottom.map((binNumber, index) => ({
      key: `bottom-${binNumber}`,
      config: configByBin.get(binNumber),
      cellClassName: cn(
        "col-span-2",
        (layout.rows.length > 0 || index > 0) && "border-t",
      ),
    })),
  ];

  if (isLoading) {
    return <BinListSkeleton />;
  }

  if (showsRuleList && !onOpenBin) return null;

  if (isError && configs.length === 0) {
    return (
      <LoadErrorCallout
        message={t("binList.loadFailed")}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="flex flex-col gap-2 overflow-y-auto" data-tour="bin-list">
      <SortTestButton disabled={isModeDirty} />
      <div className="grid grid-cols-2 overflow-hidden rounded-card bg-card">
        {slots.map(({ key, config, cellClassName }) =>
          config ? (
            <div key={key} className={cn("flex min-w-0", cellClassName)}>
              <BinCard
                className="h-full rounded-none"
                config={config}
                showPickList={isRulesMode(effectiveMode) && !isModeDirty}
                active={config.binNumber === selectedBin}
                isAutoAssign={isAutoAssign}
                isScanOnly={isScanOnly}
                isScanOnlyTarget={
                  isScanOnly &&
                  !isModeDirty &&
                  config.binNumber ===
                    (selectedSet?.scanOnlyBin ??
                      configs.find((c) => c.isCatchAll)?.binNumber)
                }
                isChaosMode={effectiveMode.isChaosMode && !isModeDirty}
                alphabetLetter={
                  alphabetLetters
                    ? (alphabetLetters.get(config.binNumber) ?? null)
                    : undefined
                }
                repackPriority={
                  repackPackBins?.has(config.binNumber)
                    ? config.repackPriority
                    : null
                }
                showOverflow={showOverflow}
                overflowSources={
                  showOverflow
                    ? getOverflowSources(configs, config.binNumber).map(
                        (source) => source.binNumber,
                      )
                    : []
                }
                disabled={isModeDirty}
                hasUnsavedChanges={config.binNumber in binDrafts}
                warningCount={
                  showOverflow ? warningCountByBin.get(config.binNumber) : 0
                }
                recentCardCount={
                  showsRecentCardCounts
                    ? (preview.countByBin.get(config.binNumber) ?? 0)
                    : null
                }
                onClick={() =>
                  onOpenBin
                    ? onOpenBin(config.binNumber)
                    : setSelectedBin(config.binNumber)
                }
              />
            </div>
          ) : (
            <div key={key} className={cellClassName} />
          ),
        )}
      </div>
      {!hasCatchAll && (
        <p role="alert" className="text-xs text-destructive">
          {usesRuleBuilder
            ? t("ruleBuilder.warnings.noCatchAll")
            : t("binList.needCatchAll")}
        </p>
      )}
    </div>
  );
}
