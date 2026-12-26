import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { devicesQueryOptions } from "@/features/calibration/api/devices";
import { useCollections } from "@/features/collections/api/use-collections";
import { useOrg } from "@/features/companies/api/use-organization";
import {
  useSetupChecklistDismissed,
  useSortingRulesVisited,
} from "@/features/home/lib/setup-checklist-flags";
import { SORTING_RULES_PATH } from "@/lib/constants/bins";
import { CALIBRATE_PATH } from "@/lib/constants/calibration";
import { COLLECTIONS_PATH } from "@/lib/constants/collections";
import { SCANNER_PATH } from "@/lib/constants/scanner";
import type { HomeSetupChecklistProps, SetupChecklistStep } from "@/lib/interfaces/home";
import { cn } from "@/lib/utils";
import { IconCircle, IconCircleCheckFilled, IconX } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function HomeSetupChecklist({ cardCount }: HomeSetupChecklistProps) {
  const { t } = useTranslation("home");
  const { activeOrg } = useOrg();
  const { collections } = useCollections();
  const devices = useQuery(devicesQueryOptions(activeOrg?.id));
  const [isDismissed, setIsDismissed] = useSetupChecklistDismissed();
  const [hasVisitedSortingRules] = useSortingRulesVisited();
  const hasSetUpSorter = (devices.data ?? []).some((device) => device.setupCompletedAt != null);
  const steps: SetupChecklistStep[] = [
    { key: "collection", to: COLLECTIONS_PATH, isDone: collections.length > 0 },
    { key: "firstScan", to: SCANNER_PATH, isDone: cardCount > 0 },
    { key: "sorter", to: CALIBRATE_PATH, isDone: hasSetUpSorter },
    { key: "sortingRules", to: SORTING_RULES_PATH, isDone: hasVisitedSortingRules },
  ];
  const doneCount = steps.filter((step) => step.isDone).length;
  const nextStep = steps.find((step) => !step.isDone);

  if (isDismissed || !nextStep || devices.isPending) return null;

  return (
    <section
      aria-labelledby="home-setup-checklist-heading"
      className="flex flex-col gap-2 rounded-card border bg-card p-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 id="home-setup-checklist-heading" className="font-heading text-sm font-semibold">
            {t("setupChecklist.title")}
          </h2>
          <p className="text-xs text-foreground/70">
            {t("setupChecklist.progress", { done: doneCount, total: steps.length })}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("setupChecklist.dismiss")}
          title={t("setupChecklist.dismiss")}
          onClick={() => setIsDismissed(true)}
        >
          <IconX />
        </Button>
      </div>
      <Progress
        value={(doneCount / steps.length) * 100}
        aria-label={t("setupChecklist.progress", { done: doneCount, total: steps.length })}
      />
      <ol className="flex flex-col divide-y divide-border">
        {steps.map((step) => (
          <li key={step.key} className="flex items-center gap-2.5 py-2">
            {step.isDone ? (
              <IconCircleCheckFilled
                className="size-4 shrink-0 text-success-foreground"
                aria-label={t("setupChecklist.done")}
              />
            ) : (
              <IconCircle
                className="size-4 shrink-0 text-foreground/40"
                aria-label={t("setupChecklist.notDone")}
              />
            )}
            <span className="flex min-w-0 flex-1 flex-col">
              <span className={cn("text-sm font-medium", step.isDone && "text-foreground/70 line-through decoration-1")}>
                {t(`setupChecklist.steps.${step.key}.title`)}
              </span>
              <span className="text-xs text-foreground/70">
                {t(`setupChecklist.steps.${step.key}.description`)}
              </span>
            </span>
            {!step.isDone && (
              <Button
                variant={step === nextStep ? "default" : "outline"}
                nativeButton={false}
                render={<Link to={step.to} />}
              >
                {t(`setupChecklist.steps.${step.key}.action`)}
              </Button>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
