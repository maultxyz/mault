import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { useScanCards } from "@/features/storage/api/use-scan-cards";
import { CardScanCamera } from "@/features/storage/components/card-scan-camera";
import { SCAN_CARDS_RESULT_VARIANTS } from "@/lib/constants/storage";
import type {
  ScanCardsPanelProps,
  ScanCardsResult,
} from "@/lib/interfaces/storage";
import { useTranslation } from "react-i18next";

export function ScanCardsPanel({ source, mode }: ScanCardsPanelProps) {
  const { t } = useTranslation("storage");
  const { t: tBusiness } = useTranslation("business");
  const { canScan, canQueueCard, isScanning, result, scanVideoFrame, scanSettledCard, undoCheck } =
    useScanCards(source);
  const checkedScanId = result?.checkedScanId;

  const resultTitle = (current: ScanCardsResult) => {
    const name = current.cardName ?? "";
    if (mode === "orderPick") {
      switch (current.kind) {
        case "checked":
          return tBusiness("orders.scanToPick.picked", {
            name,
            spot: current.locationName ?? "",
          });
        case "already-checked":
          return tBusiness("orders.scanToPick.alreadyPicked", { name });
        case "not-listed":
          return tBusiness("orders.scanToPick.notOnPick", { name });
      }
    }
    switch (current.kind) {
      case "checked":
        return mode === "verify"
          ? t("verify.scan.verified", {
              name,
              position: current.position ?? "",
            })
          : t("pickList.scan.picked", {
              name,
              location: current.locationName ?? "",
              position: current.position ?? "",
            });
      case "already-checked":
        return mode === "verify"
          ? t("verify.scan.alreadyVerified", { name })
          : t("pickList.scan.alreadyPicked", { name });
      case "not-listed":
        return mode === "verify"
          ? t("verify.scan.notInLocation", { name })
          : t("pickList.scan.notOnList", { name });
      case "no-match":
        return t("pickList.scan.noMatch");
      case "failed":
        return t("pickList.scan.failed");
    }
  };

  return (
    <section className="flex flex-col gap-3 md:gap-2 rounded-card border bg-card p-3 md:p-2.5 animate-in fade-in motion-reduce:animate-none">
      <CardScanCamera
        canScan={canScan}
        isScanning={isScanning}
        scanLabel={t("pickList.scan.scanCard")}
        cameraFailedMessage={t("pickList.scan.cameraFailed")}
        videoClassName="aspect-[4/3] md:aspect-[2.5/3.5]"
        onScan={(video, canvas) => void scanVideoFrame(video, canvas)}
        automatic={{
          canCapture: canQueueCard,
          offersScanAgain: result?.kind === "no-match" || result?.kind === "failed",
          scanAgainLabel: t("pickList.scan.scanAgain"),
          onCapture: scanSettledCard,
        }}
      />
      <div role="status">
        {result ? (
          <Callout
            key={result.resultId}
            variant={SCAN_CARDS_RESULT_VARIANTS[result.kind]}
            className="animate-in fade-in motion-reduce:animate-none"
          >
            {resultTitle(result)}
          </Callout>
        ) : (
          <p className="text-xs text-foreground/70">
            {mode === "orderPick"
              ? tBusiness("orders.scanToPick.hint")
              : mode === "verify"
                ? t("verify.scan.hint")
                : t("pickList.scan.hint")}
          </p>
        )}
      </div>
      {checkedScanId && (
        <Button type="button" variant="outline" className="self-start" onClick={() => undoCheck(checkedScanId)}>
          {t("pickList.scan.undo")}
        </Button>
      )}
    </section>
  );
}
