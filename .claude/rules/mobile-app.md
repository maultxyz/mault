---
paths:
  - "packages/mobile/**"
  - "patches/react-native-*"
---

# Mobile app (`packages/mobile`)

Product rules:

- Hand-scan first: the app scans into a phone-local target and never calls `set-active`.
- Queued scan saves carry the `userId` that made them and replay only while that account is signed in; a replayed save's 403 never signs out.
- Sorters connect over BLE or the Wi-Fi relay, never USB. Android needs `ensureBlePermissions` first.
- The app creates accounts (sign-up screen and social sign-in), so the App Store requires in-app deletion: Delete account (flag `accountDeletion`, hosted only, needs `NEON_API_KEY`/`NEON_PROJECT_ID`/`NEON_BRANCH_ID`) must stay reachable from Account on the app and the web. Clients first confirm a linked password by signing in again (else a session under a day old, else sign in again: shared `accountDeletionReauthentication`), then delete or leave each organization from `GET /me/account-deletion`, then `DELETE /me/account` removes app rows and the Neon Auth user through Neon's management API. Neon Auth's `/delete-user` endpoint isn't supported.
- A signed-in user with no organization creates one from Home (`organization-new`); the sign-in screen never links to web sign-up.
- App copy and server messages the app can show never say "upgrade" or point at the web to buy or manage a plan (App Store 3.1.1): say what the plan includes, at most "Higher plans include more".
- Admin is native for staff; hardware, developer, feature flags, queues, short links and impersonation stay web-only.
- Push notifications (flag `pushNotifications`, Expo only, no web push): devices in `push_devices` (user RLS, token primary key) behind `/me/push-devices{,/current,/unregister}`, token always in the body. Every push goes through server `lib/push-notifications/notify.ts` after the event's transaction commits; recipients are checked at send time; text is server-side `PUSH_NOTIFICATION_MESSAGES` (en/de/fr). App sign-out goes through `signOutAndForgetPushDevice`. Fetching the device token re-fires `addPushTokenListener`, so the listener passes its token to `refreshPushDeviceRegistration` and never fetches one (a loop that flooded the API in builds 40 and 41).

UI:

