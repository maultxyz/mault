# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

Same audiences as the repo-root `PRODUCT.md` (read it for shared product truth): collectors with a sorter and card stores, as co-primary users. On the phone they hand-scan cards with the camera, drive a sorter over Bluetooth or the Wi-Fi relay, and check collections, storage, trades and orders away from the desk.

## Product Purpose

The Expo app is Mault in the pocket: hand-scan first into a phone-local target, then browse and manage the same collections, storage, prices and Buy and sell tools as the web app. Mobile web mirrors this app's layout and flow.

## Capabilities and Constraints

- Native controls per OS: Compose on Android (base files), SwiftUI on iOS (`*.ios.tsx`); `theme.ts` shares brand and status colors with the web app, on softer borderless surfaces with pill controls. Navigation, gestures and controls follow each platform's conventions.
- Sorters connect over BLE or the Wi-Fi relay, never USB. Sorter calibration (servos, feeder, layout, setup wizard, stored-calibration check) matches the web; firmware flashing, the 3D calibration view, calibration history and import/export, developer tools and impersonation stay web-only.
- App Store rules: copy never says "upgrade" or points to the web to buy or manage a plan; in-app account deletion stays reachable.
- Locales: English, German, French with identical keys (`locales/{en,de,fr}.json`); no em dashes.
- Loading uses skeletons or `LoadingLogo`; failed loads render `QueryErrorState`.
- iOS widgets render only `@expo/ui` components with pre-translated strings.

## Accessibility & Inclusion

WCAG 2.2 AA: `accessibilityRole`/`accessibilityLabel`/`accessibilityState` on every `Pressable`, `accessibilityRole="header"` on headings, live regions for status changes, and font scaling never blocked (`allowFontScaling={false}` and `maxFontSizeMultiplier` are banned).
