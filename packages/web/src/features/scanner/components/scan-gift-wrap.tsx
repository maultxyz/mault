import { PixelSpriteImage } from "@/components/seasonal-decor";
import { markScanGiftUnwrapped } from "@/features/scanner/lib/scan-gift-reveal-store";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { useSeasonalTheme } from "@/hooks/use-seasonal-decor";
import {
  SCAN_GIFT_REVEAL_SPARKLES,
  SCAN_GIFT_WRAP_ANIMATIONS,
  SCAN_GIFT_WRAP_TOPPER_PLACEMENT_CLASSES,
  SCAN_GIFT_WRAP_VARIANT_SIZES,
} from "@/lib/constants/scan-gift-reveal";
import type {
  ScanGiftSparkleBurstProps,
  ScanGiftWrapHalfProps,
  ScanGiftWrapPaperProps,
  ScanGiftWrapPhase,
  ScanGiftWrapProps,
  ThemedScanGiftWrapProps,
} from "@/lib/interfaces/scanner";
import { pixelSpriteDataUrl } from "@/lib/seasonal";
import { cn } from "@/lib/utils";
import {
  formatPriceInCurrency,
  SCAN_GIFT_REVEAL_HIGHLIGHT_MS,
  SCAN_GIFT_REVEAL_THEMES,
  SCAN_GIFT_REVEAL_UNWRAP_MS,
  SCAN_GIFT_REVEAL_WIGGLE_MS,
  scanGiftRevealHalfOutline,
} from "@magic-vault/shared";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";

function GiftWrapHalf({ revealTheme, variant, phase, side }: ScanGiftWrapHalfProps) {
  const sizes = SCAN_GIFT_WRAP_VARIANT_SIZES[variant];
  const { paper, ribbon, seam } = revealTheme;
  const paperImage = useMemo(() => pixelSpriteDataUrl(paper), [paper]);
  const outline = scanGiftRevealHalfOutline(seam, side)
    .map(([x, y]) => `${x * 100}% ${y * 100}%`)
    .join(", ");
  const unwrapAnimation =
    side === "left" ? SCAN_GIFT_WRAP_ANIMATIONS.paperLeft : SCAN_GIFT_WRAP_ANIMATIONS.paperRight;
  return (
    <div
      className={cn(
        "absolute inset-0 [image-rendering:pixelated]",
        side === "left" ? "origin-bottom-left" : "origin-bottom-right",
      )}
      style={{
        clipPath: `polygon(${outline})`,
        backgroundImage: paperImage,
        backgroundSize: `${paper.rows[0].length * sizes.paperPixelSize}px ${paper.rows.length * sizes.paperPixelSize}px`,
        animation: phase === "unwrapping" ? unwrapAnimation : undefined,
      }}
    >
      {ribbon && (
        <>
          <div
            className="absolute inset-x-0 top-1/2 -translate-y-1/2"
            style={{
              height: sizes.ribbonPx,
              backgroundColor: ribbon.color,
              boxShadow: `inset 0 -${sizes.ribbonShadePx}px 0 ${ribbon.shade}`,
            }}
          />
          <div
            className="absolute inset-y-0 left-1/2 -translate-x-1/2"
            style={{
              width: sizes.ribbonPx,
              backgroundColor: ribbon.color,
              boxShadow: `inset -${sizes.ribbonShadePx}px 0 0 ${ribbon.shade}`,
            }}
          />
        </>
      )}
    </div>
  );
}

function GiftWrapPaper({ revealTheme, variant, phase }: ScanGiftWrapPaperProps) {
  const sizes = SCAN_GIFT_WRAP_VARIANT_SIZES[variant];
  return (
    <div
      className="absolute inset-0"
      style={{ animation: phase === "unwrapping" ? undefined : SCAN_GIFT_WRAP_ANIMATIONS.wiggle }}
    >
      <GiftWrapHalf revealTheme={revealTheme} variant={variant} phase={phase} side="left" />
      <GiftWrapHalf revealTheme={revealTheme} variant={variant} phase={phase} side="right" />
      <PixelSpriteImage
        sprite={revealTheme.topper}
        pixelSize={sizes.topperPixelSize}
        className={cn(
          "absolute left-1/2 -translate-x-1/2",
          SCAN_GIFT_WRAP_TOPPER_PLACEMENT_CLASSES[revealTheme.topperPlacement],
        )}
        style={{ animation: phase === "unwrapping" ? SCAN_GIFT_WRAP_ANIMATIONS.bowPop : undefined }}
      />
    </div>
  );
}

