---
paths:
  - "firmware/**"
  - "packages/**/*serial*"
  - "packages/**/*firmware*"
  - "packages/**/*firmware*/**"
  - "packages/**/*flasher*"
  - "packages/**/*sorter*"
  - "packages/**/*sorter*/**"
  - "packages/**/*feeder*"
  - "packages/**/*feeder*/**"
  - "packages/**/calibration/**"
  - "packages/**/*led-rule*"
  - "packages/**/*led-rule*/**"
  - "packages/**/*sound*"
  - "packages/**/*sound*/**"
  - "packages/**/*device*"
  - "packages/**/*device*/**"
---

# Firmware and serial

Protocol: `firmware/PROTOCOL.md`. Firmware has no bins; the app maps bin -> (module, direction).

Sketch:

- One command at a time; every blocking wait goes through `waitMs()`; pusher moves through `setServoPosition()`, whose `false` (every retry failed) a command reports as `servo_write_failed`.
- Previews (`feederValue`, raw `channel`) go through `startPreview()` so they stop after `PREVIEW_MAX_MS` or when their transport drops. LED frames go out through `ledsPushFrame()` (current cap).
- `handleCommand` parses its line as `const char*` and prints replies directly.
- New `ModuleConfig`/`FeederConfig` fields go in `MODULE_FIELDS`/`FEEDER_FIELDS`; changing `ModuleConfig` needs an EEPROM layout migration.
- A function whose signature uses a sketch-defined struct needs a manual prototype right after the struct.
- Never start Wi-Fi from `setup()`.

App side:

- Reply matching (by `seq`), the busy guard and the route queue live in shared `SerialSession` (web `use-serial`, mobile `SorterLink`): send through `sendRequest`/`sendRawCommand`. Both `CloudTransport`s extend `SorterLinkConnection`.
- Route and feed replies go through shared `classifyRouteReply`/`classifyFeedReply`; never re-implement the reply ladder per app.
- `{"stop": true}` is the only command accepted mid-command: send it through `SerialSession.sendEmergencyStop` and treat `{"error":"stopped"}` as a terminal stop, never a routing or feed failure.
- `POST /machines/:id/commands` relays to the station tab unless the Pi host runs in process, so a remote stop is never a safety stop.
- Feeds go through shared `feedWithRetries`, which resends only on a timeout, never on an empty hopper.
- Firmware `route` feeds first when module 1 reads empty, so scan routes pass `requireLoadedCard` or they sort an unscanned card.
- A `feedNext` route feeds only after the routed card reaches its target (feeding while it fell jammed it between modules 1 and 2). Routes to module 1 never pipeline (`routeAllowsPipelinedFeed`).
- Overlapping routes (flag `overlappingRoutes`, `devices.overlapping_routes`, "Ludicrous speed" in copy, switching it on asks for confirmation, firmware 2.17.0+): `firmware/main/overlap.ino` feeds once module 1 is clear and a lower sensor saw the card, and pushes from `tickOverlappedRoutes()` in `waitMs()`. A route starts only when its whole path is free, and the `fed` event waits for the landing, so a jam never has a card released above it. `SerialSession.sendRoute` allows the next route on the `fed` event (`routeOptionsForFirmware`); the Pi controller and Pi host still run one route at a time.
- `feeder` succeeds at once while a card sits in module 1, so feeds after a routed card go through `feedNextCardAfterRoutedCard`.
- LED strips (flag `sorterLeds`) are lit only while a scan runs, at `devices.led_brightness`: switch them through shared `applySorterLedState`/`sorterLedCommands` (web `SorterLedSync`, Expo `useSorterLedSync`, Pi session loop), never per-app `setLed` calls; a failed apply is retried after `SORTER_LED_RETRY_AFTER_FAILURE_MS` while that state is still wanted, never dropped. The LED foil check waits for an idle link (`FOIL_LIGHTING_IDLE_WAIT_MAX_MS`) rather than skipping the check. LED rules (`led_rules`, flag `ledRules`) are step sequences (chosen pixels, color, effect, duration) played by firmware `ledEffect` only (`playSorterLedFlash`, 2.15.0+, no app-timed fallback), so a flash never holds the serial link; steps travel hex-packed (`ledEffectStepsHex`) to fit `MAX_CMD_LEN`, and `setLed` during an effect only changes what shows after it. Sound rules live in `led_rules` too (`sound_clip_id`, empty `steps`, migration 0289; `sound_rules` is no longer read): lights and sound each come from the first matching enabled rule that has them (shared `selectCardLedRule`/`selectCardRuleSound`), `/led-rules` returns sound rows and `soundClipGuid` only with `sounds=1` while flag `soundAndLightRules` is on, and the old `/sounds/rules` routes keep working over the same rows.
- Minimum-firmware features go in `FIRMWARE_FEATURE_MIN_VERSIONS` with a gate and a fallback; Pi controller versions in `PI_CONTROLLER_VERSIONS` (unknown `pi-` versions support nothing).
- Pusher directions are mirrored (`"left"` lands right): render through `BIN_SLOTS_PHYSICAL_ORDER`, never change routes to fix the display.
- Changing `BIN_HEIGHT_PRESETS` needs a data migration. The 3D model maps raw pulses (never percentages) to degrees.
- Serial controls require `useSerial().isReady`; hardware-editing pages use `SessionLock`. `requestPort`/`requestDevice` must be the first await in the click handler.

Boards and Wi-Fi:

- ESP32-S3 boards reboot when a USB port opens and their boot banner can answer the first `getStatus`, so identify asks again. Opening one mid-reboot (a refresh closes the old page's port) can hang the whole browser on Windows, so web auto-connect waits `AUTO_CONNECT_PAGE_LOAD_DELAY_MS` on load and gives up on a port after `AUTO_CONNECT_MAX_ATTEMPTS_PER_PORT` tries a minute; `SerialTransport.close()` releases the read lock first, or `port.close()` fails and the port stays open. Builds pin `FlashMode=dio`, `PartitionScheme=min_spiffs`; `esp32-flasher.ts` writes around NVS, never whole at 0, checks the download against a `.json` manifest next to it when one exists, and `flashEsp32` reconnects afterwards to read the new version (the replug message is the fallback).
- Wi-Fi remote: the relay is in process, so board and browser must reach the same server process. Wi-Fi is configured only over USB/BLE (BLE only in the first 10 minutes after boot once a network is saved, 2.18.0+); never stream firmware through `cloud`. Gate on `useSerial().hasWifi`, not board type.
- Wi-Fi updates (flag `sorterWifiUpdates`, ESP32 2.18.0+, `ota_esp32.ino`): the app sends `otaUpdate` with shared `sorterWifiUpdateUrl` and the board downloads from its own linked server host, restarts only when idle, and rolls back after repeated abnormal resets. Board health comes from `getHealth`, never `getStatus` (flag `sorterHealthDetails`, shared `statusDiagnostics`/`statusWifiUpdate`): Bluetooth and Wi-Fi cut lines over `MAX_REPLY_LEN`, and a cut `getStatus` loses the board id.
- Uno R4 WiFi: Wi-Fi and BLE share the co-processor, one per boot; no joins or TLS handshakes while a command runs.
