import { usePathname } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import { useTranslation } from "react-i18next";
import { Platform, useColorScheme, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppTopBar } from "@/components/app-top-bar";
import { OfflineBanner } from "@/components/ui/offline-banner";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { useLayoutClass } from "@/hooks/use-layout-class";
import { useTheme } from "@/hooks/use-theme";
import { IOS_SYMBOLS } from "@/lib/constants/ios-symbols";
import { ANDROID_TAB_SYMBOLS, SCAN_TAB_PATHNAME, TAB_ICONS } from "@/lib/constants/nav";
import { OfflineBannerHostContext } from "@/lib/offline-banner-host-context";

export function AppTabs() {
  const { t } = useTranslation();
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const pathname = usePathname();
  const hasBusinessTools = useHasBusinessTools();
  const { isRegularWidth } = useLayoutClass();
  const contentStyle = { backgroundColor: colors.background };

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: colors.background }}>
      <AppTopBar opensNotificationsFromWidgetLink showsMenuButton />
      {pathname === SCAN_TAB_PATHNAME ? null : <OfflineBanner />}
      <OfflineBannerHostContext.Provider value>
      <NativeTabs
        sidebarAdaptable={Platform.OS === "ios" && isRegularWidth}
        backgroundColor={Platform.OS === "android" ? colors.background : undefined}
        unstable_nativeProps={{ colorScheme: colorScheme === "dark" ? "dark" : "light" }}
        tintColor={colors.primaryText}
        indicatorColor={colors.primarySelected}
        iconColor={{ default: colors.foreground, selected: colors.primaryText }}
        labelStyle={{ default: { color: colors.foreground }, selected: { color: colors.primaryText } }}
      >
        <NativeTabs.Trigger name="index" contentStyle={contentStyle}>
          <NativeTabs.Trigger.Icon sf={IOS_SYMBOLS[TAB_ICONS.index]} md={ANDROID_TAB_SYMBOLS.index} />
          <NativeTabs.Trigger.Label>{t("tabs.home")}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="scan" contentStyle={{ backgroundColor: colors.camera }}>
          <NativeTabs.Trigger.Icon sf={IOS_SYMBOLS[TAB_ICONS.scan]} md={ANDROID_TAB_SYMBOLS.scan} />
          <NativeTabs.Trigger.Label>{t("tabs.scan")}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="collections" contentStyle={contentStyle}>
          <NativeTabs.Trigger.Icon sf={IOS_SYMBOLS[TAB_ICONS.collections]} md={ANDROID_TAB_SYMBOLS.collections} />
          <NativeTabs.Trigger.Label>{t("tabs.library")}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="buy-and-sell" contentStyle={contentStyle} hidden={!hasBusinessTools}>
          <NativeTabs.Trigger.Icon sf={IOS_SYMBOLS[TAB_ICONS["buy-and-sell"]]} md={ANDROID_TAB_SYMBOLS["buy-and-sell"]} />
          <NativeTabs.Trigger.Label>{t("tabs.business")}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="search" role="search" contentStyle={contentStyle}>
          <NativeTabs.Trigger.Icon sf={IOS_SYMBOLS[TAB_ICONS.search]} md={ANDROID_TAB_SYMBOLS.search} />
          <NativeTabs.Trigger.Label>{t("tabs.search")}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      </NativeTabs>
      </OfflineBannerHostContext.Provider>
    </View>
  );
}
