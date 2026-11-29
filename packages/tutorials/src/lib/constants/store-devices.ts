import type { StoreDeviceSideButton } from "../interfaces/store-images";

export const STORE_STATUS_BAR_TIME = "9:41";
export const STORE_STATUS_BAR_COLOR = "#000000";
export const STORE_DEVICE_SHADOW_COLOR = "rgba(8, 9, 28, 0.4)";
export const STORE_SCREEN_FIRST_ROW_STRETCH = "100% 100000%";

export const STORE_IPHONE_FRAME = {
  bodyRadiusShare: 0.15,
  edgeShare: 0.009,
  bezelShare: 0.026,
  edgeGradient: "linear-gradient(135deg, #9a9aa0 0%, #4a4a4f 22%, #77777d 50%, #3a3a3e 78%, #8c8c92 100%)",
  bezelColor: "#050506",
  buttonColor: "linear-gradient(90deg, #5a5a60, #8e8e94 50%, #4a4a50)",
  buttonDepthShare: 0.008,
  islandWidthShare: 0.3,
  islandHeightShare: 0.088,
  islandTopShare: 0.026,
  statusBarHeightShare: 0.13,
  statusBarFontShare: 0.046,
  statusBarIconHeightShare: 0.03,
} as const;

export const STORE_IPHONE_SIDE_BUTTONS: readonly StoreDeviceSideButton[] = [
  { side: "left", topShare: 0.2, heightShare: 0.07 },
  { side: "left", topShare: 0.33, heightShare: 0.13 },
  { side: "left", topShare: 0.49, heightShare: 0.13 },
  { side: "right", topShare: 0.37, heightShare: 0.2 },
];

export const STORE_ANDROID_FRAME = {
  bodyRadiusShare: 0.11,
  edgeShare: 0.008,
  bezelShare: 0.03,
  edgeGradient: "linear-gradient(135deg, #4b4c52 0%, #222326 30%, #3a3b40 60%, #1b1c1f 100%)",
  bezelColor: "#050506",
  buttonColor: "linear-gradient(90deg, #2a2b2f, #4d4e54 50%, #232427)",
  buttonDepthShare: 0.008,
  cameraDiameterShare: 0.042,
  cameraTopShare: 0.032,
  statusBarHeightShare: 0.1,
  statusBarFontShare: 0.04,
  statusBarIconHeightShare: 0.03,
} as const;

export const STORE_ANDROID_SIDE_BUTTONS: readonly StoreDeviceSideButton[] = [
  { side: "right", topShare: 0.3, heightShare: 0.12 },
  { side: "right", topShare: 0.47, heightShare: 0.24 },
];

export const STORE_CHROME_WINDOW = {
  radiusShare: 0.008,
  tabStripHeightShare: 0.036,
  toolbarHeightShare: 0.04,
  tabWidthShare: 0.2,
  fontShare: 0.011,
  frameColor: "#dee1e6",
  toolbarColor: "#ffffff",
  omniboxColor: "#f1f3f4",
  iconColor: "#5f6368",
  textColor: "#202124",
  mutedTextColor: "#5f6368",
  dividerColor: "#dadce0",
  trafficLightColors: ["#ff5f57", "#febc2e", "#28c840"],
} as const;

export const STORE_CHROME_TAB_TITLE = "Mault";
export const STORE_DEFAULT_BROWSER_HOST = "mault.xyz";
