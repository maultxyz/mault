import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { useOrderSortPass } from "@/features/bins/api/use-order-sort-pass";
import { OrderSortStepActions } from "@/features/bins/components/order-sort-step-actions";
import { OrderSortStepDialog } from "@/features/bins/components/order-sort-step-dialog";
import { useIsSessionActive } from "@/features/scanner/api/use-is-session-active";
import { useScannedCards } from "@/features/scanner/api/use-scanned-cards";
import { getPiScanState, subscribePiScan } from "@/features/scanner/lib/pi-scan-store";
import { OrderSortMissingDialog } from "@/features/scanner/components/order-sort-missing-dialog";
import { useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";

export function OrderSortPassControl() {
  const { t } = useTranslation("scanner");
  const { isPresetMutating } = useBinConfigs();
  const { orderSortProgress: localProgress } = useScannedCards();
  const isTimerActive = useIsSessionActive();
  const piSession = useSyncExternalStore(subscribePiScan, getPiScanState);
  const orderSortProgress = piSession.orderSortProgress ?? localProgress;
  const { isActive, pass, nextSiblingPath } = useOrderSortPass();
  const [pendingPath, setPendingPath] = useState<number[] | null>(null);
  const [isMissingOpen, setIsMissingOpen] = useState(false);

  if (!isActive || !pass) return null;

  const actions = (
    <OrderSortStepActions
      pass={pass}
      nextSiblingPath={nextSiblingPath}
      disabled={isPresetMutating || isTimerActive}
      onChoose={setPendingPath}
    />
  );

  return (
    <div className="flex flex-none flex-col gap-2 rounded-card border bg-card p-3 md:p-2.5">
      <div className="flex min-w-0 flex-col">
        <span className="text-sm font-medium">
          {t("orderSortControl.range", {
            first: pass.firstPosition,
            last: pass.lastPosition,
          })}
        </span>
        <span className="text-xs text-foreground/70">
          {t("orderSortControl.cards", { count: pass.cardCount })}
        </span>
      </div>
      {orderSortProgress && (
        <div className="flex flex-col gap-1.5">
          <Progress
            value={orderSortProgress.scannedCount}
            max={Math.max(orderSortProgress.expectedCount, 1)}
            aria-label={t("orderSortControl.progressLabel")}
          />
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="text-xs tabular-nums" role="status">
              {t("orderSortControl.progress", {
                scanned: orderSortProgress.scannedCount,
                count: orderSortProgress.expectedCount,
              })}
            </span>
            {orderSortProgress.missingCount > 0 && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsMissingOpen(true)}
              >
                {t("orderSortControl.showMissing", {
                  count: orderSortProgress.missingCount,
                })}
              </Button>
            )}
          </div>
          <OrderSortMissingDialog
            open={isMissingOpen}
            progress={orderSortProgress}
            onOpenChange={setIsMissingOpen}
          />
        </div>
      )}
      {isTimerActive ? (
        <Tooltip>
          <TooltipTrigger render={<div />}>
            {actions}
            <span className="sr-only">{t("orderSortControl.stopFirst")}</span>
          </TooltipTrigger>
          <TooltipContent>{t("orderSortControl.stopFirst")}</TooltipContent>
        </Tooltip>
      ) : (
        actions
      )}
      <OrderSortStepDialog
        pendingPath={pendingPath}
        onClose={() => setPendingPath(null)}
      />
    </div>
  );
}
