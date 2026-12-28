# @magic-vault/mobile

Native iOS and Android app (Expo SDK 58, React Native 0.88, Expo Router). It scans cards with the phone camera, drives a sorter over Bluetooth, and browses collections, stats and live sessions.

## What it does

- **Collections, stats, live monitor**: the same `/api/*` endpoints and SSE stream as the web app.
- **Sorter over Bluetooth**: ESP32-S3 and Uno R4 WiFi boards over the Nordic UART service (`firmware/PROTOCOL.md`, "BLE transport"). The Uno R4 Minima is USB only, and iOS can't talk USB serial, so it stays desktop only.
- **On-device scanning**: corner detector and Milo embedder through `onnxruntime-react-native`, using the same pinned weights, preprocessing and matching flow as the web scanner (`shared/src/vision.ts`). Feed, capture, identify, route and save run in `features/scanner/api/use-scan-session.ts`.

Not on the phone yet: firmware flashing, calibration history and import/export, bin/preset editing, repack and auto-assign presets, card corrections, billing and firmware flashing. Use the web app for these.

## Requirements

- An Apple Developer account and a physical iPhone. The simulator has no Bluetooth or camera.
- [EAS CLI](https://docs.expo.dev/eas/) (`npm i -g eas-cli`). iOS builds run in the EAS cloud, so a Mac isn't needed.
- Expo Go can't run this app (it uses native modules). Install a development build instead.

## Your own server

The store app only works with mault.xyz and has no address setting. To use the app with your own server, build it yourself with the variables below, your own bundle ID and your own EAS project.

## Configuration

`app.config.ts` reads the root `.env` (when present), then these overrides:

| Variable | Default | Notes |
| --- | --- | --- |
| `MOBILE_API_URL` | `https://mault.xyz` | Origin that serves `/api/*`. For a local server, use `http://<LAN-IP>:5173` with `pnpm --filter @magic-vault/web dev -- --host`. |
| `MOBILE_WEB_URL` | `https://mault.xyz` | Sent as `Origin` to Neon Auth (must be a trusted origin), and used for the sign-up link. |
| `MOBILE_SHORT_LINK_URL` | | The shortener's domains, separated by commas (the server's `SHORT_LINK_BASE_URL`), fallback for the scan tab's QR recognition when the API's `/public/version` can't be read (the app prefers the server's value). Unset when short links are off. |
| `MOBILE_AUTH_PROVIDER` | `AUTH_PROVIDER`, else `neon` | `neon` or `local`. |
| `MOBILE_MAULT_HOSTING` | `MAULT_HOSTING`, else from the auth provider | `self` for your own server (hides linked Pis, match validation and the self-hosted leaderboard toggle, and shows stats sync to mault.xyz), `hosted` for mault.xyz. Unset means `hosted` with `neon`, `self` with `local`. |
| `MOBILE_NEON_AUTH_URL` | `VITE_NEON_AUTH_URL` | Neon Auth base URL. |
| `MOBILE_IOS_BUNDLE_ID` | | Required to build. No default is committed, so forks can't collide with the published app; pick your own reverse-domain ID. |
| `MOBILE_ANDROID_PACKAGE` | | Required to build. Same rule as the iOS bundle ID. |
| `EAS_PROJECT_ID` | | Required for EAS builds; no default is committed. Copy it from expo.dev (project > Project ID) into the root `.env`. |

On EAS, set these as EAS environment variables, because the root `.env` isn't uploaded. `EAS_PROJECT_ID` is needed in both places: EAS CLI needs it on the machine running `eas build` before it can fetch EAS variables (the root `.env` locally, the `EAS_PROJECT_ID` GitHub environment variable in `mobile-release.yml`), and the build server needs it as an EAS variable too, because it evaluates `app.config.ts` again and push notifications read the project ID from the built app. Without the EAS variable, turning on push notifications fails with "Push notifications need an EAS project id."

## Running it

```bash
pnpm install
cd packages/mobile
cp eas.example.json eas.json               # once, eas.json is gitignored
eas init                                   # once, links the EAS project
pnpm build:ios:dev                         # development build, install it from the link EAS prints
pnpm start                                 # Metro for the dev build
```

Release builds: `pnpm build:ios:preview` (ad hoc install on registered devices) and `pnpm build:ios:prod` followed by `pnpm submit:ios`. `eas.json` holds your own store details (`submit.production.ios`: `appleId`, `ascAppId`, `appleTeamId`) and is never committed, so forks can't submit to the published apps; `mobile-release.yml` builds from `eas.example.json`; on master it also submits the iOS build to App Store Connect (TestFlight), filling `submit.production.ios` from the production environment `APPLE_ASC_APP_ID` (required, variable or secret) and `APPLE_TEAM_ID`, and authenticating with the App Store Connect API key stored in the project's EAS credentials (or the `ASC_API_KEY_P8`, `ASC_API_KEY_ID`, `ASC_API_KEY_ISSUER_ID` secrets). The `platform` input picks `all` (default), `ios` or `android`. The pipeline only builds Android (an `.aab` on master, an installable APK on dev) and never submits it to Google Play. Submit with `pnpm submit:android` / `pnpm submit:ios` (latest production build); Android reads the Play service account key from the gitignored `google-service-account.json` next to `eas.json`.

Without an Apple Developer Program membership, `pnpm build:ios:sim` makes an iOS Simulator build (no signing, no Apple account). Drag the downloaded `.app` onto a simulator on a Mac, or run `eas build:run -p ios --latest`. The simulator has no camera or Bluetooth, so scanning and sorter connections can't be tested there.

Local builds (`pnpm ios`) reuse an existing `ios/` folder, so after a native change in `app.config.ts` (plugins, widgets, permissions) regenerate it with `npx expo prebuild -p ios --clean` first, or new targets such as the widget extension are missing.

## Testing on Android (no Apple account needed)

Android builds need no paid account and run on Windows.

- **Emulator:** install Android Studio, create a device (Play Store image, x86_64), and under its camera settings set the back camera to `Webcam0`. Then either `pnpm android` (local build, needs the Android SDK and JDK 17) or `pnpm build:android:dev` (EAS cloud build, free tier) and drag the APK onto the emulator. Run `pnpm start` for Metro.
- **What works in the emulator:** sign-in, collections, stats, live monitor, and the full scan pipeline through "Scan one" with a card held up to your webcam. Bluetooth isn't available, so the Sorter tab and auto-feed can't be tested there.
- **Physical Android phone:** install the same APK (allow installs from unknown sources) to test the sorter over Bluetooth too. Over USB (USB debugging on), set `MOBILE_API_URL=http://localhost:5173` and run `pnpm start:usb` instead of `pnpm start`: it forwards ports 8081 and 5173 with `adb reverse` and points the dev client at `127.0.0.1`, so Windows Firewall and Wi-Fi don't matter. Run the web dev server with `--host` (`pnpm --filter @magic-vault/web dev --host`); Expo's `--localhost` flag binds IPv6 only and breaks the forward.

The first scan downloads the two ONNX models from Hugging Face (pinned by revision and SHA-256) and caches them in the app's documents directory.
