import { Stack } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppTopBar } from "@/components/app-top-bar";
import { CalibrationTargetProvider } from "@/features/calibration/api/use-calibration-target";
import { OrgAccessLocked } from "@/features/org/components/org-access-locked";
import { PushNotificationSync } from "@/features/push-notifications/components/push-notification-sync";
import { ScanGiftRevealAnnouncer } from "@/features/scanner/components/scan-gift-reveal-announcer";
import { StoredCalibrationPrompt } from "@/features/sorter/components/stored-calibration-prompt";
import { useConnectivityAnnouncements } from "@/hooks/use-connectivity-announcements";
import { useActiveOrgId } from "@/hooks/use-org";
import { PopoverColorScope } from "@/components/ui/popover-color-scope";
import { useShellPanelStyle } from "@/hooks/use-shell-panel-style";
import { useTheme } from "@/hooks/use-theme";
import { useOrgAccessLock } from "@/lib/api/org-access-lock";
import { UNFRAMED_STACK_ROUTE_NAMES } from "@/lib/constants/nav";

export const unstable_settings = { initialRouteName: "(tabs)" };

export default function AppLayout() {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const accessLock = useOrgAccessLock(useActiveOrgId());
  useConnectivityAnnouncements();
  const panelStyle = useShellPanelStyle(insets.bottom);
  const modalStyle = { backgroundColor: colors.background };
  const sheetOptions = {
    presentation: "formSheet" as const,
    headerShown: false,
    sheetAllowedDetents: [1],
    sheetGrabberVisible: true,
    contentStyle: { backgroundColor: colors.popover, bottom: 0 },
  };
  const showsShellChrome = !!accessLock;

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.background,
        paddingTop: showsShellChrome ? insets.top : 0,
      }}
    >
      <PushNotificationSync />
      {showsShellChrome ? <AppTopBar /> : null}
      {accessLock ? (
        <View style={panelStyle}>
          <OrgAccessLocked lock={accessLock} />
        </View>
      ) : null}
      <View style={{ flex: 1, display: accessLock ? "none" : "flex" }}>
        <CalibrationTargetProvider>
        <Stack
          screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "transparent" } }}
          screenLayout={({ route, options, children }) =>
            options.presentation === "formSheet" ? (
              <PopoverColorScope>{children}</PopoverColorScope>
            ) : UNFRAMED_STACK_ROUTE_NAMES.has(route.name) ? (
              children
            ) : (
              <View collapsable={false} style={panelStyle}>
                {children}
              </View>
            )
          }
        >
          <Stack.Screen name="(tabs)" options={{ contentStyle: { backgroundColor: "transparent" } }} />
          <Stack.Screen name="menu" />
          <Stack.Screen
            name="session-recap"
            options={{ presentation: "fullScreenModal", animation: "fade", contentStyle: { backgroundColor: "black" } }}
          />
          <Stack.Screen name="collection/[guid]" />
          <Stack.Screen name="card/[scanId]" options={sheetOptions} />
          <Stack.Screen name="review-grid" />
          <Stack.Screen name="bulk-move" />
          <Stack.Screen name="bulk-export" />
          <Stack.Screen name="unmatched/[guid]" />
          <Stack.Screen name="unmatched-card" options={sheetOptions} />
          <Stack.Screen name="rules/index" />
          <Stack.Screen name="rules/[binNumber]" />
          <Stack.Screen name="rules/mode" />
          <Stack.Screen name="rules/game-bins" />
          <Stack.Screen name="rules/repack" />
          <Stack.Screen name="rules/stages" />
          <Stack.Screen name="rules/history" />
          <Stack.Screen name="rules/fill" />
          <Stack.Screen name="rules/test" />
          <Stack.Screen name="rules/check-order" />
          <Stack.Screen name="rules/add-pass" />
          <Stack.Screen name="stats" />
          <Stack.Screen name="set-completion/cards" />
          <Stack.Screen name="set-completion/card" options={sheetOptions} />
          <Stack.Screen name="machines" />
          <Stack.Screen name="machines-overview" />
          <Stack.Screen name="raspberry-pi-run" options={sheetOptions} />
          <Stack.Screen name="whats-new" />
          <Stack.Screen name="background-tasks" />
          <Stack.Screen name="validate-matches" />
          <Stack.Screen name="collection-new" options={sheetOptions} />
          <Stack.Screen name="collection-edit" options={sheetOptions} />
          <Stack.Screen name="collection-empty" options={sheetOptions} />
          <Stack.Screen name="collection-csv-import" options={sheetOptions} />
          <Stack.Screen name="storage-name" options={sheetOptions} />
          <Stack.Screen name="storage-series" options={sheetOptions} />
          <Stack.Screen name="storage-plan" options={sheetOptions} />
          <Stack.Screen name="storage-bulk-size" options={sheetOptions} />
          <Stack.Screen name="preset-description" options={sheetOptions} />
          <Stack.Screen name="sorter-name" options={sheetOptions} />
          <Stack.Screen name="sorter-wifi" options={sheetOptions} />
          <Stack.Screen name="sorter-calibration-conflict" options={{ ...sheetOptions, gestureEnabled: false }} />
          <Stack.Screen name="sorter-setup" options={{ gestureEnabled: false }} />
          <Stack.Screen name="share-link" options={sheetOptions} />
          <Stack.Screen name="trade-links" options={sheetOptions} />
          <Stack.Screen name="settings/invite-member" options={sheetOptions} />
          <Stack.Screen name="settings/webhook-edit" options={sheetOptions} />
          <Stack.Screen name="settings/api-key-new" options={sheetOptions} />
          <Stack.Screen name="settings/personal-api-key-new" options={sheetOptions} />
          <Stack.Screen name="settings/raspberry-pi-link" options={sheetOptions} />
          <Stack.Screen name="settings/raspberry-pi-setup" options={sheetOptions} />
          <Stack.Screen name="settings/raspberry-pi-rename" options={sheetOptions} />
          <Stack.Screen name="settings/employee-title" options={sheetOptions} />
          <Stack.Screen name="settings/stats-sync-key-new" options={sheetOptions} />
          <Stack.Screen name="settings/stats-sync-connect" options={sheetOptions} />
          <Stack.Screen name="settings/sound-clip-name" options={sheetOptions} />
          <Stack.Screen name="settings/sound-rule" options={sheetOptions} />
          <Stack.Screen name="settings/led-rule" options={sheetOptions} />
          <Stack.Screen name="settings/notification-rule" options={sheetOptions} />
          <Stack.Screen name="settings/change-email" options={sheetOptions} />
          <Stack.Screen name="settings/change-password" options={sheetOptions} />
          <Stack.Screen name="trade-offer/[guid]" options={sheetOptions} />
          <Stack.Screen name="sent-trade-offer/[guid]" options={sheetOptions} />
          <Stack.Screen name="settings/delete-account" />
          <Stack.Screen name="organization-new" />
          <Stack.Screen name="verify-email" />
          <Stack.Screen name="setup-guide" options={{ gestureEnabled: false }} />
          <Stack.Screen name="storage-pick-list" />
          <Stack.Screen name="business/index" />
          <Stack.Screen name="business/shop-catalog-edit" />
          <Stack.Screen name="business/shop-catalog-link" options={sheetOptions} />
          <Stack.Screen name="business/reprice" options={sheetOptions} />
          <Stack.Screen name="business/set-prices" options={sheetOptions} />
          <Stack.Screen name="business/pricing-rule" />
          <Stack.Screen name="business/price-review" />
          <Stack.Screen name="business/listed-cards" />
          <Stack.Screen name="business/intake/[guid]" />
          <Stack.Screen name="business/order/[guid]" />
          <Stack.Screen name="business/order-edit" />
          <Stack.Screen name="business/pick-import" />
          <Stack.Screen name="business/staff" />
          <Stack.Screen name="business/intake-receipt" options={sheetOptions} />
          <Stack.Screen name="business/price-labels" />
          <Stack.Screen name="business/packing-slip" options={sheetOptions} />
          <Stack.Screen name="business/pick" />
          <Stack.Screen name="business/intake-new" options={sheetOptions} />
          <Stack.Screen name="business/intake-accept" options={sheetOptions} />
          <Stack.Screen name="business/intake-transfer" options={sheetOptions} />
          <Stack.Screen name="business/pick-new" options={sheetOptions} />
          <Stack.Screen name="business/substitute" options={sheetOptions} />
          <Stack.Screen name="business/accuracy-start" options={sheetOptions} />
          <Stack.Screen name="batch-scan" options={{ contentStyle: { backgroundColor: colors.background } }} />
          <Stack.Screen name="scan-pile" options={{ contentStyle: { backgroundColor: colors.background } }} />
          <Stack.Screen
            name="storage-card-scan"
            options={{ contentStyle: { backgroundColor: colors.background } }}
          />
          <Stack.Screen name="shared-link" />
          <Stack.Screen name="add-card" />
          <Stack.Screen name="quick-add" />
          <Stack.Screen name="storage-labels" />
          <Stack.Screen name="control-cards" />
          <Stack.Screen name="printing-check" />
          <Stack.Screen name="in-person-trade" />
          <Stack.Screen name="trade-offer-counter/[guid]" />
          <Stack.Screen name="looking-for-add" />
          <Stack.Screen name="looking-for-import" />
          <Stack.Screen name="trade/index" />
          <Stack.Screen name="trade/browse" />
          <Stack.Screen name="trade/collection" />
          <Stack.Screen
            name="trade/scan"
            options={{ contentStyle: { backgroundColor: colors.background } }}
          />
          <Stack.Screen
            name="desktop-camera/[guid]"
            options={{ gestureEnabled: false, contentStyle: { backgroundColor: colors.background } }}
          />
        </Stack>
        </CalibrationTargetProvider>
      </View>
      <ScanGiftRevealAnnouncer />
      <StoredCalibrationPrompt />
    </View>
  );
}
