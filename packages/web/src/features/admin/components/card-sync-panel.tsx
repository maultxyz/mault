import { Progress } from "@/components/ui/progress";
import { LANGUAGE_LABELS } from "@magic-vault/shared";
import { SettingsSection } from "@/components/settings-section";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useCardSync } from "@/features/admin/api/use-card-sync";
import { usePiHost } from "@/hooks/use-pi-host";
import { formatDuration } from "@/features/admin/lib/format-duration";
import { browserSyncParallel } from "@/lib/constants/admin";
import { SYNC_STATUS_COLORS } from "@/lib/constants/colors";
import {
  SYNC_QUEUE_MAX_ENTRIES,
  SYNC_VECTORIZE_CONCURRENCY_DEFAULT,
  SYNC_VECTORIZE_CONCURRENCY_OPTIONS,
} from "@magic-vault/shared";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export function CardSyncPanel() {
  const { t } = useTranslation("admin");
  const piHost = usePiHost();
  const {
    syncState,
    sources,
    isRunning,
    total,
    done,
    etaMs,
    cardsPerMinute,
    embeddingCount,
    start,
    isStarting,
    addToQueue,
    isQueueing,
    removeFromQueue,
    cancel,
    isCancelling,
  } = useCardSync();
  const logRef = useRef<HTMLDivElement>(null);
  const concurrencySelectId = useId();
  const [syncGameKey, setSyncGameKey] = useState<string | null>(null);
  const [syncLang, setSyncLang] = useState<string>("en");
  const [forceResync, setForceResync] = useState(false);
  const [concurrency, setConcurrency] = useState(
    SYNC_VECTORIZE_CONCURRENCY_DEFAULT,
  );

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [syncState.logs]);

  const selectedSource = sources.find((s) => s.gameKey === syncGameKey);
  const queuedSyncs = syncState.queue ?? [];
  const queueEnabled = useFeatureFlag("cardSyncQueue") && isRunning;
  const queueIsFull = queuedSyncs.length >= SYNC_QUEUE_MAX_ENTRIES;
  const showsSyncOptions = !isRunning || (queueEnabled && !queueIsFull);
  const sourceLabel = (gameKey: string, lang: string) =>
    `${sources.find((s) => s.gameKey === gameKey)?.label ?? gameKey}${
      lang !== "en" ? ` (${LANGUAGE_LABELS[lang] ?? lang})` : ""
    }`;

  return (
    <SettingsSection
      heading={t("cardImageVectors.heading")}
      badge={
        <p
          role="status"
          className="text-xs font-medium"
          style={{ color: SYNC_STATUS_COLORS[syncState.status] }}
        >
          {t(`cardImageVectors.syncStatus.${syncState.status}`)}
          {isRunning && `: ${sourceLabel(syncState.gameKey, syncState.lang)}`}
        </p>
      }
    >
      <div className="flex flex-col gap-4 md:gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 shrink-0">
            {showsSyncOptions && (
              <Select
                value={syncGameKey}
                onValueChange={(value) => {
                  setSyncGameKey(value);
                  const source = sources.find((s) => s.gameKey === value);
                  setSyncLang(source?.languages[0] ?? "en");
                }}
              >
                <SelectTrigger
                  className="w-56"
                  aria-label={t("cardImageVectors.gameLabel")}
                >
                  <SelectValue
                    placeholder={t("cardImageVectors.selectGamePlaceholder")}
                  >
                    {selectedSource?.label}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {sources.map((source) => (
                    <SelectItem key={source.gameKey} value={source.gameKey}>
                      {source.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {showsSyncOptions &&
              (selectedSource?.languages.length ?? 0) > 1 && (
              <Select
                value={syncLang}
                onValueChange={(value) => setSyncLang(value ?? "en")}
              >
                <SelectTrigger
                  className="w-32"
                  aria-label={t("cardImageVectors.languageLabel")}
                >
                  <SelectValue
                    placeholder={t("cardImageVectors.languagePlaceholder")}
                  >
                    {LANGUAGE_LABELS[syncLang] ?? syncLang}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {selectedSource?.languages.map((lang) => (
                    <SelectItem key={lang} value={lang}>
                      {LANGUAGE_LABELS[lang] ?? lang}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {isRunning ? (
              <Button
                variant="outline"
                disabled={isCancelling}
                onClick={() => cancel()}
              >
                {isCancelling
                  ? t("cardImageVectors.cancellingButton")
                  : t("cancel")}
              </Button>
            ) : piHost ? (
              <>
                <Button
                  disabled={isStarting || !syncGameKey}
                  onClick={() =>
                    start(syncGameKey!, syncLang, false, concurrency, "browser")
                  }
                >
                  {isStarting
                    ? t("starting")
                    : t("cardImageVectors.startOnComputerButton")}
                </Button>
                <Button
                  variant="outline"
                  disabled={isStarting || !syncGameKey}
                  onClick={() =>
                    start(syncGameKey!, syncLang, forceResync, concurrency)
                  }
                >
                  {t("cardImageVectors.startSyncButton")}
                </Button>
              </>
            ) : (
              <Button
                disabled={isStarting || !syncGameKey}
                onClick={() =>
                  start(syncGameKey!, syncLang, forceResync, concurrency)
                }
              >
                {isStarting
                  ? t("starting")
                  : t("cardImageVectors.startSyncButton")}
              </Button>
            )}
          </div>
        </div>

        {queueEnabled && !queueIsFull && (
          <div className="flex flex-wrap items-center gap-1.5">
            {piHost && (
              <Button
                variant="outline"
                disabled={isQueueing || !syncGameKey}
                onClick={() =>
                  addToQueue(syncGameKey!, syncLang, false, concurrency, "browser")
                }
              >
                {t("cardImageVectors.queueOnComputerButton")}
              </Button>
            )}
            <Button
              variant="outline"
              disabled={isQueueing || !syncGameKey}
              onClick={() =>
                addToQueue(syncGameKey!, syncLang, forceResync, concurrency)
              }
            >
              {t("cardImageVectors.addToQueueButton")}
            </Button>
          </div>
        )}

        {queuedSyncs.length > 0 && (
          <div className="flex flex-col gap-1">
            <p className="text-xs font-medium text-foreground/70">
              {t("cardImageVectors.queueHeading")}
            </p>
            <ol className="flex flex-col gap-1">
              {queuedSyncs.map((entry) => {
                const entryLabel = sourceLabel(entry.gameKey, entry.lang);
                return (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-foreground/6 py-1 pl-3 pr-1"
                  >
                    <span className="min-w-0 truncate text-sm">
                      {entryLabel}
                      <span className="text-xs text-foreground/70">
                        {[
                          entry.vectorizeOn === "browser"
                            ? t("cardImageVectors.queueEntryOnComputer")
                            : null,
                          entry.forceResync
                            ? t("cardImageVectors.queueEntryForceResync")
                            : null,
                          entry.concurrency !== undefined
                            ? t("cardImageVectors.queueEntryConcurrency", {
                                count: entry.concurrency,
                              })
                            : null,
                        ]
                          .filter(Boolean)
                          .map((detail) => ` · ${detail}`)
                          .join("")}
                      </span>
                    </span>
                    <Button
                      variant="ghost"
                      aria-label={t("cardImageVectors.removeQueuedSync", {
                        source: entryLabel,
                      })}
                      onClick={() => removeFromQueue(entry.id)}
                    >
                      {t("cardImageVectors.removeQueuedSyncButton")}
                    </Button>
                  </li>
                );
              })}
            </ol>
            {queueEnabled && queueIsFull && (
              <p className="text-xs text-foreground/70">
                {t("cardImageVectors.queueFull", {
                  count: SYNC_QUEUE_MAX_ENTRIES,
                })}
              </p>
            )}
          </div>
        )}

        {isRunning && syncState.vectorizeOn === "browser" && (
          <p className="text-sm text-foreground/70" role="status">
            {t(syncState.printingMarksTotal ? "cardImageVectors.browserReadingPrintingMarks" : "cardImageVectors.browserWorking", {
              count: browserSyncParallel(syncState.concurrency),
            })}
          </p>
        )}

        {showsSyncOptions && (
          <div className="flex flex-col gap-3 md:gap-2">
            <label className="flex items-center justify-between gap-3">
              <span className="text-sm">
                {t("cardImageVectors.forceResyncLabel")}
              </span>
              <Switch
                aria-label={t("cardImageVectors.forceResyncLabel")}
                checked={forceResync}
                onCheckedChange={setForceResync}
              />
            </label>
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <label htmlFor={concurrencySelectId} className="text-sm">
                  {t("cardImageVectors.concurrencyLabel")}
                </label>
                <Select
                  value={String(concurrency)}
                  onValueChange={(value) => {
                    const next = SYNC_VECTORIZE_CONCURRENCY_OPTIONS.find(
                      (option) => String(option) === value,
                    );
                    if (next !== undefined) setConcurrency(next);
                  }}
                >
                  <SelectTrigger id={concurrencySelectId} className="w-24">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SYNC_VECTORIZE_CONCURRENCY_OPTIONS.map((option) => (
                      <SelectItem key={option} value={String(option)}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <p className="text-xs text-foreground/70">
                {t("cardImageVectors.concurrencyDescription")}
              </p>
            </div>
          </div>
        )}

        {total > 0 && (
          <div className="flex flex-col gap-1.5">
            <Progress
              size="lg"
              aria-label={t("cardImageVectors.progressLabel")}
              value={done}
              max={total}
            />
            <div className="flex gap-4 text-xs text-foreground/70 tabular-nums">
              <span>
                {t("cardImageVectors.progressCount", { done, total })}
              </span>
              <span>
                {t(syncState.vectorizeOn === "browser" ? "cardImageVectors.savedCount" : "cardImageVectors.vectorizedCount", {
                  count:
                    syncState.vectorizeOn === "browser"
                      ? done - syncState.errors
                      : syncState.processed,
                })}
              </span>
              {embeddingCount > 0 && (
                <span>
                  {t("cardImageVectors.activeCount", {
                    count: embeddingCount,
                  })}
                </span>
              )}
              {cardsPerMinute !== null && !syncState.printingMarksTotal && (
                <span>
                  {t("cardImageVectors.ratePerMinute", {
                    count: cardsPerMinute,
                  })}
                </span>
              )}
              {syncState.queued > 0 && (
                <span>
                  {t("cardImageVectors.queuedCount", {
                    count: syncState.queued,
                  })}
                </span>
              )}
              <span>
                {t("cardImageVectors.skippedCount", {
                  count: syncState.skipped,
                })}
              </span>
              {isRunning && etaMs !== null && (
                <span>
                  {t("cardImageVectors.etaRemaining", {
                    duration: formatDuration(etaMs),
                  })}
                </span>
              )}
              {syncState.errors > 0 && (
                <span className="text-destructive">
                  {t("cardImageVectors.errorsCount", {
                    count: syncState.errors,
                  })}
                </span>
              )}
            </div>
            {isRunning && syncState.currentCard && (
              <p className="text-xs text-foreground/70 truncate">
                {syncState.currentCard}
              </p>
            )}
          </div>
        )}

        {!!syncState.printingMarksTotal && (
          <div className="flex flex-col gap-1.5">
            <Progress
              size="lg"
              aria-label={t("cardImageVectors.printingMarksLabel")}
              value={syncState.printingMarksDone ?? 0}
              max={syncState.printingMarksTotal}
            />
            <div className="flex gap-4 text-xs text-foreground/70 tabular-nums">
              <span>
                {t("cardImageVectors.printingMarksCount", {
                  done: syncState.printingMarksDone ?? 0,
                  total: syncState.printingMarksTotal,
                })}
              </span>
              {!!syncState.printingMarksFailed && (
                <span className="text-destructive">
                  {t("cardImageVectors.errorsCount", {
                    count: syncState.printingMarksFailed,
                  })}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-lg bg-foreground/6">
        <div className="border-b px-3 py-2">
          <p className="text-xs font-medium text-foreground/70">
            {t("log.heading")}
          </p>
        </div>
        <div
          ref={logRef}
          className="max-h-96 overflow-y-auto p-3 font-mono text-xs leading-relaxed space-y-0.5"
        >
          {syncState.logs.length > 0 ? (
            syncState.logs.map((line, i) => (
              <p
                key={i}
                className="text-foreground/70 whitespace-pre-wrap break-all"
              >
                {line}
              </p>
            ))
          ) : (
            <p className="text-foreground/70 whitespace-pre-wrap break-all">
              {t("log.empty")}
            </p>
          )}
        </div>
      </div>
    </SettingsSection>
  );
}
