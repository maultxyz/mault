import { Button } from "@/components/ui/button";
import { ViewfinderCorners } from "@/features/landing/components/viewfinder-corners";
import { DEMO_SCANNED_CARDS } from "@/features/landing/lib/demo-cards";
import { HeroScanReadout } from "@/features/landing/components/hero-scan-readout";
import {
  DEMO_BIN_DIAGRAM_MODULES,
  HERO_BIN_BASE_COUNTS,
  HERO_BIN_CAPACITY,
  HERO_QUEUE_PREVIEW,
  HERO_REDUCED_MOTION_PHASE,
  HERO_SORT_INTERVAL_MS,
  HERO_SORT_PHASE_START_MS,
  HERO_SORT_PHASE_STEP,
  HERO_SORT_STEP_COUNT,
} from "@/lib/constants/landing";
import { CATCH_ALL_BIN } from "@/lib/constants/scanner";
import { prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";
import {
  IconChevronRight,
  IconPlayerPause,
  IconPlayerPlay,
} from "@tabler/icons-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { HeroSortPhase, HeroStationLabelProps } from "@/lib/interfaces/landing";

function StationLabel({ step, label, hint, isActive }: HeroStationLabelProps) {
  return (
    <div className="flex flex-col gap-1">
      <p className="flex items-center gap-2 font-heading text-2xs font-medium tracking-widest text-foreground/70 uppercase">
        <span
          className={cn(
            "flex size-5 items-center justify-center rounded-full text-2xs tracking-normal transition-colors duration-300",
            isActive ? "bg-primary text-primary-foreground" : "bg-foreground/6 text-foreground/70",
          )}
        >
          {step}
        </span>
        <span className={cn("transition-colors duration-300", isActive && "text-foreground")}>{label}</span>
      </p>
      <p className="text-sm text-foreground/70">{hint}</p>
    </div>
  );
}

function StationArrow() {
  return (
    <div className="absolute top-1/2 -left-6 z-10 hidden size-6 -translate-y-1/2 items-center justify-center rounded-full border bg-background md:flex">
      <IconChevronRight className="size-3.5 text-foreground/70" />
    </div>
  );
}

function stationClassName(isActive: boolean) {
  return cn(
    "relative flex flex-col gap-4 rounded-card p-4 transition-colors duration-500 md:p-5",
    isActive && "bg-primary/6",
  );
}

export function HeroSortingLine() {
  const { t } = useTranslation("landing");
  const { t: tBins } = useTranslation("bins");
  const [tick, setTick] = useState(0);
  const [phase, setPhase] = useState<HeroSortPhase>("feeding");
  const [isPaused, setIsPaused] = useState(false);

  const hasCheckedReducedMotionRef = useRef(false);

  useEffect(() => {
    if (!hasCheckedReducedMotionRef.current) {
      hasCheckedReducedMotionRef.current = true;
      if (prefersReducedMotion()) {
        setIsPaused(true);
        setPhase(HERO_REDUCED_MOTION_PHASE);
        return;
      }
    }
    if (isPaused) return;
    const timeoutIds = (["identifying", "routing", "sorted"] as const).map((nextPhase) =>
      window.setTimeout(() => setPhase(nextPhase), HERO_SORT_PHASE_START_MS[nextPhase]),
    );
    timeoutIds.push(
      window.setTimeout(() => {
        setPhase("feeding");
        setTick((n) => n + 1);
      }, HERO_SORT_INTERVAL_MS),
    );
    return () => timeoutIds.forEach((timeoutId) => window.clearTimeout(timeoutId));
  }, [tick, isPaused]);

  const total = DEMO_SCANNED_CARDS.length;
  const current = DEMO_SCANNED_CARDS[tick % total];
  const hasCurrentCardArrived = phase === "sorted";
  const isRouting = phase === "routing" || phase === "sorted";
  const completedTick = hasCurrentCardArrived ? tick : tick - 1;
  const queue = Array.from(
    { length: HERO_QUEUE_PREVIEW },
    (_, i) => DEMO_SCANNED_CARDS[(tick + 1 + i) % total],
  );
  const binCounts = useMemo(() => {
    const counts: Record<number, number> = { ...HERO_BIN_BASE_COUNTS };
    DEMO_SCANNED_CARDS.forEach((d, position) => {
      if (completedTick >= position) {
        counts[d.binNumber] += Math.floor((completedTick - position) / total) + 1;
      }
    });
    return counts;
  }, [completedTick, total]);

  const binLabel = tBins("binLabel", { number: current.binNumber });
  const ruleLabel =
    current.binNumber === CATCH_ALL_BIN
      ? tBins("catchAll")
      : t(`hero.binRules.${current.binNumber}`);
  const narration = t(`hero.narration.${phase}`, {
    name: current.card.name,
    rule: ruleLabel,
    bin: binLabel,
  });

  const renderBin = (binNumber: number) => {
    const isTarget = isRouting && binNumber === current.binNumber;
    const isCatchAll = binNumber === CATCH_ALL_BIN;
    const fillRatio = Math.min(1, binCounts[binNumber] / HERO_BIN_CAPACITY);
    return (
      <div
        key={binNumber}
        className={cn(
          "relative flex items-center justify-between gap-2 overflow-hidden rounded-md border px-2.5 py-2 transition-colors duration-300",
          isTarget ? "border-primary bg-primary/10" : "bg-background",
          isCatchAll && "col-span-2",
        )}
      >
        <div className="min-w-0">
          <p className={cn("font-heading text-xs font-semibold", isTarget && "text-primary")}>
            {tBins("binLabel", { number: binNumber })}
          </p>
          <p className="truncate text-2xs text-foreground/70">
            {isCatchAll ? tBins("catchAll") : t(`hero.binRules.${binNumber}`)}
          </p>
        </div>
        {isTarget && hasCurrentCardArrived && (
          <img
            key={tick}
            src={current.card.image?.small || ""}
            alt=""
            className="pointer-events-none absolute top-1 right-10 aspect-5/7 w-5 rounded-sm object-cover opacity-0 ring-1 ring-primary animate-[hero-card-drop_700ms_ease-in_both] motion-reduce:hidden"
          />
        )}
        <span
          key={isTarget && hasCurrentCardArrived ? tick : undefined}
          className={cn(
            "font-heading text-sm font-semibold tabular-nums",
            isTarget
              ? "text-primary"
              : "text-foreground/70",
            isTarget && hasCurrentCardArrived && "animate-in fade-in zoom-in-75 duration-300 [animation-delay:500ms] [animation-fill-mode:both] motion-reduce:animate-none",
          )}
        >
          {binCounts[binNumber]}
        </span>
        <span
          className="absolute bottom-0 left-0 h-0.5 bg-primary/50 transition-[width] duration-700"
          style={{ width: `${fillRatio * 100}%` }}
        />
      </div>
    );
  };

  return (
    <div>
      <div className="relative flex items-center justify-between gap-3 px-4 pb-3 md:px-5">
        <p className="flex items-baseline gap-2 font-heading">
          <span className="text-sm font-semibold">{t("hero.demoTitle")}</span>
          <span className="text-sm text-foreground/70">{t("hero.demoNote")}</span>
        </p>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="-my-1.5"
          aria-label={isPaused ? t("hero.playDemo") : t("hero.pauseDemo")}
          onClick={() => {
            if (isPaused) setPhase("feeding");
            setIsPaused(!isPaused);
          }}
        >
          {isPaused ? <IconPlayerPlay /> : <IconPlayerPause />}
        </Button>
        <span aria-hidden className="absolute bottom-0 left-0 h-0.5 w-full rounded-full bg-border" />
        <span
          aria-hidden
          key={tick}
          style={{ animationDuration: `${HERO_SORT_INTERVAL_MS}ms` }}
          className={cn(
            "absolute bottom-0 left-0 h-0.5 w-full origin-left rounded-full bg-primary animate-[wrapped-progress_linear_both] motion-reduce:hidden",
            isPaused && "hidden",
          )}
        />
      </div>

      <p className="flex items-start gap-2 px-4 pt-3 pb-4 text-sm max-md:min-h-16 md:items-center md:px-5">
        <span className="shrink-0 font-medium text-primary tabular-nums">
          {t("hero.stepOfTotal", { step: HERO_SORT_PHASE_STEP[phase], total: HERO_SORT_STEP_COUNT })}
        </span>
        <span aria-hidden className="text-foreground/30">·</span>
        <span
          key={`${tick}-${phase}`}
          className="min-w-0 animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none md:truncate"
        >
          {narration}
        </span>
      </p>

      <div className="grid gap-3 md:grid-cols-[minmax(0,0.75fr)_minmax(0,1.15fr)_minmax(0,1.1fr)] md:gap-6">
        <div className={cn(stationClassName(phase === "feeding"), "hidden md:flex")}>
          <StationLabel step="1" label={t("hero.stations.hopper")} hint={t("hero.stationHints.hopper")} isActive={phase === "feeding"} />
          <div className="relative mx-auto mt-2 h-48 w-28">
            {queue
              .map((d, i) => (
                <img
                  key={`${tick}-${i}`}
                  src={d.card.image?.small || ""}
                  alt=""
                  className={cn(
                    "absolute inset-x-0 top-0 aspect-5/7 w-full rounded-md object-cover shadow-sm ring-1 ring-border",
                    i === 0 &&
                      "animate-in fade-in slide-in-from-bottom-3 duration-500 motion-reduce:animate-none",
                  )}
                  style={{
                    transform: `translateY(${i * 14}px) scale(${1 - i * 0.06})`,
                    opacity: 1 - i * 0.25,
                    zIndex: HERO_QUEUE_PREVIEW - i,
                  }}
                />
              ))
              .reverse()}
          </div>
          <div className="mt-auto">
            <p className="text-sm text-foreground/70">{t("hero.nextUp")}</p>
            <p className="truncate text-sm font-medium">{queue[0].card.name}</p>
          </div>
        </div>

        <div className={stationClassName(phase === "identifying")}>
          <StationArrow />
          <StationLabel step="2" label={t("hero.stations.camera")} hint={t("hero.stationHints.camera")} isActive={phase === "identifying"} />
          <div className="flex items-start gap-5">
            <div className="relative w-32 shrink-0 p-2 sm:w-36">
              <ViewfinderCorners
                key={`corners-${tick}`}
                className={cn(
                  phase === "feeding"
                    ? "opacity-0"
                    : "animate-in zoom-in-110 fade-in duration-500 [animation-fill-mode:both] motion-reduce:animate-none",
                )}
              />
              <div
                key={tick}
                className="relative aspect-5/7 overflow-hidden rounded-md animate-in fade-in slide-in-from-left-6 duration-700 motion-reduce:animate-none"
              >
                <img
                  src={current.card.image?.normal || ""}
                  alt={current.card.name}
                  className="size-full object-cover"
                />
                {phase === "identifying" && (
                  <div className="absolute inset-x-0 top-0 z-20 h-0.5 bg-primary shadow-[0_0_12px_2px] shadow-primary/70 animate-[hero-scan-sweep_1.6s_ease-in-out_both] motion-reduce:hidden" />
                )}
              </div>
            </div>
            <HeroScanReadout key={tick} scannedCard={current} phase={phase} ruleLabel={ruleLabel} />
          </div>
        </div>

        <div className={stationClassName(isRouting)}>
          <StationArrow />
          <StationLabel step="3" label={t("hero.stations.bins")} hint={t("hero.stationHints.bins")} isActive={isRouting} />
          <div className="grid grid-cols-2 gap-1.5">
            {DEMO_BIN_DIAGRAM_MODULES.flatMap((m) => [m.left, m.right]).map(
              renderBin,
            )}
            {renderBin(CATCH_ALL_BIN)}
          </div>
        </div>
      </div>

    </div>
  );
}