- Native controls (Compose in base files, SwiftUI in `*.ios.tsx`) in the app's own soft look, not the web's bordered one: `theme.ts` shares only brand, text and status colors with `web/src/index.css`. Radii go by role: `SURFACE_RADIUS` cards, `CONTROL_RADIUS` (pill) buttons, chips and search, `FIELD_RADIUS` form fields, `BADGE_RADIUS` badges.
- Depth comes from fills, never outlines: borderless `colors.card` panels on the tinted `colors.background` (header, content and tab bar share it, no seams or gradient). Borders only mark selection, focus, errors and checkboxes. Fields, chips, wells and pressed rows use translucent `colors.tonal`/`inputBackground` so they read on both canvas and cards; anything over photos needs an opaque fill. `ListGroup`/`ListGroupItem` draw hairlines between rows, `StatGroup` is one undivided panel, and list rows show bare icons (`IconBadge` only for status). Sheets get the `popover` surface and `popoverCard` panels through `PopoverColorScope`.
- Motion lives in `lib/constants/motion.ts`: frequent actions stay under 300 ms (tiles press through `PressableScale`), and `celebrates` bursts are only for rare finishes (setup done, review cleared). Entering, exiting and layout animations go through `useLayoutMotion`, since under reduced motion Reanimated can leave entering content invisible.
- Loading is skeletons or `LoadingLogo`, never `ActivityIndicator`. A failed load with no data renders `QueryErrorState`, never defaults or an empty list.
- Settings pages render through `SettingsPage` (native sections, draft `SaveBar`).
- iOS sliders are the SwiftUI `Slider` (`slider.ios.tsx`): a JS `PanResponder` can never win against the navigation back swipe or a sheet drag.
- `SwitchRow` toggles from the whole row (an RN `Switch` inside a SwiftUI sheet can't be reached).
- iOS buttons get their disabled look from SwiftUI alone (extra RN opacity makes labels unreadable).
- Every inline SwiftUI `Host` sets `ignoreSafeArea="all"`: otherwise a control laid out near the home indicator or the top bar is shifted by the safe area and overlaps its neighbours.
- `PageHeader` `options` must stay referentially stable (a new object loops `setOptions`).
- Toasts through `useToast` are hidden under an open native sheet: close the sheet first. Reversible actions use an Undo toast; irreversible ones keep their alert.
- `StatGroup`/`StatTile` rendered blank inside the iOS `Sheet` (session summary, Dec 2026): figures in sheets use plain flex rows like `SessionStats`.
- The session recap (flag `sessionRecapStory`) is the full-screen `session-recap` route, never inside a sheet: the session sheet hands it the recap through `openSessionRecapWith` and opens it with `runAfterSheetsDismissed`. It sits in `CameraColorScope`, pauses on hold, screen readers and reduced motion, and screen readers get Previous and Next buttons instead of tap zones.
- Tablets (flag `tabletLayouts`, iPad native since Dec 2026, so iPad support can never be dropped): layout decisions read `useLayoutClass` (`isRegularWidth` from `REGULAR_WIDTH_MIN`, `showsSplitView` from `SPLIT_VIEW_MIN_WIDTH`), never `Platform.isPad`, so iPad Split View and Slide Over get the phone layout. Card grids take their columns from `useAdaptiveColumns` with `key` set to the column count; `Screen` and `PinnedActionsLayout` cap content at `READABLE_CONTENT_MAX_WIDTH` (`fullWidth` opts out); list and detail screens use `SplitView`. Tablets rotate; phones are locked to portrait at startup (`isTabletDevice`, iPhone Info.plist portrait only).
- Bottom sheets go through `Sheet`; iOS can't present a sheet while another animates away (`useQueuedSheetPresentation`). Drawer-like routes are native `formSheet`s (`SHEET_ROUTE_PATTERN`); Android form sheets can't host a pushed page.
- `SheetContent` caps its height above the keyboard (`useKeyboardHeight`), or iOS pushes the top of a tall sheet off screen. Sheets with their own scroll view around inputs use `InputRevealingScrollView`.
- Screens with inputs and a bottom bar use `KeyboardAvoidingScreen`, never a bare `KeyboardAvoidingView`: without the native header's height as offset the save bar stays behind the keyboard.
- iOS form sheets: `sheetOptions` adds `bottom: 0`, sheet screens keep their root `View` `collapsable={false}`, actions go in `PinnedActionsLayout`'s bottom bar, never a `KeyboardAvoidingView` root.
- iOS widgets (`expo-widgets`): the `"widget"` layout runs in the extension and can reference only `@expo/ui` components, modifiers and `PlatformColor`, with pre-translated strings; shared layouts are imported by relative path. Every widget renders through the one `mault-widget-layout.tsx` (switch on `props.kind`), so a new widget is a kind there plus a `createWidget` file and an `app.config.ts` entry. Keep system margins and flexible frames, never fixed heights; fills behind text turn `clear` outside `fullColor` rendering, since tinted Home Screens flatten fill and text to one color.
- iOS widgets get data only from the app (the extension never fetches): `useHomeWidgetSync` pushes while the app runs and once more as it goes to the background, and the `expo-background-task` task (`background-widget-refresh.ios.ts`, a `BGProcessingTask` the system schedules, 15 minutes at the soonest) refreshes them while it is closed through shared `buildHomeWidgetSnapshots`. The background task has no stream, so it never writes the scanner widget (`liveScanners: null`). Card showcase uses the `normal` image (`WidgetCard.largeImageUri`); every other widget image is the `small` one. Widget names in code are the ones first released (`TopCards` is Price movers, `CardOfTheDay` Card showcase, `Notifications` To do, `PriceUpdates` Shop): renaming one removes it from people's Home Screens. Shop and To do read the business overview, `null` when Buy and sell isn't available.
- The Cards scanned widget (`ScanTotal`) shows the organization's `scansAllTime` through shared `formatFiveDigitCount`: at most five digits, rounded down so it never shows a total not yet reached.
- The scanning Live Activity is a single one: pressing play reuses the running one (`getInstances`, also after an app restart) and only starts one when none is left, card updates never start one (it may have been swiped away), and it ends with `"immediate"`, since `"default"` leaves ended ones on the Lock Screen for hours.
- Live Activity layouts never read `environment.colorScheme` (expo-widgets reads it outside a view, so it is always `light`) and never set `activityBackgroundTint`: the banner keeps the system background with hierarchical foreground styles. Fixed colors are only for the Dynamic Island, which is always black.

Camera and inference:

- Camera screens mount the `Camera` only through `useCameraMountReady` and unmount on blur: tearing a session down mid-configuration crashes natively. Keep `patches/react-native-vision-camera@5.2.3.patch` (upstream PR #4215) until a release includes it.
- Captured photos go through `resizeAsync` before reading pixels (iOS orientation).
- Every `Camera` sets `orientationSource="interface"`: the default follows the accelerometer, so frames turn 90° from the portrait-locked preview when the phone tilts over a table.
- Live frames go through `useLiveFrameSource` (`takeSnapshot()` throws on iOS). Torch through `useCameraTorch` (re-applied on `onStarted`).
- ONNX runs on the CPU provider only so embeddings match web and server.
- iOS takes ONNX Runtime from our own mirror (`plugins/onnxruntime-c-mirror.json`); to change versions run `node scripts/mirror-onnxruntime-ios.mjs <version>`.

Sign-in:

- People stay signed in until they sign out: the app ends a session only when the auth server confirms it is gone (never on a 403, a failed request or an API 401 alone), and retries keychain reads that fail while the phone is locked (background launches). Each signed-in launch calls `POST /me/app-session`, which extends that one session to `APP_SESSION_LIFETIME_YEARS` (`AuthProvider.keepAppSessionSignedIn`); never extend web sessions that way, since their cookie is only renewed when the auth server renews the session.
- Expo social sign-in relies on nginx redirects to `MOBILE_SOCIAL_SIGN_IN_APP_CALLBACK_URL` (hardcoded in `nginx.conf`, keep in step); it must be a server redirect (Android Custom Tabs).
