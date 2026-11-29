import type { ReactNode } from "react";
import { Img, staticFile } from "remotion";
import {
  STORE_ANDROID_FRAME,
  STORE_ANDROID_SIDE_BUTTONS,
  STORE_CHROME_TAB_TITLE,
  STORE_CHROME_WINDOW,
  STORE_DEVICE_SHADOW_COLOR,
  STORE_IPHONE_FRAME,
  STORE_IPHONE_SIDE_BUTTONS,
  STORE_SCREEN_FIRST_ROW_STRETCH,
  STORE_STATUS_BAR_COLOR,
  STORE_STATUS_BAR_TIME,
} from "../../lib/constants/store-devices";
import type { ChromeWindowProps, PhoneFrameProps, StoreDeviceSideButton } from "../../lib/interfaces/store-images";
import { BrandMark } from "./brand-mark";

function SignalBarsIcon({ height }: { height: number }) {
  return (
    <svg viewBox="0 0 18 12" height={height} aria-hidden>
      {[4, 6.5, 9, 12].map((barHeight, index) => (
        <rect key={barHeight} x={index * 5} y={12 - barHeight} width={3.2} height={barHeight} rx={1} fill={STORE_STATUS_BAR_COLOR} />
      ))}
    </svg>
  );
}

function SignalTriangleIcon({ height }: { height: number }) {
  return (
    <svg viewBox="0 0 12 12" height={height} aria-hidden>
      <path d="M11.5 0.5 L11.5 11.5 L0.5 11.5 Z" fill={STORE_STATUS_BAR_COLOR} strokeLinejoin="round" stroke={STORE_STATUS_BAR_COLOR} strokeWidth={1} />
    </svg>
  );
}

function WifiIcon({ height }: { height: number }) {
  return (
    <svg viewBox="0 0 16 12" height={height} fill="none" aria-hidden>
      <path d="M1.4 4.6 A9.6 9.6 0 0 1 14.6 4.6" stroke={STORE_STATUS_BAR_COLOR} strokeWidth={1.9} strokeLinecap="round" />
      <path d="M4 7.4 A5.9 5.9 0 0 1 12 7.4" stroke={STORE_STATUS_BAR_COLOR} strokeWidth={1.9} strokeLinecap="round" />
      <circle cx={8} cy={10.3} r={1.5} fill={STORE_STATUS_BAR_COLOR} />
    </svg>
  );
}

function BatteryIcon({ height }: { height: number }) {
  return (
    <svg viewBox="0 0 27 12" height={height} aria-hidden>
      <rect x={0.6} y={0.6} width={23} height={10.8} rx={3.2} fill="none" stroke={STORE_STATUS_BAR_COLOR} strokeOpacity={0.4} strokeWidth={1.1} />
      <rect x={2.2} y={2.2} width={19.8} height={7.6} rx={1.8} fill={STORE_STATUS_BAR_COLOR} />
      <rect x={24.6} y={4} width={1.6} height={4} rx={0.8} fill={STORE_STATUS_BAR_COLOR} fillOpacity={0.4} />
    </svg>
  );
}

function ScreenWithStatusBar({
  screenPublicPath,
  statusBarHeight,
  children,
}: {
  screenPublicPath: string;
  statusBarHeight: number | null;
  children: ReactNode;
}) {
  return (
    <>
      {statusBarHeight === null ? null : (
        <div
          style={{
            position: "relative",
            height: statusBarHeight,
            backgroundImage: `url(${staticFile(screenPublicPath)})`,
            backgroundSize: STORE_SCREEN_FIRST_ROW_STRETCH,
            backgroundPosition: "top",
            backgroundRepeat: "no-repeat",
          }}
        >
          {children}
        </div>
      )}
      <Img src={staticFile(screenPublicPath)} style={{ width: "100%", display: "block" }} />
    </>
  );
}

function SideButtons({ width, buttons, depth, color }: { width: number; buttons: readonly StoreDeviceSideButton[]; depth: number; color: string }) {
  return (
    <>
      {buttons.map((button) => (
        <div
          key={`${button.side}-${button.topShare}`}
          style={{
            position: "absolute",
            top: width * button.topShare,
            height: width * button.heightShare,
            width: depth * 2,
            [button.side]: -depth,
            borderRadius: depth,
            background: color,
          }}
        />
      ))}
    </>
  );
}