function GiftSparkleBurst({ sparkle, variant }: ScanGiftSparkleBurstProps) {
  const { sparklePixelSize } = SCAN_GIFT_WRAP_VARIANT_SIZES[variant];
  return (
    <div className="absolute inset-0">
      {SCAN_GIFT_REVEAL_SPARKLES.map((sparkleOffset) => (
        <PixelSpriteImage
          key={`${sparkleOffset.x}-${sparkleOffset.y}`}
          sprite={sparkle}
          pixelSize={sparklePixelSize}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          style={
            {
              "--sparkle-x": `${sparkleOffset.x}px`,
              "--sparkle-y": `${sparkleOffset.y}px`,
              animation: `gift-sparkle 900ms ease-out ${sparkleOffset.delayMs}ms both`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

function ThemedScanGiftWrap({ reveal, variant, revealTheme }: ThemedScanGiftWrapProps) {
  const { t } = useTranslation("scanner");
  const prefersReducedMotion = usePrefersReducedMotion();
  const [phase, setPhase] = useState<ScanGiftWrapPhase>(
    prefersReducedMotion ? "highlight" : "wrapped",
  );
  const sizes = SCAN_GIFT_WRAP_VARIANT_SIZES[variant];

  useEffect(() => {
    const phaseDurationMs =
      phase === "wrapped"
        ? SCAN_GIFT_REVEAL_WIGGLE_MS
        : phase === "unwrapping"
          ? SCAN_GIFT_REVEAL_UNWRAP_MS
          : SCAN_GIFT_REVEAL_HIGHLIGHT_MS;
    const timer = setTimeout(() => {
      if (phase === "wrapped") setPhase("unwrapping");
      else if (phase === "unwrapping") setPhase("highlight");
      else markScanGiftUnwrapped(reveal.scanId);
    }, phaseDurationMs);
    return () => clearTimeout(timer);
  }, [phase, reveal.scanId]);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-[25]">
      {phase === "highlight" ? (
        <>
          <div
            className="absolute inset-0 rounded-[inherit]"
            style={{
              boxShadow: `inset 0 0 0 2px ${revealTheme.accent}, inset 0 0 ${sizes.glowInset} ${revealTheme.accent}`,
              animation: prefersReducedMotion ? undefined : SCAN_GIFT_WRAP_ANIMATIONS.glow,
            }}
          />
          {variant === "tile" && (
            <>
              {!prefersReducedMotion && (
                <GiftSparkleBurst sparkle={revealTheme.sparkle} variant={variant} />
              )}
              <div className="absolute inset-x-0 top-1/3 flex justify-center px-1">
                <div
                  className="flex flex-col items-center rounded-lg px-2.5 py-1 text-center text-black shadow-popover"
                  style={{
                    backgroundColor: revealTheme.accent,
                    animation: prefersReducedMotion ? undefined : SCAN_GIFT_WRAP_ANIMATIONS.tag,
                  }}
                >
                  <span className="text-2xs font-semibold uppercase">
                    {t("scanGiftReveal.heading")}
                  </span>
                  <span className="text-sm font-bold">
                    {formatPriceInCurrency(reveal.price, reveal.currency)}
                  </span>
                </div>
              </div>
            </>
          )}
        </>
      ) : (
        <GiftWrapPaper revealTheme={revealTheme} variant={variant} phase={phase} />
      )}
    </div>
  );
}

function SkippedScanGiftWrap({ reveal }: ScanGiftWrapProps) {
  useEffect(() => markScanGiftUnwrapped(reveal.scanId), [reveal.scanId]);
  return null;
}

export function ScanGiftWrap({ reveal, variant }: ScanGiftWrapProps) {
  const theme = useSeasonalTheme();
  if (!theme) return <SkippedScanGiftWrap reveal={reveal} variant={variant} />;
  return (
    <ThemedScanGiftWrap
      reveal={reveal}
      variant={variant}
      revealTheme={SCAN_GIFT_REVEAL_THEMES[theme]}
    />
  );
}
