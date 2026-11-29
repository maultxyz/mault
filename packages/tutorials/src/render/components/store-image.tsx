import { AbsoluteFill, Img, staticFile } from "remotion";
import {
  STORE_BRAND_NAME,
  STORE_BROWSER_EYEBROW_FONT_SHARE,
  STORE_BROWSER_HEADLINE_FONT_SHARE,
  STORE_BROWSER_RADIUS_SHARE,
  STORE_BROWSER_SIDE_PADDING_SHARE,
  STORE_BROWSER_TEXT_WIDTH_SHARE,
  STORE_BROWSER_WINDOW_LEFT_SHARE,
  STORE_BROWSER_WINDOW_TOP_SHARE,
  STORE_BROWSER_WINDOW_WIDTH_SHARE,
  STORE_DEVICE_COLOR,
  STORE_DEVICE_SHADOW_COLOR,
  STORE_GRAPHIC_BRAND_FONT_SHARE,
  STORE_GRAPHIC_CIRCLE_SHARE,
  STORE_GRAPHIC_MARK_SHARE,
  STORE_GRAPHIC_TAGLINE_FONT_SHARE,
  STORE_PHONE_BEZEL_SHARE,
  STORE_PHONE_DEVICE_TOP_SHARE,
  STORE_PHONE_DEVICE_WIDTH_SHARE,
  STORE_PHONE_EYEBROW_FONT_SHARE,
  STORE_PHONE_EYEBROW_TOP_SHARE,
  STORE_PHONE_HEADLINE_FONT_SHARE,
  STORE_PHONE_RADIUS_SHARE,
  STORE_PHONE_SIDE_PADDING_SHARE,
  STORE_GRAPHIC_CIRCLE_COLOR,
  STORE_SLIDE_THEMES,
} from "../../lib/constants/store-images";
import type { StoreImageProps, StoreTheme } from "../../lib/interfaces/store-images";
import { tutorialFontFamily } from "../font";
import { BrandMark } from "./brand-mark";

function splitHeadline(headline: string, highlightedWords: string | null): [string, string, string] {
  if (!highlightedWords) return [headline, "", ""];
  const start = headline.indexOf(highlightedWords);
  if (start === -1) throw new Error(`"${highlightedWords}" is not part of the headline "${headline}".`);
  return [headline.slice(0, start), highlightedWords, headline.slice(start + highlightedWords.length)];
}

function themeForSlide(slideIndex: number): StoreTheme {
  const theme = STORE_SLIDE_THEMES[slideIndex % STORE_SLIDE_THEMES.length];
  if (!theme) throw new Error("STORE_SLIDE_THEMES is empty.");
  return theme;
}

function HeadlineBlock({
  eyebrow,
  headline,
  highlightedWords,
  fontSize,
  eyebrowFontSize,
  theme,
}: {
  eyebrow: string | null;
  headline: string | null;
  highlightedWords: string | null;
  fontSize: number;
  eyebrowFontSize: number;
  theme: StoreTheme;
}) {
  const [before, highlighted, after] = splitHeadline(headline ?? "", highlightedWords);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: eyebrowFontSize * 0.9 }}>
      {eyebrow ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: eyebrowFontSize * 0.6,
            fontSize: eyebrowFontSize,
            fontWeight: 700,
            letterSpacing: eyebrowFontSize * 0.14,
            textTransform: "uppercase",
            color: theme.accent,
          }}
        >
          <div style={{ width: eyebrowFontSize * 1.6, height: eyebrowFontSize * 0.16, background: theme.accent }} />
          {eyebrow}
        </div>
      ) : null}
      <div
        style={{
          fontSize,
          fontWeight: 800,
          lineHeight: 1.02,
          letterSpacing: -fontSize * 0.035,
          textWrap: "balance",
          color: theme.text,
        }}
      >
        {before}
        <span style={{ color: theme.accent }}>{highlighted}</span>
        {after}
      </div>
    </div>
  );
}

function Glow({ x, y, radius, color }: { x: number; y: number; radius: number; color: string }) {
  return (
    <div
      style={{
        position: "absolute",
        left: x - radius,
        top: y - radius,
        width: radius * 2,
        height: radius * 2,
        borderRadius: radius,
        background: `radial-gradient(circle, ${color} 0%, transparent 70%)`,
      }}
    />
  );
}

function PhoneImage({ width, eyebrow, headline, highlightedWords, screenPublicPath, slideIndex }: StoreImageProps) {
  const theme = themeForSlide(slideIndex);
  const bezel = width * STORE_PHONE_BEZEL_SHARE;
  const radius = width * STORE_PHONE_RADIUS_SHARE;
  const deviceWidth = width * STORE_PHONE_DEVICE_WIDTH_SHARE;
  const deviceTop = width * STORE_PHONE_DEVICE_TOP_SHARE;
  const sidePadding = width * STORE_PHONE_SIDE_PADDING_SHARE;
  return (
    <AbsoluteFill style={{ background: theme.background, overflow: "hidden" }}>
      <Glow x={width / 2} y={deviceTop + width * 0.35} radius={width * 0.75} color={theme.glow} />
      <div style={{ position: "absolute", top: width * STORE_PHONE_EYEBROW_TOP_SHARE, left: sidePadding, right: sidePadding }}>
        <HeadlineBlock
          eyebrow={eyebrow}
          headline={headline}
          highlightedWords={highlightedWords}
          fontSize={width * STORE_PHONE_HEADLINE_FONT_SHARE}
          eyebrowFontSize={width * STORE_PHONE_EYEBROW_FONT_SHARE}
          theme={theme}
        />
      </div>
      <div
        style={{
          position: "absolute",
          top: deviceTop,
          left: (width - deviceWidth) / 2,
          width: deviceWidth,
          padding: bezel,
          borderRadius: radius,
          background: STORE_DEVICE_COLOR,
          boxShadow: `0 0 0 ${bezel * 0.25}px ${theme.deviceRing}, 0 ${width * 0.05}px ${width * 0.12}px ${STORE_DEVICE_SHADOW_COLOR}`,
        }}
      >
        {screenPublicPath ? (
          <Img
            src={staticFile(screenPublicPath)}
            style={{ width: "100%", display: "block", borderRadius: radius - bezel }}
          />
        ) : null}
      </div>
    </AbsoluteFill>
  );
}

