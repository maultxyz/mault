import type { ReactNode } from "react";
import { AbsoluteFill } from "remotion";
import {
  STORE_PROMO_BINS,
  STORE_PROMO_BINS_PANEL_WIDTH_UNITS,
  STORE_PROMO_CAMERA_PANEL_WIDTH_UNITS,
  STORE_PROMO_HEADLINE_HALF_WIDTH_EMS,
  STORE_PROMO_BORDER,
  STORE_PROMO_CANVAS,
  STORE_PROMO_CARD_GRADIENT,
  STORE_PROMO_FILL_BAR,
  STORE_PROMO_FOREGROUND,
  STORE_PROMO_GLOW,
  STORE_PROMO_HEADLINE_FIRST_LINE,
  STORE_PROMO_HEADLINE_HEIGHT_SHARE,
  STORE_PROMO_HEADLINE_HIGHLIGHTED_LINE,
  STORE_PROMO_HEADLINE_WIDTH_SHARE,
  STORE_PROMO_PRIMARY,
  STORE_PROMO_RING_COLOR,
  STORE_PROMO_RING_SCALES,
  STORE_PROMO_SCAN_GLOW,
  STORE_PROMO_SECONDARY_TEXT,
  STORE_PROMO_SHADOW_COLOR,
  STORE_PROMO_SIDE_GAP_SHARE,
  STORE_PROMO_SURFACE,
  STORE_PROMO_TARGET_FILL,
} from "../../lib/constants/store-images";
import type { StoreImageProps, StorePromoBin } from "../../lib/interfaces/store-images";
import { BrandMark } from "./brand-mark";

function Panel({ unit, width, children }: { unit: number; width: number; children: ReactNode }) {
  return (
    <div
      style={{
        width,
        padding: unit * 0.3,
        borderRadius: unit * 0.32,
        background: STORE_PROMO_SURFACE,
        boxShadow: `0 0 0 ${unit * 0.02}px ${STORE_PROMO_BORDER}, 0 ${unit * 0.45}px ${unit * 0.9}px -${unit * 0.45}px ${STORE_PROMO_SHADOW_COLOR}`,
        display: "flex",
        flexDirection: "column",
        gap: unit * 0.24,
      }}
    >
      {children}
    </div>
  );
}

function StationLabel({ unit, step, label }: { unit: number; step: number; label: string }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: unit * 0.14,
        fontSize: unit * 0.17,
        fontWeight: 500,
        letterSpacing: "0.1em",
        textTransform: "uppercase",
        color: STORE_PROMO_FOREGROUND,
      }}
    >
      <span
        style={{
          width: unit * 0.3,
          height: unit * 0.3,
          borderRadius: "50%",
          background: STORE_PROMO_PRIMARY,
          color: STORE_PROMO_SURFACE,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          letterSpacing: 0,
        }}
      >
        {step}
      </span>
      {label}
    </div>
  );
}

function BinTile({ unit, bin }: { unit: number; bin: StorePromoBin }) {
  return (
    <div
      style={{
        position: "relative",
        overflow: "hidden",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: unit * 0.1,
        padding: `${unit * 0.16}px ${unit * 0.2}px`,
        borderRadius: unit * 0.12,
        border: `${unit * 0.02}px solid ${bin.isTarget ? STORE_PROMO_PRIMARY : STORE_PROMO_BORDER}`,
        background: bin.isTarget ? STORE_PROMO_TARGET_FILL : STORE_PROMO_CANVAS,
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: unit * 0.24, fontWeight: 600, color: bin.isTarget ? STORE_PROMO_PRIMARY : STORE_PROMO_FOREGROUND }}>
          {bin.label}
        </div>
        <div style={{ fontSize: unit * 0.19, color: STORE_PROMO_SECONDARY_TEXT, whiteSpace: "nowrap" }}>{bin.rule}</div>
      </div>
      <div
        style={{
          fontSize: unit * 0.28,
          fontWeight: 600,
          fontVariantNumeric: "tabular-nums",
          color: bin.isTarget ? STORE_PROMO_PRIMARY : STORE_PROMO_SECONDARY_TEXT,
        }}
      >
        {bin.count}
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          bottom: 0,
          height: unit * 0.035,
          width: `${bin.fillShare * 100}%`,
          background: STORE_PROMO_FILL_BAR,
        }}
      />
    </div>
  );
}

