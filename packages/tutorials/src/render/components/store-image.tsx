import { AbsoluteFill, Img, staticFile } from "remotion";
import {
  STORE_BROWSER_HEADLINE_AREA_SHARE,
  STORE_BROWSER_HEADLINE_FONT_SHARE,
  STORE_BROWSER_RADIUS_SHARE,
  STORE_BROWSER_WINDOW_WIDTH_SHARE,
  STORE_GRAPHIC_BRAND_FONT_SHARE,
  STORE_GRAPHIC_MARK_SHARE,
  STORE_GRAPHIC_TAGLINE_FONT_SHARE,
  STORE_PHONE_BEZEL_SHARE,
  STORE_PHONE_DEVICE_WIDTH_SHARE,
  STORE_PHONE_HEADLINE_AREA_WIDTH_SHARE,
  STORE_PHONE_HEADLINE_FONT_SHARE,
  STORE_PHONE_RADIUS_SHARE,
} from "../../lib/constants/store-images";
import { TUTORIAL_COLORS } from "../../lib/constants/tutorial-style";
import type { StoreImageProps } from "../../lib/interfaces/store-images";
import { tutorialFontFamily } from "../font";
import { BrandMark } from "./brand-mark";

const backdrop = `linear-gradient(160deg, ${TUTORIAL_COLORS.primarySoft} 0%, ${TUTORIAL_COLORS.canvas} 60%)`;

function Headline({ text, areaHeight, fontSize }: { text: string | null; areaHeight: number; fontSize: number }) {
  return (
    <div
      style={{
        height: areaHeight,
        flexShrink: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        padding: `0 ${fontSize}px`,
        fontSize,
        fontWeight: 700,
        lineHeight: 1.12,
      }}
    >
      {text}
    </div>
  );
}

function PhoneImage({ width, headline, screenPublicPath }: StoreImageProps) {
  const bezel = width * STORE_PHONE_BEZEL_SHARE;
  return (
    <AbsoluteFill style={{ alignItems: "center", overflow: "hidden" }}>
      <Headline
        text={headline}
        areaHeight={width * STORE_PHONE_HEADLINE_AREA_WIDTH_SHARE}
        fontSize={width * STORE_PHONE_HEADLINE_FONT_SHARE}
      />
      <div
        style={{
          width: width * STORE_PHONE_DEVICE_WIDTH_SHARE,
          padding: bezel,
          borderRadius: width * STORE_PHONE_RADIUS_SHARE,
          background: TUTORIAL_COLORS.deviceFrame,
          boxShadow: `0 ${bezel * 2}px ${bezel * 6}px rgba(17, 19, 23, 0.25)`,
        }}
      >
        {screenPublicPath ? (
          <Img
            src={staticFile(screenPublicPath)}
            style={{ width: "100%", display: "block", borderRadius: width * STORE_PHONE_RADIUS_SHARE - bezel }}
          />
        ) : null}
      </div>
    </AbsoluteFill>
  );
}

function BrowserImage({ width, height, headline, screenPublicPath }: StoreImageProps) {
  const radius = width * STORE_BROWSER_RADIUS_SHARE;
  return (
    <AbsoluteFill style={{ alignItems: "center", overflow: "hidden" }}>
      <Headline
        text={headline}
        areaHeight={height * STORE_BROWSER_HEADLINE_AREA_SHARE}
        fontSize={height * STORE_BROWSER_HEADLINE_FONT_SHARE}
      />
      <div
        style={{
          width: width * STORE_BROWSER_WINDOW_WIDTH_SHARE,
          borderRadius: radius,
          overflow: "hidden",
          border: `${Math.max(1, radius / 8)}px solid rgba(17, 19, 23, 0.12)`,
          boxShadow: `0 ${radius}px ${radius * 3}px rgba(17, 19, 23, 0.18)`,
          background: TUTORIAL_COLORS.canvas,
        }}
      >
        {screenPublicPath ? <Img src={staticFile(screenPublicPath)} style={{ width: "100%", display: "block" }} /> : null}
      </div>
    </AbsoluteFill>
  );
}

function GraphicImage({ width, height, headline, subhead }: StoreImageProps) {
  const base = Math.min(width, height);
  return (
    <AbsoluteFill
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: base * 0.08,
        padding: base * 0.1,
      }}
    >
      <BrandMark width={base * STORE_GRAPHIC_MARK_SHARE} />
      <div style={{ display: "flex", flexDirection: "column", gap: base * 0.03, minWidth: 0 }}>
        <div style={{ fontSize: base * STORE_GRAPHIC_BRAND_FONT_SHARE, fontWeight: 700, lineHeight: 1 }}>{headline}</div>
        <div
          style={{
            fontSize: base * STORE_GRAPHIC_TAGLINE_FONT_SHARE,
            fontWeight: 500,
            lineHeight: 1.25,
            color: TUTORIAL_COLORS.foregroundSecondary,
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
    <AbsoluteFill style={{ background: backdrop, fontFamily: tutorialFontFamily, color: TUTORIAL_COLORS.foreground }}>
      {props.layout === "phone" ? <PhoneImage {...props} /> : null}
      {props.layout === "browser" ? <BrowserImage {...props} /> : null}
      {props.layout === "graphic" ? <GraphicImage {...props} /> : null}
    </AbsoluteFill>
  );
}