function BrowserImage({ width, height, eyebrow, headline, highlightedWords, screenPublicPath, slideIndex }: StoreImageProps) {
  const theme = themeForSlide(slideIndex);
  const radius = width * STORE_BROWSER_RADIUS_SHARE;
  const barHeight = height * 0.04;
  const dot = barHeight * 0.32;
  const windowLeft = width * STORE_BROWSER_WINDOW_LEFT_SHARE;
  const windowTop = height * STORE_BROWSER_WINDOW_TOP_SHARE;
  return (
    <AbsoluteFill style={{ background: theme.background, overflow: "hidden" }}>
      <Glow x={windowLeft + width * 0.3} y={height * 0.55} radius={width * 0.5} color={theme.glow} />
      <div
        style={{
          position: "absolute",
          left: width * STORE_BROWSER_SIDE_PADDING_SHARE,
          width: width * STORE_BROWSER_TEXT_WIDTH_SHARE,
          top: 0,
          bottom: 0,
          display: "flex",
          alignItems: "center",
        }}
      >
        <HeadlineBlock
          eyebrow={eyebrow}
          headline={headline}
          highlightedWords={highlightedWords}
          fontSize={height * STORE_BROWSER_HEADLINE_FONT_SHARE}
          eyebrowFontSize={height * STORE_BROWSER_EYEBROW_FONT_SHARE}
          theme={theme}
        />
      </div>
      <div
        style={{
          position: "absolute",
          left: windowLeft,
          top: windowTop,
          width: width * STORE_BROWSER_WINDOW_WIDTH_SHARE,
          borderRadius: radius,
          overflow: "hidden",
          background: STORE_DEVICE_COLOR,
          boxShadow: `0 0 0 ${Math.max(1, radius * 0.15)}px ${theme.deviceRing}, 0 ${height * 0.04}px ${height * 0.1}px ${STORE_DEVICE_SHADOW_COLOR}`,
        }}
      >
        <div style={{ height: barHeight, display: "flex", alignItems: "center", gap: dot * 0.8, padding: `0 ${dot * 1.6}px` }}>
          {[0, 1, 2].map((dotIndex) => (
            <div key={dotIndex} style={{ width: dot, height: dot, borderRadius: dot, background: "rgba(255, 255, 255, 0.22)" }} />
          ))}
        </div>
        {screenPublicPath ? <Img src={staticFile(screenPublicPath)} style={{ width: "100%", display: "block" }} /> : null}
      </div>
    </AbsoluteFill>
  );
}

function GraphicImage({ width, height, headline, subhead }: StoreImageProps) {
  const theme = themeForSlide(0);
  const base = Math.min(width, height);
  const circleSize = height * STORE_GRAPHIC_CIRCLE_SHARE;
  return (
    <AbsoluteFill style={{ background: theme.background, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          width: circleSize,
          height: circleSize,
          borderRadius: circleSize,
          right: -circleSize * 0.42,
          top: (height - circleSize) / 2,
          background: STORE_GRAPHIC_CIRCLE_COLOR,
          display: "flex",
          alignItems: "center",
          paddingLeft: circleSize * 0.1,
        }}
      >
        <BrandMark width={circleSize * 0.36} color={theme.text} />
      </div>
      <div
        style={{
          position: "absolute",
          left: base * 0.12,
          top: 0,
          bottom: 0,
          width: width - circleSize * 0.58 - base * 0.2,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: base * 0.06,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: base * 0.035,
            fontSize: base * STORE_GRAPHIC_BRAND_FONT_SHARE,
            fontWeight: 800,
            letterSpacing: -base * 0.003,
            color: theme.text,
          }}
        >
          <BrandMark width={base * STORE_GRAPHIC_MARK_SHARE} color={theme.accent} />
          {headline ?? STORE_BRAND_NAME}
        </div>
        <div
          style={{
            fontSize: base * STORE_GRAPHIC_TAGLINE_FONT_SHARE,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: -base * 0.003,
            textWrap: "balance",
            color: theme.text,
          }}
        >
          {subhead}
        </div>
      </div>
    </AbsoluteFill>
  );
}

export function StoreImage(props: StoreImageProps) {
  if (props.layout === "icon") {
    return (
      <AbsoluteFill>
        {props.screenPublicPath ? (
          <Img src={staticFile(props.screenPublicPath)} style={{ width: "100%", height: "100%" }} />
        ) : null}
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ fontFamily: tutorialFontFamily }}>
      {props.layout === "phone" ? <PhoneImage {...props} /> : null}
      {props.layout === "browser" ? <BrowserImage {...props} /> : null}
      {props.layout === "graphic" ? <GraphicImage {...props} /> : null}
    </AbsoluteFill>
  );
}
