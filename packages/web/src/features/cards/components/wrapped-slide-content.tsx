import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { usePriceSource } from "@/hooks/use-price-source";
import { WRAPPED_BLOB_POSITIONS } from "@/lib/constants/cards";
import { formatElapsed } from "@/lib/format";
import type { WrappedSlideContentProps } from "@/lib/interfaces/cards";
import { wrappedPace, type WrappedStorySlide } from "@magic-vault/shared";
import {
  IconClock,
  IconCoin,
  IconCrown,
  IconFlame,
  IconLayoutGrid,
  IconPalette,
  IconSparkles,
  IconStack2,
  IconStars,
  IconTrophy,
} from "@tabler/icons-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

function meshBackground(colors: string[]): string {
  return colors
    .map(
      (color, i) =>
        `radial-gradient(at ${WRAPPED_BLOB_POSITIONS[i % WRAPPED_BLOB_POSITIONS.length]}, ${color}, transparent 60%)`,
    )
    .join(", ");
}

export function WrappedMeshBackground({ base, colors }: { base: string; colors: string[] }) {
  const { durationS, direction } = useMemo(
    () => ({
      durationS: 16 + Math.random() * 18,
      direction: Math.random() < 0.5 ? "normal" : "reverse",
    }),
    [],
  );

  return (
    <div
      className="absolute -z-10 inset-0 overflow-hidden"
      style={{ backgroundColor: base }}
    >
      <div
        className="absolute -inset-1/2 animate-[wrapped-mesh-spin_1s_linear_infinite] motion-reduce:animate-none"
        style={{
          backgroundImage: meshBackground(colors),
          animationDuration: `${durationS}s`,
          animationDirection: direction,
        }}
      />
    </div>
  );
}

function useCountUp(target: number, active: boolean, durationMs = 1100) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active) {
      setValue(0);
      return;
    }
    if (prefersReducedMotion) {
      setValue(target);
      return;
    }
    let raf: number;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(target * eased);
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, target, durationMs, prefersReducedMotion]);
  return value;
}

function ProportionBar({
  pct,
  active,
  color,
}: {
  pct: number;
  active: boolean;
  color?: string;
}) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!active) {
      setWidth(0);
      return;
    }
    const id = requestAnimationFrame(() => setWidth(pct));
    return () => cancelAnimationFrame(id);
  }, [active, pct]);
  return (
    <div className="h-2 rounded-full bg-white/20 overflow-hidden">
      <div
        className="h-full rounded-full transition-[width] duration-700 ease-out"
        style={{ width: `${width}%`, backgroundColor: color ?? "white" }}
      />
    </div>
  );
}

function SlideIcon({ children }: { children: ReactNode }) {
  return (
    <div className="flex size-14 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
      {children}
    </div>
  );
}

function SlideBody({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 text-center animate-[wrapped-pop-in_0.5s_ease-out] motion-reduce:animate-none">
      {children}
    </div>
  );
}

function countUpTarget(slide: WrappedStorySlide): number {
  switch (slide.type) {
    case "total":
      return slide.count;
    case "unique":
      return slide.uniqueCount;
    case "value":
      return slide.totalValue;
    case "speed":
      return slide.cardsPerHour ?? 0;
    default:
      return 0;
  }
}

