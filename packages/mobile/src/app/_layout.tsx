import "@/lib/i18n";
import { QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { DarkTheme, DefaultTheme, SplashScreen, Stack, ThemeProvider } from "expo-router";
import * as ScreenOrientation from "expo-screen-orientation";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo } from "react";
import { useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { OrgThemeProvider } from "@/components/org-theme-provider";
import { ToastProvider } from "@/components/ui/toast-provider";
import { PendingSavesProvider } from "@/features/scanner/api/use-pending-saves";
import { SorterProvider } from "@/features/sorter/api/use-sorter";
import { AppStreamProvider } from "@/features/stream/api/use-app-stream";
import { BulkJobToasts } from "@/features/bulk-jobs/components/bulk-job-toasts";
import { PriceUpdateToasts } from "@/features/business/components/price-update-toasts";
import { HomeWidgetSync } from "@/features/widgets/components/home-widget-sync";
import { useTheme } from "@/hooks/use-theme";
import { applyThemePreference, readThemePreference } from "@/lib/appearance";
import { isTabletDevice } from "@/lib/device";
import { restoreSession, useSession } from "@/lib/auth/session";
import { FONT_ASSETS } from "@/lib/constants/fonts";
import { queryClient } from "@/lib/query-client";
import { startQueryCachePersistence } from "@/lib/query-persistence";
import { loadShortLinkBaseUrls } from "@/lib/short-link-base-urls";

void SplashScreen.preventAutoHideAsync();
applyThemePreference(readThemePreference());
startQueryCachePersistence(queryClient);
void loadShortLinkBaseUrls();

function RootNavigator() {
  const { status } = useSession();
  const colors = useTheme();
  const scheme = useColorScheme();
  const base = scheme === "dark" ? DarkTheme : DefaultTheme;
  const [fontsLoaded, fontError] = useFonts(FONT_ASSETS);
  const ready = status !== "loading" && (fontsLoaded || !!fontError);
  const navigationTheme = useMemo(
    () => ({
      ...base,
      colors: {
        ...base.colors,
        primary: colors.primaryText,
        background: colors.background,
        card: colors.card,
        text: colors.foreground,
        border: colors.border,
      },
    }),
    [base, colors.primaryText, colors.background, colors.card, colors.foreground, colors.border],
  );

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  return (
    <>
      <HomeWidgetSync />
      {ready ? (
        <ThemeProvider value={navigationTheme}>
          <StatusBar style="auto" />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Protected guard={status === "signed-in"}>
              <Stack.Screen name="(app)" />
            </Stack.Protected>
            <Stack.Protected guard={status !== "signed-in"}>
              <Stack.Screen name="sign-in" />
              <Stack.Screen name="sign-up" />
            </Stack.Protected>
          </Stack>
        </ThemeProvider>
      ) : null}
    </>
  );
}

export default function RootLayout() {
  useEffect(() => {
    void restoreSession();
    if (!isTabletDevice()) {
      void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
    }
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <OrgThemeProvider>
            <SorterProvider>
              <AppStreamProvider>
                <PendingSavesProvider>
                  <ToastProvider>
                    <RootNavigator />
                    <BulkJobToasts />
                    <PriceUpdateToasts />
                  </ToastProvider>
                </PendingSavesProvider>
              </AppStreamProvider>
            </SorterProvider>
          </OrgThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
