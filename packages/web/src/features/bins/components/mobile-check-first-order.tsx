import { EmptyState } from "@/components/empty-state";
import { SaveBar } from "@/components/save-bar";
import { Button } from "@/components/ui/button";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import {
  binFormValuesFromConfig,
  binSaveInputFromForm,
  isClaimedOverflowBin,
} from "@/features/bins/lib/bin-drafts";
import { formatRuleGroupSentence } from "@/features/bins/lib/rule-format";
import {
  binsWithChangedPriority,
  binsWithCheckedFirstMove,
  checkedFirstBins,
  type BinConfig,
  type CheckFirstMoveDirection,
} from "@magic-vault/shared";
import { IconArrowDown, IconArrowUp, IconListNumbers } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function MobileCheckFirstOrder() {
  const { t } = useTranslation("bins");
  const { configs, saveAsync, ruleFieldDefinitions } = useBinConfigs();
  const [draftConfigs, setDraftConfigs] = useState<BinConfig[] | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const shownConfigs = draftConfigs ?? configs;
  const orderedBins = checkedFirstBins(shownConfigs);
  const changedBins = binsWithChangedPriority(configs, shownConfigs);
  const binLabel = (config: BinConfig) =>
    config.isCatchAll
      ? t("binConfigPanel.priorityOrderCatchAll", { number: config.binNumber })
      : t("binLabel", { number: config.binNumber });

  const move = (config: BinConfig, direction: CheckFirstMoveDirection) => {
    const next = binsWithCheckedFirstMove(shownConfigs, config.binNumber, direction);
    setDraftConfigs(next);
    setAnnouncement(
      t("ruleBuilder.checkFirst.moved", {
        bin: binLabel(config),
        position:
          checkedFirstBins(next).findIndex((candidate) => candidate.binNumber === config.binNumber) + 1,
        count: orderedBins.length,
      }),
    );
  };

  const save = async () => {
    setIsSaving(true);
    for (const config of changedBins) {
      const saved = await saveAsync(
        binSaveInputFromForm(config, binFormValuesFromConfig(config), {
          rulesLocked: false,
          autoAssignField: null,
          isClaimedOverflow: isClaimedOverflowBin(configs, config.binNumber),
        }),
      );
      if (!saved) {
        setIsSaving(false);
        return;
      }
    }
    setIsSaving(false);
    setDraftConfigs(null);
  };

  if (orderedBins.length < 2) {
    return (
      <EmptyState icon={IconListNumbers} title={t("ruleBuilder.checkFirst.orderTitle")} />
    );
  }

  return (
    <>
      <p className="text-sm text-foreground/70">{t("ruleBuilder.checkFirst.orderHint")}</p>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <ol className="flex flex-col divide-y divide-border overflow-hidden rounded-card border bg-card">
        {orderedBins.map((config, index) => (
          <li key={config.binNumber} className="flex items-center gap-3 px-3 py-3">
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-sm font-medium">{`${index + 1}. ${binLabel(config)}`}</span>
              <span className="text-xs text-foreground/70 wrap-break-word">
                {formatRuleGroupSentence(config.rules, ruleFieldDefinitions, t)}
              </span>
            </span>
            <span className="flex shrink-0 gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={t("ruleBuilder.checkFirst.earlierBin", { bin: binLabel(config) })}
                disabled={index === 0 || isSaving}
                onClick={() => move(config, "earlier")}
              >
                <IconArrowUp />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={t("ruleBuilder.checkFirst.laterBin", { bin: binLabel(config) })}
                disabled={index === orderedBins.length - 1 || isSaving}
                onClick={() => move(config, "later")}
              >
                <IconArrowDown />
              </Button>
            </span>
          </li>
        ))}
      </ol>
      <SaveBar
        show={changedBins.length > 0}
        isSaving={isSaving}
        onSave={() => void save()}
        onDiscard={() => setDraftConfigs(null)}
      />
      <UnsavedChangesGuard isDirty={changedBins.length > 0 && !isSaving} />
    </>
  );
}