function PhoneShell({
  width,
  frame,
  buttons,
  ringColor,
  children,
}: {
  width: number;
  frame: typeof STORE_IPHONE_FRAME | typeof STORE_ANDROID_FRAME;
  buttons: readonly StoreDeviceSideButton[];
  ringColor: string;
  children: ReactNode;
}) {
  const edge = width * frame.edgeShare;
  const bezel = width * frame.bezelShare;
  const bodyRadius = width * frame.bodyRadiusShare;
  return (
    <div style={{ position: "relative", width }}>
      <SideButtons width={width} buttons={buttons} depth={width * frame.buttonDepthShare} color={frame.buttonColor} />
      <div
        style={{
          position: "relative",
          padding: edge,
          borderRadius: bodyRadius,
          background: frame.edgeGradient,
          boxShadow: `0 0 0 ${edge * 0.4}px ${ringColor}, 0 ${width * 0.06}px ${width * 0.14}px ${STORE_DEVICE_SHADOW_COLOR}`,
        }}
      >
        <div style={{ padding: bezel, borderRadius: bodyRadius - edge, background: frame.bezelColor }}>
          <div
            style={{
              position: "relative",
              overflow: "hidden",
              borderRadius: bodyRadius - edge - bezel,
              background: "#ffffff",
            }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

export function IPhoneFrame({ width, screenPublicPath, screenHasStatusBar, ringColor }: PhoneFrameProps) {
  const frame = STORE_IPHONE_FRAME;
  const screenWidth = width * (1 - 2 * (frame.edgeShare + frame.bezelShare));
  const statusBarHeight = screenWidth * frame.statusBarHeightShare;
  const islandWidth = screenWidth * frame.islandWidthShare;
  const islandHeight = screenWidth * frame.islandHeightShare;
  const iconHeight = screenWidth * frame.statusBarIconHeightShare;
  const sideAreaWidth = (screenWidth - islandWidth) / 2;
  return (
    <PhoneShell width={width} frame={frame} buttons={STORE_IPHONE_SIDE_BUTTONS} ringColor={ringColor}>
      {screenPublicPath ? (
        <ScreenWithStatusBar screenPublicPath={screenPublicPath} statusBarHeight={screenHasStatusBar ? null : statusBarHeight}>
          <div
            style={{
              position: "absolute",
              left: 0,
              width: sideAreaWidth,
              top: screenWidth * frame.islandTopShare,
              height: islandHeight,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: screenWidth * frame.statusBarFontShare,
              fontWeight: 600,
              color: STORE_STATUS_BAR_COLOR,
            }}
          >
            {STORE_STATUS_BAR_TIME}
          </div>
          <div
            style={{
              position: "absolute",
              right: 0,
              width: sideAreaWidth,
              top: screenWidth * frame.islandTopShare,
              height: islandHeight,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: iconHeight * 0.3,
            }}
          >
            <SignalBarsIcon height={iconHeight} />
            <WifiIcon height={iconHeight} />
            <BatteryIcon height={iconHeight} />
          </div>
        </ScreenWithStatusBar>
      ) : null}
      <div
        style={{
          position: "absolute",
          top: screenWidth * frame.islandTopShare,
          left: (screenWidth - islandWidth) / 2,
          width: islandWidth,
          height: islandHeight,
          borderRadius: islandHeight,
          background: "#000000",
        }}
      />
    </PhoneShell>
  );
}

export function AndroidPhoneFrame({ width, screenPublicPath, screenHasStatusBar, ringColor }: PhoneFrameProps) {
  const frame = STORE_ANDROID_FRAME;
  const screenWidth = width * (1 - 2 * (frame.edgeShare + frame.bezelShare));
  const statusBarHeight = screenWidth * frame.statusBarHeightShare;
  const cameraDiameter = screenWidth * frame.cameraDiameterShare;
  const cameraTop = screenWidth * frame.cameraTopShare;
  const iconHeight = screenWidth * frame.statusBarIconHeightShare;
  const sidePadding = screenWidth * 0.07;
  return (
    <PhoneShell width={width} frame={frame} buttons={STORE_ANDROID_SIDE_BUTTONS} ringColor={ringColor}>
      {screenPublicPath ? (
        <ScreenWithStatusBar screenPublicPath={screenPublicPath} statusBarHeight={screenHasStatusBar ? null : statusBarHeight}>
          <div
            style={{
              position: "absolute",
              inset: `0 ${sidePadding}px`,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: screenWidth * frame.statusBarFontShare,
              fontWeight: 500,
              color: STORE_STATUS_BAR_COLOR,
            }}
          >
            {STORE_STATUS_BAR_TIME}
            <div style={{ display: "flex", alignItems: "center", gap: iconHeight * 0.35 }}>
              <WifiIcon height={iconHeight} />
              <SignalTriangleIcon height={iconHeight} />
              <BatteryIcon height={iconHeight} />
            </div>
          </div>
        </ScreenWithStatusBar>
      ) : null}
      <div
        style={{
          position: "absolute",
          top: cameraTop,
          left: (screenWidth - cameraDiameter) / 2,
          width: cameraDiameter,
          height: cameraDiameter,
          borderRadius: cameraDiameter,
          background: "radial-gradient(circle at 40% 35%, #2a2d3a 0%, #050506 55%)",
          boxShadow: `0 0 0 ${cameraDiameter * 0.08}px #121316`,
        }}
      />
    </PhoneShell>
  );
}

function ChromeArrowIcon({ size, isForward }: { size: number; isForward: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} fill="none" aria-hidden style={{ transform: isForward ? "scaleX(-1)" : undefined }}>
      <path d="M13 8 H3.5 M7.5 3.5 L3 8 L7.5 12.5" stroke={STORE_CHROME_WINDOW.iconColor} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChromeReloadIcon({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} fill="none" aria-hidden>
      <path d="M13 8 A5 5 0 1 1 11.4 4.3" stroke={STORE_CHROME_WINDOW.iconColor} strokeWidth={1.6} strokeLinecap="round" />
      <path d="M11.8 1.8 V4.8 H8.8" stroke={STORE_CHROME_WINDOW.iconColor} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChromeSiteInfoIcon({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} fill="none" aria-hidden>
      <path d="M3 5 H9 M11.5 5 H13 M3 11 H4.5 M7 11 H13" stroke={STORE_CHROME_WINDOW.iconColor} strokeWidth={1.5} strokeLinecap="round" />
      <circle cx={10.2} cy={5} r={1.6} stroke={STORE_CHROME_WINDOW.iconColor} strokeWidth={1.5} />
      <circle cx={5.8} cy={11} r={1.6} stroke={STORE_CHROME_WINDOW.iconColor} strokeWidth={1.5} />
    </svg>
  );
}

function ChromeExtensionsIcon({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} fill="none" aria-hidden>
      <path
        d="M3 5.5 H6 V4.2 A1.6 1.6 0 0 1 9.2 4.2 V5.5 H12 V8.5 H10.8 A1.6 1.6 0 0 0 10.8 11.7 H12 V13.5 H3 Z"
        stroke={STORE_CHROME_WINDOW.iconColor}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChromeWindow({
  width,
  screenPublicPath,
  browserUrl,
  ringColor,
}: ChromeWindowProps) {
  const chrome = STORE_CHROME_WINDOW;
  const tabStripHeight = width * chrome.tabStripHeightShare;
  const toolbarHeight = width * chrome.toolbarHeightShare;
  const fontSize = width * chrome.fontShare;
  const iconSize = fontSize * 1.45;
  const dot = tabStripHeight * 0.3;
  const [host, ...pathParts] = (browserUrl ?? "").split("/");
  const urlPath = pathParts.length > 0 ? `/${pathParts.join("/")}` : "";
  return (
    <div
      style={{
        width,
        borderRadius: width * chrome.radiusShare,
        overflow: "hidden",
        background: chrome.frameColor,
        boxShadow: `0 0 0 ${Math.max(1, width * 0.0012)}px ${ringColor}, 0 ${width * 0.03}px ${width * 0.07}px ${STORE_DEVICE_SHADOW_COLOR}`,
      }}
    >
      <div style={{ height: tabStripHeight, display: "flex", alignItems: "flex-end", paddingLeft: dot * 1.4 }}>
        <div style={{ height: tabStripHeight, display: "flex", alignItems: "center", gap: dot * 0.75, paddingRight: dot * 1.6 }}>
          {chrome.trafficLightColors.map((color) => (
            <div key={color} style={{ width: dot, height: dot, borderRadius: dot, background: color }} />
          ))}
        </div>
        <div
          style={{
            width: width * chrome.tabWidthShare,
            height: tabStripHeight * 0.8,
            display: "flex",
            alignItems: "center",
            gap: fontSize * 0.7,
            padding: `0 ${fontSize * 1.1}px`,
            borderRadius: `${fontSize * 0.8}px ${fontSize * 0.8}px 0 0`,
            background: chrome.toolbarColor,
            fontSize,
            color: chrome.textColor,
          }}
        >
          <BrandMark width={fontSize * 1.3} />
          <span style={{ flex: 1 }}>{STORE_CHROME_TAB_TITLE}</span>
          <span style={{ color: chrome.mutedTextColor, fontSize: fontSize * 1.1 }}>×</span>
        </div>
      </div>
      <div
        style={{
          height: toolbarHeight,
          display: "flex",
          alignItems: "center",
          gap: fontSize * 1.1,
          padding: `0 ${fontSize * 1.1}px`,
          background: chrome.toolbarColor,
          borderBottom: `1px solid ${chrome.dividerColor}`,
        }}
      >
        <ChromeArrowIcon size={iconSize} isForward={false} />
        <ChromeArrowIcon size={iconSize} isForward />
        <ChromeReloadIcon size={iconSize} />
        <div
          style={{
            flex: 1,
            height: toolbarHeight * 0.72,
            display: "flex",
            alignItems: "center",
            gap: fontSize * 0.8,
            padding: `0 ${fontSize}px`,
            borderRadius: toolbarHeight,
            background: chrome.omniboxColor,
            fontSize,
          }}
        >
          <ChromeSiteInfoIcon size={iconSize * 0.9} />
          <span style={{ color: chrome.textColor }}>{host}</span>
          <span style={{ color: chrome.mutedTextColor, marginLeft: -fontSize * 0.8 }}>{urlPath}</span>
        </div>
        <ChromeExtensionsIcon size={iconSize} />
        <div style={{ width: iconSize, height: iconSize, borderRadius: iconSize, background: "#7c3aed" }} />
      </div>
      {screenPublicPath ? <Img src={staticFile(screenPublicPath)} style={{ width: "100%", display: "block" }} /> : null}
    </div>
  );
}
