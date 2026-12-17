import type { ConfigContext, ExpoConfig } from "expo/config";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const rootEnvPath = resolve(__dirname, "../../.env");
if (existsSync(rootEnvPath)) {
  try {
    process.loadEnvFile(rootEnvPath);
  } catch {}
}

const env = (key: string, fallback = ""): string =>
  process.env[key] ?? fallback;

const optionalEnv = (key: string): string | undefined =>
  process.env[key] || undefined;

const easProjectId = env("EAS_PROJECT_ID");

const androidEmbeddedFontFiles = [
  "./node_modules/@expo-google-fonts/figtree/400Regular/Figtree_400Regular.ttf",
  "./node_modules/@expo-google-fonts/figtree/500Medium/Figtree_500Medium.ttf",
  "./node_modules/@expo-google-fonts/figtree/600SemiBold/Figtree_600SemiBold.ttf",
  "./node_modules/@expo-google-fonts/figtree/700Bold/Figtree_700Bold.ttf",
  "./node_modules/@expo-google-fonts/jetbrains-mono/400Regular/JetBrainsMono_400Regular.ttf",
  "./node_modules/@expo-google-fonts/jetbrains-mono/500Medium/JetBrainsMono_500Medium.ttf",
  "./node_modules/@expo-google-fonts/jetbrains-mono/600SemiBold/JetBrainsMono_600SemiBold.ttf",
];

const collectionWidgetConfiguration = {
  title: "Collection",
  description: "Show all collections or pick one.",
  parameters: {
    collection: {
      title: "Collection",
      type: "enum" as const,
      dynamic: true,
      values: [{ name: "All collections", value: "all" }],
      default: "all",
    },
  },
};