function ScannedCard({ unit }: { unit: number }) {
  const cardWidth = unit * 2.2;
  const cornerSize = unit * 0.3;
  const cornerThickness = unit * 0.035;
  const cornerOffset = -unit * 0.14;
  const corner = (vertical: "top" | "bottom", horizontal: "left" | "right") => (
    <span
      style={{
        position: "absolute",
        [vertical]: cornerOffset,
        [horizontal]: cornerOffset,
        width: cornerSize,
        height: cornerSize,
        borderStyle: "solid",
        borderColor: STORE_PROMO_PRIMARY,
        borderWidth: 0,
        [`border${vertical === "top" ? "Top" : "Bottom"}Width`]: cornerThickness,
        [`border${horizontal === "left" ? "Left" : "Right"}Width`]: cornerThickness,
        [`border${vertical === "top" ? "Top" : "Bottom"}${horizontal === "left" ? "Left" : "Right"}Radius`]: unit * 0.1,
      }}
    />
  );
  return (
    <div style={{ position: "relative", width: cardWidth, margin: `${unit * 0.14}px auto` }}>
      <div
        style={{
          position: "relative",
          aspectRatio: "5 / 7",
          borderRadius: unit * 0.12,
          overflow: "hidden",
          background: STORE_PROMO_CARD_GRADIENT,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <BrandMark width={cardWidth * 0.46} color={STORE_PROMO_SURFACE} />
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: "38%",
            height: unit * 0.035,
            background: STORE_PROMO_SURFACE,
            boxShadow: `0 0 ${unit * 0.2}px ${unit * 0.05}px ${STORE_PROMO_SCAN_GLOW}`,
          }}
        />
      </div>
      {corner("top", "left")}
      {corner("top", "right")}
      {corner("bottom", "left")}
      {corner("bottom", "right")}
    </div>
  );
}

export function PromoArtwork({ width, artSafeArea }: StoreImageProps) {
  if (!artSafeArea) throw new Error("Promo artwork needs an art safe area.");
  const centerX = artSafeArea.x + artSafeArea.width / 2;
  const centerY = artSafeArea.y + artSafeArea.height / 2;
  const fontSize = Math.min(
    artSafeArea.width * STORE_PROMO_HEADLINE_WIDTH_SHARE,
    artSafeArea.height * STORE_PROMO_HEADLINE_HEIGHT_SHARE,
  );
  const headlineHalfWidth = fontSize * STORE_PROMO_HEADLINE_HALF_WIDTH_EMS;
  const unit = Math.min(
    fontSize,
    (width / 2 - width * 0.03 - headlineHalfWidth) / (STORE_PROMO_SIDE_GAP_SHARE + STORE_PROMO_BINS_PANEL_WIDTH_UNITS),
  );
  const sideGap = unit * STORE_PROMO_SIDE_GAP_SHARE;
  return (
    <AbsoluteFill style={{ background: STORE_PROMO_CANVAS, overflow: "hidden", fontFamily: "inherit" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse ${artSafeArea.width * 0.9}px ${artSafeArea.height * 1.1}px at ${centerX}px ${centerY}px, ${STORE_PROMO_GLOW}, transparent 70%)`,
        }}
      />
      {STORE_PROMO_RING_SCALES.map((scale) => (
        <div
          key={scale}
          style={{
            position: "absolute",
            left: centerX - (artSafeArea.width * scale) / 2,
            top: centerY - (artSafeArea.height * scale) / 2,
            width: artSafeArea.width * scale,
            height: artSafeArea.height * scale,
            borderRadius: "50%",
            border: `${Math.max(2, fontSize * 0.012)}px solid ${STORE_PROMO_RING_COLOR}`,
          }}
        />
      ))}
      <div
        style={{
          position: "absolute",
          right: width - (centerX - headlineHalfWidth - sideGap),
          top: centerY + unit * 0.3,
          transform: "translateY(-50%)",
        }}
      >
        <Panel unit={unit} width={unit * STORE_PROMO_CAMERA_PANEL_WIDTH_UNITS}>
          <StationLabel unit={unit} step={2} label="Camera" />
          <ScannedCard unit={unit} />
        </Panel>
      </div>
      <div
        style={{
          position: "absolute",
          left: centerX + headlineHalfWidth + sideGap,
          top: centerY - unit * 0.4,
          transform: "translateY(-50%)",
        }}
      >
        <Panel unit={unit} width={unit * STORE_PROMO_BINS_PANEL_WIDTH_UNITS}>
          <StationLabel unit={unit} step={3} label="Bins" />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: unit * 0.16 }}>
            {STORE_PROMO_BINS.map((bin) => (
              <BinTile key={bin.label} unit={unit} bin={bin} />
            ))}
          </div>
        </Panel>
      </div>
      <div
        style={{
          position: "absolute",
          left: artSafeArea.x,
          top: artSafeArea.y,
          width: artSafeArea.width,
          height: artSafeArea.height,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          fontSize,
          fontWeight: 600,
          lineHeight: 1.02,
          letterSpacing: "-0.025em",
          color: STORE_PROMO_FOREGROUND,
        }}
      >
        <span>{STORE_PROMO_HEADLINE_FIRST_LINE}</span>
        <span style={{ color: STORE_PROMO_PRIMARY }}>{STORE_PROMO_HEADLINE_HIGHLIGHTED_LINE}</span>
      </div>
    </AbsoluteFill>
  );
}