export function WrappedSlideContent({
  slide,
  active,
  collectionName,
}: WrappedSlideContentProps) {
  const { t } = useTranslation("cards");
  const { format } = usePriceSource();
  const iconClass = "size-7 text-white";
  const countUpValue = useCountUp(countUpTarget(slide), active);

  switch (slide.type) {
    case "intro":
      return (
        <SlideBody>
          <SlideIcon>
            <IconSparkles className={iconClass} />
          </SlideIcon>
          <p className="text-sm font-medium uppercase tracking-widest text-white/70">
            {t("sessionWrapped.intro.eyebrow")}
          </p>
          <h2 className="text-4xl font-heading font-bold text-balance">
            {t("sessionWrapped.intro.title", { collectionName })}
          </h2>
          <p className="text-white/70">{t("sessionWrapped.intro.subtitle")}</p>
        </SlideBody>
      );

    case "total": {
      const value = Math.round(countUpValue);
      return (
        <SlideBody>
          <SlideIcon>
            <IconStack2 className={iconClass} />
          </SlideIcon>
          <p className="text-7xl font-heading font-bold tabular-nums">
            {value}
          </p>
          <p className="text-lg font-medium">{t("sessionWrapped.total.title")}</p>
        </SlideBody>
      );
    }

    case "unique": {
      const value = Math.round(countUpValue);
      const percent =
        slide.totalCount > 0
          ? Math.round((slide.uniqueCount / slide.totalCount) * 100)
          : 0;
      return (
        <SlideBody>
          <SlideIcon>
            <IconLayoutGrid className={iconClass} />
          </SlideIcon>
          <p className="text-7xl font-heading font-bold tabular-nums">
            {value}
          </p>
          <p className="text-lg font-medium">
            {t("sessionWrapped.unique.title")}
          </p>
          <p className="text-white/70">
            {t("sessionWrapped.unique.subtitle", { percent })}
          </p>
        </SlideBody>
      );
    }

    case "set":
      return (
        <SlideBody>
          <SlideIcon>
            <IconTrophy className={iconClass} />
          </SlideIcon>
          <p className="text-sm font-medium uppercase tracking-widest text-white/70">
            {t("sessionWrapped.set.eyebrow")}
          </p>
          <h2 className="text-4xl font-heading font-bold text-balance">
            {slide.name}
          </h2>
          <p className="text-white/70">
            {t("sessionWrapped.set.subtitle", { count: slide.count })}
          </p>
        </SlideBody>
      );

    case "rarity":
      return (
        <SlideBody>
          <SlideIcon>
            <IconStars className={iconClass} />
          </SlideIcon>
          <p className="text-sm font-medium uppercase tracking-widest text-white/70">
            {t("sessionWrapped.rarity.eyebrow")}
          </p>
          <div className="flex w-full max-w-xs flex-col gap-2.5 pt-2">
            {slide.rarities.map((r) => (
              <div key={r.key} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{r.label}</span>
                  <span className="text-white/70 tabular-nums">{r.count}</span>
                </div>
                <ProportionBar
                  pct={slide.total > 0 ? (r.count / slide.total) * 100 : 0}
                  active={active}
                  color={r.bg}
                />
              </div>
            ))}
          </div>
        </SlideBody>
      );

    case "color":
      return (
        <SlideBody>
          <SlideIcon>
            <IconPalette className={iconClass} />
          </SlideIcon>
          <p className="text-sm font-medium uppercase tracking-widest text-white/70">
            {t("sessionWrapped.color.eyebrow")}
          </p>
          <div className="flex items-center gap-3">
            <div
              className="size-10 rounded-full border-2 border-white/40 shadow-lg"
              style={{ backgroundColor: slide.bg }}
            />
            <h2 className="text-4xl font-heading font-bold">{slide.label}</h2>
          </div>
          <p className="text-white/70">
            {t("sessionWrapped.color.subtitle", {
              count: slide.count,
              total: slide.total,
            })}
          </p>
        </SlideBody>
      );

    case "mvp":
      return (
        <SlideBody>
          <SlideIcon>
            <IconCrown className={iconClass} />
          </SlideIcon>
          <p className="text-sm font-medium uppercase tracking-widest text-white/70">
            {t("sessionWrapped.mvp.eyebrow")}
          </p>
          <h2 className="text-3xl font-heading font-bold text-balance px-4">
            {slide.name}
          </h2>
          <p className="text-2xl font-semibold tabular-nums">
            {format(slide.price)}
          </p>
        </SlideBody>
      );

    case "value": {
      const value = countUpValue;
      return (
        <SlideBody>
          <SlideIcon>
            <IconCoin className={iconClass} />
          </SlideIcon>
          <p className="text-sm font-medium uppercase tracking-widest text-white/70">
            {t("sessionWrapped.value.eyebrow")}
          </p>
          <p className="text-6xl font-heading font-bold tabular-nums">
            {format(value)}
          </p>
          <p className="text-white/70">
            {t("sessionWrapped.value.avgLabel")} {format(slide.avgValue)}
          </p>
        </SlideBody>
      );
    }

    case "speed": {
      const pace = slide.cardsPerHour == null ? null : wrappedPace(slide.cardsPerHour);
      return (
        <SlideBody>
          <SlideIcon>
            {pace === "fast" ? (
              <IconFlame className={iconClass} />
            ) : (
              <IconClock className={iconClass} />
            )}
          </SlideIcon>
          <p className="text-sm font-medium uppercase tracking-widest text-white/70">
            {t("sessionWrapped.speed.eyebrow")}
          </p>
          {slide.cardsPerHour != null && (
            <p className="text-6xl font-heading font-bold tabular-nums">
              {Math.round(countUpValue)}
            </p>
          )}
          {slide.cardsPerHour != null && (
            <p className="text-lg font-medium">
              {t("sessionWrapped.speed.unit")}
            </p>
          )}
          {pace && (
            <p className="text-white/70">
              {t(`sessionWrapped.speed.${pace}`)} ·{" "}
              {formatElapsed(slide.elapsedMs)}
            </p>
          )}
        </SlideBody>
      );
    }
  }
}