const collectionValueWidgetConfiguration = {
  ...collectionWidgetConfiguration,
  description: "Show all collections, your best performing one, or pick one.",
  parameters: {
    collection: {
      ...collectionWidgetConfiguration.parameters.collection,
      values: [
        { name: "All collections", value: "all" },
        { name: "Best performing", value: "top" },
      ],
    },
  },
};

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "Mault",
  slug: "mault",
  scheme: "mault",
  version: JSON.parse(readFileSync(resolve(__dirname, "package.json"), "utf-8")).version,
  orientation: "portrait",
  userInterfaceStyle: "automatic",
  icon: "./assets/icon.png",
  ios: {
    bundleIdentifier: optionalEnv("MOBILE_IOS_BUNDLE_ID"),
    supportsTablet: false,
    entitlements: {
      "com.apple.developer.applesignin": ["Default"],
    },
    infoPlist: {
      NSCameraUsageDescription:
        "Mault uses the camera to identify the cards you scan and to read Mault QR codes.",
      NSPhotoLibraryAddUsageDescription:
        "Mault saves card photos you share to your photo library when you choose Save Image.",
      NSBluetoothAlwaysUsageDescription:
        "Mault connects to your card sorter over Bluetooth.",
      NSMicrophoneUsageDescription:
        "Mault never records audio. Its camera library includes microphone support for video recording, which Mault doesn't use.",
      ITSAppUsesNonExemptEncryption: false,
    },
    privacyManifests: {
      NSPrivacyTracking: false,
      NSPrivacyTrackingDomains: [],
      NSPrivacyAccessedAPITypes: [
        {
          NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryUserDefaults",
          NSPrivacyAccessedAPITypeReasons: ["CA92.1", "1C8F.1"],
        },
        {
          NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryFileTimestamp",
          NSPrivacyAccessedAPITypeReasons: ["C617.1", "0A2A.1", "3B52.1"],
        },
        {
          NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategorySystemBootTime",
          NSPrivacyAccessedAPITypeReasons: ["35F9.1"],
        },
        {
          NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryDiskSpace",
          NSPrivacyAccessedAPITypeReasons: ["E174.1", "85F4.1"],
        },
      ],
    },
  },
  android: {
    package: optionalEnv("MOBILE_ANDROID_PACKAGE"),
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      backgroundColor: "#6366f1",
    },
    permissions: ["android.permission.CAMERA"],
  },
  plugins: [
    "expo-router",
    [
      "expo-splash-screen",
      { image: "./assets/splash-icon.png", imageWidth: 160, backgroundColor: "#6366f1" },
    ],
    ["expo-font", { android: { fonts: androidEmbeddedFontFiles } }],
    "expo-secure-store",
    "expo-sqlite",
    [
      "react-native-ble-plx",
      {
        isBackgroundEnabled: false,
        neverForLocation: true,
        bluetoothAlwaysPermission:
          "Mault connects to your card sorter over Bluetooth.",
      },
    ],
    ["expo-build-properties", { ios: { deploymentTarget: "16.4" } }],
    "./plugins/with-onnxruntime-c-mirror.js",
    "expo-background-task",
    ["expo-notifications", { color: "#6366f1", defaultChannel: "alerts", mode: "production" }],
    [
      "expo-widgets",
      {
        widgets: [
          {
            name: "CollectionValue",
            displayName: "Collection value",
            description: "Value of all collections, your best performing one, or one you pick, and how much it changed since the last day.",
            ios: {
              supportedFamilies: ["systemSmall", "systemMedium", "accessoryRectangular", "accessoryInline"],
              configuration: collectionValueWidgetConfiguration,
            },
          },
          {
            name: "TotalCards",
            displayName: "Total cards",
            description: "How many cards are in all collections or one.",
            ios: {
              supportedFamilies: ["systemSmall", "systemMedium", "accessoryRectangular", "accessoryInline"],
              configuration: collectionWidgetConfiguration,
            },
          },
          {
            name: "TopCards",
            displayName: "Top cards",
            description: "The most valuable card of each collection, or the top cards of one collection.",
            ios: {
              supportedFamilies: ["systemSmall", "systemMedium"],
              configuration: collectionWidgetConfiguration,
            },
          },
          {
            name: "CardOfTheDay",
            displayName: "Card of the day",
            description: "A random card or two from your collections, new every day. The large size shows one card big enough to read. Great for deck ideas.",
            ios: {
              supportedFamilies: ["systemSmall", "systemMedium", "systemLarge"],
              configuration: collectionWidgetConfiguration,
            },
          },
          {
            name: "CardReview",
            displayName: "Card review",
            description: "Accept scans that need review or save them for later.",
            ios: {
              supportedFamilies: ["systemSmall", "systemMedium", "accessoryRectangular", "accessoryInline"],
            },
          },
          {
            name: "Notifications",
            displayName: "Notifications",
            description: "Pending trade offers and alerts.",
            ios: {
              supportedFamilies: ["systemSmall", "accessoryCircular", "accessoryRectangular", "accessoryInline"],
            },
          },
          {
            name: "PriceUpdates",
            displayName: "Price updates",
            description: "How many listed cards need a new price on each marketplace, so your listings stay current.",
            ios: {
              supportedFamilies: ["systemSmall", "systemMedium", "accessoryCircular", "accessoryRectangular", "accessoryInline"],
            },
          },
          {
            name: "ScannerActivity",
            displayName: "Scanners",
            description: "Which scanners are running, their progress and scan rate, and any sorter errors.",
            ios: {
              supportedFamilies: ["systemSmall", "systemMedium", "accessoryRectangular", "accessoryInline"],
            },
          },
        ],
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    apiUrl: env("MOBILE_API_URL", "https://mault.xyz"),
    webUrl: env("MOBILE_WEB_URL", "https://mault.xyz"),
    shortLinkUrl: env("MOBILE_SHORT_LINK_URL"),
    authProvider: env("MOBILE_AUTH_PROVIDER", env("AUTH_PROVIDER", "neon")),
    maultHosting: env("MOBILE_MAULT_HOSTING", env("MAULT_HOSTING")),
    neonAuthUrl: env("MOBILE_NEON_AUTH_URL", env("VITE_NEON_AUTH_URL")),
    ...(easProjectId ? { eas: { projectId: easProjectId } } : {}),
  },
});
