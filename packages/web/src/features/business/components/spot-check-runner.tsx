import { CardImage } from "@/components/card-image";
import { ScanPhoto } from "@/components/scan-photo";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  accuracyCheckQueryOptions,
  completeAccuracyCheck,
  recordAccuracySample,
} from "@/features/business/api/business";
import { useBusinessAccess, useBusinessAction } from "@/features/business/api/use-business";
import { useBusinessStages } from "@/features/business/api/use-business-stages";
import { BusinessDetailHeader } from "@/features/business/components/business-detail-header";
import { BusinessNextStep } from "@/features/business/components/business-next-step";
import { ReportFigures } from "@/features/business/components/report-figures";
import { SpotCheckSkeleton } from "@/features/business/components/spot-check-skeleton";
import { StatusBadge } from "@/features/business/components/status-badge";
import { formatDateTime, formatPercent } from "@/features/business/lib/format";
import { intakeLotPath, REPORT_PAGE_STACK_CLASS } from "@/lib/constants/business";
import { collectionViewPath } from "@/lib/constants/collections";
import type { SpotCheckRunnerProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import type { AccuracySampleResult } from "@magic-vault/shared";
import {
  IconArrowLeft,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconExternalLink,
  IconFlagCheck,
  IconX,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function SpotCheckRunner({ guid, onClose }: SpotCheckRunnerProps) {
  const { t } = useTranslation("business");
  const run = useBusinessAction();
  const { access } = useBusinessAccess();
  const listingsPath = useBusinessStages().find(({ stage }) => stage === "listings")?.path;
  const { data: check, isLoading } = useQuery(accuracyCheckQueryOptions(guid));
  const [index, setIndex] = useState<number | null>(null);
  const [pending, setPending] = useState(false);

  if (isLoading || !check) return <SpotCheckSkeleton />;

  const firstOpen = check.samples.findIndex((sample) => sample.result === null);
  const current = Math.min(
    index ?? (firstOpen === -1 ? 0 : firstOpen),
    check.samples.length - 1,
  );
  const sample = check.samples[current];
  const isOpen = check.status === "open";
  const canRecord = isOpen && (access?.canRunSpotChecks ?? false);
  const wrong = check.samples.filter((s) => s.result === "incorrect");

  const record = async (result: AccuracySampleResult) => {
    setPending(true);
    const saved = await run(
      () => recordAccuracySample(check.guid, { scanId: sample.scanId, result }),
      undefined,
      { refreshes: ["accuracy"] },
    );
    setPending(false);
    if (saved && current < check.samples.length - 1) setIndex(current + 1);
  };

  const finish = async () => {
    setPending(true);
    await run(() => completeAccuracyCheck(check.guid), t("accuracy.finished"), {
      refreshes: ["accuracy"],
    });
    setPending(false);
  };

  return (
    <div className={REPORT_PAGE_STACK_CLASS}>
      <Button variant="ghost" className="self-start" onClick={onClose}>
        <IconArrowLeft />
        {t("accuracy.back")}
      </Button>
      <BusinessDetailHeader
        title={t("accuracy.checkTitle", { name: check.collectionName })}
        badges={<StatusBadge status={check.status} />}
        meta={
          <>
            {[formatDateTime(check.createdAt), check.createdByName].filter(Boolean).join(" · ")}
            {check.intakeLotGuid && (
              <>
                {" · "}
                <Link
                  to={intakeLotPath(check.intakeLotGuid)}
                  className="rounded-sm underline underline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {t("accuracy.openIntake")}
                </Link>
              </>
            )}
          </>
        }
        actions={
          canRecord && (
            <Button
              variant={check.checked < check.sampleSize ? "outline" : "default"}
              disabled={pending || check.checked === 0}
              onClick={() => void finish()}
            >
              <IconFlagCheck />
              {t("accuracy.finish")}
            </Button>
          )
        }
      />
      {!isOpen && (
        <BusinessNextStep
          title={t("accuracy.done.title")}
          description={
            wrong.length > 0
              ? t("accuracy.done.wrong", { count: wrong.length })
              : t("accuracy.done.allCorrect")
          }
          to={listingsPath}
          actionLabel={t("accuracy.done.action")}
        />
      )}

      <ReportFigures
        heading={t("accuracy.progress")}
        tiles={[
          {
            key: "checked",
            label: t("accuracy.checked"),
            value: `${check.checked}/${check.sampleSize}`,
          },
          { key: "wrong", label: t("accuracy.wrong"), value: check.incorrect },
          {
            key: "accuracy",
            label: t("accuracy.estimate"),
            value: formatPercent(check.estimate?.accuracy),
          },
          {
            key: "range",
            label: t("accuracy.range"),
            value: check.estimate
              ? `${formatPercent(check.estimate.low)} - ${formatPercent(check.estimate.high)}`
              : null,
          },
        ]}
      />

      {sample && (
        <div className="flex flex-col gap-3 md:gap-2 rounded-card border bg-card p-4 md:p-2.5">
          <div className="flex items-center justify-between gap-1.5">
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("accuracy.previous")}
              disabled={current === 0}
              onClick={() => setIndex(current - 1)}
            >
              <IconChevronLeft />
            </Button>
            <p role="status" className="text-xs tabular-nums text-foreground/70">
              {t("accuracy.position", {
                current: current + 1,
                total: check.samples.length,
              })}
            </p>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("accuracy.next")}
              disabled={current >= check.samples.length - 1}
              onClick={() => setIndex(current + 1)}
            >
              <IconChevronRight />
            </Button>
          </div>
          <div className="flex flex-col gap-3 md:flex-row md:gap-4">
            <div className="grid grid-cols-2 gap-4 md:w-lg md:shrink-0">
              <figure className="flex flex-col gap-1">
                <figcaption className="text-xs text-foreground/70">
                  {t("accuracy.scanned")}
                </figcaption>
                <div className="aspect-[2.5/3.5] overflow-hidden rounded-md bg-muted">
                  {sample.capturedImageUrl && (
                    <ScanPhoto
                      src={sample.capturedImageUrl}
                      alt={t("accuracy.scanned")}
                    />
                  )}
                </div>
              </figure>
              <figure className="flex flex-col gap-1">
                <figcaption className="text-xs text-foreground/70">
                  {t("accuracy.matched")}
                </figcaption>
                <div className="aspect-[2.5/3.5] overflow-hidden rounded-md bg-muted">
                  {sample.card && (
                    <CardImage src={sample.card.image?.normal} alt={sample.card.name} />
                  )}
                </div>
              </figure>
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-3 md:justify-center">
              {sample.card ? (
                <p className="text-sm">
                  <span className="font-medium">{sample.card.name}</span>{" "}
                  <span className="text-foreground/70">
                    {sample.card.set.toUpperCase()} #{sample.card.collectorNumber} ·{" "}
                    {sample.condition}
                    {sample.isFoil ? ` · ${t("table.foil")}` : ""}
                  </span>
                </p>
              ) : (
                <p className="text-sm text-foreground/70">{t("accuracy.cardGone")}</p>
              )}
              {isOpen && sample.card && (
                <div className="flex gap-1.5 md:max-w-80">
                  <Button
                    variant={sample.result === "incorrect" ? "destructive" : "outline"}
                    className="flex-1"
                    aria-pressed={sample.result === "incorrect"}
                    disabled={pending || !canRecord}
                    onClick={() => void record("incorrect")}
                  >
                    <IconX />
                    {t("accuracy.markWrong")}
                  </Button>
                  <Button
                    variant={sample.result === "correct" ? "default" : "outline"}
                    className="flex-1"
                    aria-pressed={sample.result === "correct"}
                    disabled={pending || !canRecord}
                    onClick={() => void record("correct")}
                  >
                    <IconCheck />
                    {t("accuracy.markCorrect")}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {wrong.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="font-heading text-sm font-semibold">
            {t("accuracy.wrongList")}
          </h3>
          <div className="flex flex-col divide-y divide-border overflow-hidden rounded-card border bg-card">
            {wrong.map((entry) => (
              <div key={entry.scanId} className="flex items-center gap-2 px-3 py-2">
                <span className="min-w-0 flex-1 truncate text-sm">
                  {entry.card?.name ?? t("accuracy.cardGone")}
                </span>
                <Link
                  to={`${collectionViewPath(check.collectionGuid)}/cards/${entry.scanId}`}
                  className={cn(buttonVariants({ variant: "ghost", size: "default" }))}
                >
                  <IconExternalLink />
                  {t("accuracy.fix")}
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
