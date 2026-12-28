# Sorting Machine Communication Protocol

This documents the serial wire protocol implemented by the sorting
machine's firmware (`main/main.ino`), running on an Arduino Uno R4
(the current build docs/BOM target) or an ESP32 (see the
`ARDUINO_ARCH_ESP32` pin block in `main.ino`). Any client that can open
a serial connection to the device can drive it by following this spec
— it does not assume any particular host language or application.

## Transport

- **9600 baud**. Uno R4 uses native USB CDC serial; most ESP32
  boards instead go through a UART-to-USB bridge chip, which looks
  identical to a client opening the port but does **not** share the
  Uno's reconnect-without-reset behavior described below — a host
  closing and reopening the port on one of those boards does reset the
  sketch (same as a classic Uno), so `{"getStatus": true}` still works
  either way but isn't the only source of a fresh ready/version line.
- ESP32-S2/S3 boards have their own native USB (no bridge chip). They
  must be built with **"USB Mode: Hardware CDC and JTAG"** and **"USB CDC
  On Boot: Enabled"** (`USBMode=hwcdc,CDCOnBoot=cdc` on the arduino-cli
  FQBN - see `firmware-release.yml`), and the client must be plugged into
  the chip's native USB port rather than a secondary UART-only port some
  of these boards also expose. This firmware used to instead own a
  manually-created `USBCDC`/USB-OTG connection so the device could report
  a custom "Mault Card Sorter" name, but that mode's software
  bootloader-reset handshake hits an unresolved upstream bug when
  connected directly to a PC (github.com/espressif/arduino-esp32#10204),
  which made this app's in-browser flashing (`use-serial.tsx`'s
  `flashEsp32`) unreliable. Hardware CDC/JTAG mode's reset handshake
  doesn't hit that bug, at the cost of the device enumerating under a
  fixed Espressif name/VID/PID instead of a custom one. Classic ESP32
  (WROOM/WROVER) has no native USB at all, so its bridge chip's fixed
  descriptor is what shows up instead - not something this firmware can
  change.
- **Framing:** one JSON object per line, terminated by `\n` (`\r` is
  also accepted as a line terminator). Every request produces exactly
  **one** JSON-line response, in the order it was sent.
- **Request sequence numbers (firmware 2.7.0+).** A command may carry
  `"seq": N` (an unsigned 32-bit integer, any position in the object). Every
  line written in response to it then starts with the same `"seq":N`, e.g.
  `{"seq":42,"route":{...}}` → `{"seq":42,"status":"routed",...}`. This
  includes `busy` rejections and the `fed` event emitted during that route.
  A client should match replies to requests by `seq` and drop any reply
  whose `seq` it isn't waiting for (a reply that arrives after its request
  timed out). Lines with no `seq` are the boot banner, unsolicited `jam`
  alerts, `command too long`, and `invalid JSON` (the device couldn't read a
  `seq` from those). Older firmware ignores `seq` and never echoes it, so a
  client can always send it and fall back to positional matching (send one
  command, read one response line) until it first sees a tagged reply.
- **One command at a time, across every transport.** While a command is
  executing (a `route` can take several seconds), the device keeps reading
  input and answers any new line immediately with
  `{"error":"busy","reason":"another command is in progress"}`, without
  running it. That rejection arrives **before** the in-progress command's own
  response. Without `seq`, a client that sent a second command while waiting
  on a first must match the `busy` reply to the second one, not the first;
  with `seq` the rejection carries the rejected command's number. Nothing is
  queued: resend once the first response has arrived. `stop` (firmware
  2.13.2+) is the only command that runs while another is in progress; see
  `stop` below. One exception: on the
  Uno R4 WiFi (ArduinoBLE backend), BLE input can't be read while a
  BLE-originated command is running, so a BLE line sent during a BLE command
  is only read (and then run normally) once that command finishes.
- A line longer than 255 characters is discarded and answered with
  `{"error":"command too long"}`.
- Malformed JSON gets `{"error":"invalid JSON","reason":"...","length":N,"received":"<escaped input>"}`.
- An unrecognized (but validly-parsed) command gets `{"error":"unknown command"}`.
- On power-up the device prints
  `{"status":"ready","version":"1.0.2","board":"esp32","id":"A1B2C3"}`
  unprompted, before any command is sent. `board` is `"esp32"` or `"uno_r4"`
  - the app uses it to decide whether the device can be reflashed from the
  browser (ESP32 only) or needs a link to the GitHub repo instead. `id` is
  a short (6 hex character) identifier for this specific physical board -
  the same value over Serial or BLE, and stable across power cycles and
  re-flashes, so a client can key a saved configuration to the board it's
  actually talking to. Sourced from whatever's factory-unique on the board
  (its Wi-Fi/BT MAC on ESP32 and the Uno R4 WiFi - see BLE transport below),
  falling back to a random value generated once and persisted to EEPROM on
  the Uno R4 Minima, which has no radio at all to read an address from.
- One other message is **unsolicited** and can arrive at any time
  between command/response pairs: `{"error":"jam","module":N}`, pushed
  if module *N*'s IR sensor sees a card continuously for 20 seconds
  with no servo activity (firmware 2.2.1+: the clock restarts on any
  servo move, so back-to-back cards fed in during a `feedNext` route never
  add up to a false jam; older firmware timed from when the sensor was
  last seen empty). A client should watch for this
  independently of whatever response it's waiting on. This check is
  purely informational - it doesn't move any servos, since nothing is
  actively trying to sort that card. Paddle-flap recovery only happens
  inline during an active `route`, on a card that fails to advance to
  the next module in time (see `route` below).
- A `route` sent with `"feedNext": true` (firmware 2.1.0+) also emits one
  `{"event":"fed",...}` line **before** its own response (see `route`
  below). A `route` sent with `"announceClear": true` (firmware 2.16.0+)
  can likewise emit `{"event":"moduleOneClear"}` before its response.
  Any line carrying an `event` key is never a command's
  response, so a client correlating responses positionally must skip it.

- Every build runs a watchdog: the Uno R4's hardware WDT (about 4s) and,
  from 2.7.0, the ESP32 task watchdog on the loop task (5s, the core's
  prebuilt setting). If the board ever hangs mid-command (typically a
  supply dip from servos wedging the MCU or its I2C bus), it reboots
  instead of going silent: the pending command
  never gets a response, USB/BLE drops, and the boot banner is sent again
  once a client reconnects. From 2.5.0 the device reloads its stored
  calibration (`storeConfig`) on boot, but anything only sent with
  `setConfig`/`setFeederConfig`/`setChannelOffset` and never stored is back
  to defaults, so a client should run the same sync as on a fresh connect.
  On a board whose port survives the reset (an ESP32 on its USB-to-UART
  bridge port), the link doesn't drop: the boot banner just arrives
  unprompted, with no `seq`, while the client still thinks it's connected.
  A client that has seen tagged replies on that connection should treat an
  untagged `{"status":"ready",...}` line as a reset: fail every pending
  request and redo the connect sync. From 2.8.0 `getStatus` also reports
  `uptimeMs`, so a client polling it can spot a reset whose banner it
  missed (the uptime goes down).

## BLE transport

ESP32-S3 and Uno R4 WiFi builds also advertise a BLE peripheral, so a client
can drive the device wirelessly instead of over USB - Uno R4 Minima has no
BLE hardware and is Serial-only. This carries the **exact same** line-
delimited JSON protocol documented below; only how bytes get to/from the
device differs. `main.ino`'s two backends (`ble_arduinoble.ino` for the Uno
R4 WiFi, `ble_esp32.ino` for the ESP32-S3) implement this identically from a
protocol standpoint.

- **Service:** the well-known Nordic UART Service (NUS) UUIDs, reused rather
  than inventing custom ones so generic BLE terminal apps (nRF Connect, etc.)
  can talk to the device for debugging without any app-specific tooling.
  - Service: `6E400001-B5A3-F393-E0A9-E50E24DCCA9E`
  - RX characteristic (write / write-without-response — commands in):
    `6E400002-B5A3-F393-E0A9-E50E24DCCA9E`
  - TX characteristic (notify — responses and unsolicited messages out):
    `6E400003-B5A3-F393-E0A9-E50E24DCCA9E`
- **Framing:** identical to Serial — one JSON object per line, `\n`-
  terminated. A single command or response line is **not** guaranteed to
  arrive in one BLE write/notify packet: both directions get chunked to the
  connection's negotiated MTU, so a client must reassemble by simply
  appending received bytes to a buffer and splitting on `\n`, exactly as it
  already does for Serial's byte stream. From 2.7.0 the ESP32-S3 accepts an
  MTU up to 517, sends each line (with its `\n`) in `MTU - 3` byte notifies,
  usually one per line, and reports the negotiated MTU as `bleMtu` in
  `getStatus` while a central is connected, so a client can size its own
  writes to `bleMtu - 3` instead of 20. It also asks the central for a 7.5
  to 30 ms connection interval on connect; a central may refuse, which
  leaves its default. The Uno R4 WiFi (ArduinoBLE) stays at the default
  23-byte MTU, so it chunks at 20 bytes and reports no `bleMtu`.
- **Response routing:** a command's response is sent back only on the
  transport it arrived on — if both Serial and BLE are connected at once,
  each keeps its own independent request/response correlation (the protocol
  is matched by `seq` on 2.7.0+, or positionally before that, see Transport
  above). The boot banner
  and the unsolicited `{"error":"jam",...}` message are the exception: they
  broadcast to every currently-connected transport, not just one.
- **Reliability:** BLE notifications aren't guaranteed delivery. A dropped
  chunk mid-line corrupts that one response; a client's existing timeout-
  based recovery (waiting for a response line, per the framing note above)
  handles this as a failed/garbled response, but there's no automatic retry
  of the specific request. This matches how generic BLE UART bridges behave.
  With `seq` (2.7.0+) a lost reply only fails its own request; without it,
  a client matching positionally can end up one reply behind.
- **Power-only operation:** BLE works with no USB host at all (e.g. only
  VIN powered). On boot the firmware waits at most 1.5s for a USB serial
  host before starting BLE, and on ESP32-S3 Hardware CDC builds USB writes
  never block when no host is attached. Without a USB host the boot banner
  only goes out over BLE once a central connects, so a client should send
  `{"getStatus": true}` after connecting.
- **Advertised name:** the name saved with `setName` (2.14.0+), else
  `"Mault Sorter XXXXXX"`, where `XXXXXX` is the same
  `id` reported in `getStatus`/the boot banner (see Transport above) - on
  these two boards, sourced from the BLE MAC (`BLE.address()` on the Uno R4
  WiFi's ArduinoBLE backend, `esp_read_mac(..., ESP_MAC_WIFI_STA)` on the
  ESP32-S3 Bluedroid backend, read before BLE even advertises). This exists
  so multiple physical units show up as distinct entries in a phone/OS
  Bluetooth picker before a client ever connects to one. The advertisement
  carries the flags and the NUS service; the complete name is in the scan
  response, and the GAP device name matches it.

## Wi-Fi transport (ESP32 firmware 2.10.0+, Uno R4 WiFi from the first firmware release after 2.10.1)

ESP32 and Uno R4 WiFi builds can also join the user's Wi-Fi network and hold an
outbound WebSocket to the app's server, which relays it to a browser
anywhere. The sorter never accepts inbound connections, so it works behind
any home router without port forwarding. It carries the **exact same**
line-delimited JSON protocol as Serial and BLE: received lines go through
the same command dispatcher, and replies go back only on the transport the
command arrived on.

- **Setup:** over Serial or BLE, send `setWifi` (network) and `setCloud`
  (server URL plus a per-device token issued by the server), see Commands
  below. Both persist (NVS on ESP32, EEPROM on the Uno R4 WiFi) and survive
  reboots and reflashes; `clearWifi` forgets them.
- **Handshake:** the sorter opens `ws://` or `wss://` to the `setCloud` URL
  (`/sorter-link/device` on the API) with these headers:
  - `Authorization: Bearer <token>`
  - `X-Sorter-Id: <id>` (the same `id` as `getStatus`)
  - `X-Sorter-Firmware: <version>`

  `wss://` verifies the server against the ESP-IDF root CA bundle (on the
  Uno R4 WiFi, its co-processor's built-in root bundle). A `401`,
  `403` or `404` reply marks the link `rejected` and the sorter retries only
  every 5 minutes; any other failure retries with backoff from 1 s up to
  30 s.
- **Framing:** each WebSocket text message carries one or more whole
  `
`-terminated lines in either direction. Frames are at most 1024 bytes.
- **Keepalive:** the server pings every 20 s. The sorter answers pings and
  drops the link after 60 s without receiving anything.
- **Server relay:** the server forwards the sorter's lines to at most one
  browser at a time (`/sorter-link/client`). Before relaying, it sends the
  browser `{"sorterLink":"ready","firmware":"2.10.0"}`. It closes the browser
  socket with code `4404` when the sorter is offline or drops, and `4409`
  when another browser already holds the sorter. Rotating or revoking the
  token closes the sorter's socket with `4401`.
- **Concurrency:** on ESP32 all networking runs in its own FreeRTOS task on
  the core the Arduino loop doesn't use, so TLS handshakes never stretch
  servo timings. The Uno R4 WiFi has one core, so networking runs from the
  loop: while a command runs it only services an already-open socket, and
  joins and TLS handshakes wait until the sorter is idle.
- **Uno R4 WiFi radio sharing:** Wi-Fi and BLE share the board's ESP32-S3
  co-processor, so each boot uses one of them: a board with a saved network
  joins Wi-Fi and reports `"ble":"off"`, any other board advertises over
  BLE. A `setWifi` on a board without a saved network, and a `clearWifi` on
  one with a network, reply `{"status":"ok","restarting":true}` and restart
  the board about 300 ms later to switch modes. Over BLE that ends the
  connection.
- **Power safety:** joining Wi-Fi draws 300 to 500 mA spikes. The radio
  waits 2 s after boot so it doesn't start alongside the boot-time servo
  moves and BLE, transmits at 15 dBm, and after 2 brownout resets in a row
  stays off (`"wifi":"paused"`) so Serial and BLE remain usable. It resumes
  after a power cycle or the next `setWifi`/`setCloud`/`clearWifi`. 60 s of
  uptime clears the brownout count. The Uno R4 WiFi also waits 2 s after boot
  but has no brownout pause.
- **Brownout boot guard (ESP32):** after the same 2 brownout resets in a row,
  boot cuts every servo signal and stops the feeder instead of driving the
  servos to neutral, so a stalled servo or weak supply can't hold the board in
  a reset loop. The PCA9685 can keep driving a servo through an MCU reset,
  which is why the signals are cut rather than the move skipped. The next
  command that moves a servo (such as `neutral`) powers it again. `clearDevice`
  opens the bottom trapdoors one at a time, `SERVO_STAGGER_MS` apart, instead of
  all at once.

## Hardware model

- A **module** is one physical sorting stage: three positional SG90
  servos (`bottom` = trapdoor, `paddle` = gate, `pusher` = arm) plus its
  own IR sensor, occupying 3 consecutive channels on the onboard PCA9685
  servo driver (module *N* → channels `(N-1)*3 .. (N-1)*3+2`, shifted by
  the active channel offset).
- The **feeder** is a separate continuous-rotation servo on the channel
  right after the last addressable module, plus its own hopper IR sensor
  (separate from any module's IR) that reports whether cards remain in
  the stack.
- The channel offset (set via `setChannelOffset`) is `0` ("standard",
  up to 5 modules) or `4` ("legacy", up to 3 modules — channels 0-3 are
  reserved for older status LEDs on that layout).
- Firmware 2.15.0+ (Pi controller pi-0.4.0) also drives an optional second
  PCA9685 at I2C address `0x41` (A0 jumper bridged). It adds 5 modules,
  numbered after the first board's (6-10 on the standard layout, 4-8 on
  legacy), on its channels 0-14, which the protocol numbers 16-30. The
  feeder stays on the first board. The second board is probed at boot and
  on every `getStatus` and `test`, so its modules are only addressable
  while it answers. Extra module IR pins: Uno R4 8-12, ESP32-S3 17, 18,
  21, 10, 11, classic ESP32 32, 33, 4, 13, 15, Raspberry Pi GPIO 5, 6, 13,
  19, 26 (the Orange Pi Zero 4 stays at 5 modules). It must be set once
  per connection, before any other command, because it determines how
  many modules exist and therefore which module numbers are valid.
- The firmware has no concept of a "bin" — only modules and directions.
  A client that wants bin-style routing (mapping arbitrary logical bins
  to physical outputs) needs to keep that mapping on its own side and
  translate it to a `route` command.

## Recommended connection sequence

1. Open the serial port at 9600 baud.
2. Send `{"getStatus": true}` and read the response to confirm the
   device is alive and check its firmware `version`. Also useful after
   reopening a port without a physical power cycle: on native-USB boards
   (Uno R4) the sketch doesn't reset and won't print a fresh boot
   message on its own, so this is the only way to get one; on
   UART-bridge boards (most ESP32s) reopening does reset the sketch and
   print one unprompted, but sending this is still harmless and confirms
   the version either way.
3. Send `{"setChannelOffset": 0}` or `{"setChannelOffset": 4}` depending
   on which physical layout the machine uses.
4. Optionally push any calibration you want to (re)apply via `setConfig`
   / `setFeederConfig`. Before 2.5.0 the device only remembered
   calibration for as long as it stayed powered, so a client had to
   restore it after every reset. From 2.5.0 the device loads its stored
   calibration (`storeConfig`) on boot, so a client can read it with
   `getStoredConfig` and only push when it differs.
5. Optionally run `{"test": true}` to sanity-check every servo before
   normal operation.

## Commands

All requests are single-line JSON objects, keyed on which top-level
field is present.

### `getStatus`
```json
{"getStatus": true}
```
→ `{"status":"ready","version":"1.0.2","board":"esp32","id":"A1B2C3"}`

Firmware 2.15.0+ (Pi controller pi-0.4.0) adds `"servoDrivers"` (`1`, or
`2` while a second PCA9685 answers at `0x41`) and `"maxModules"` (how many
modules are addressable with the current channel offset and drivers) to
the boot banner and the `getStatus` reply.

Firmware 2.2.2+ adds `"ble"` to this line and to the boot banner:
`"advertising"` (BLE is up and discoverable), `"connected"` (a central is
connected, so the device isn't advertising, since ArduinoBLE and this
firmware's Bluedroid backend accept one connection at a time),
`"unavailable"` (the BLE stack failed to start, e.g. the Uno R4 WiFi's
co-processor didn't answer `BLE.begin()` after 5 attempts; the device keeps
working over Serial), `"off"` (an Uno R4 WiFi whose radio is on Wi-Fi this
boot, see the Wi-Fi transport), or `"none"` (a board with no BLE hardware, such as the
Uno R4 Minima).

Firmware 2.7.0+ on the ESP32-S3 also adds `"bleMtu": N` to the `getStatus`
reply (not the boot banner) while a central is connected: the negotiated
ATT MTU, so a BLE client can write up to `N - 3` bytes per packet.

Firmware 2.8.0+ adds `"resetReason"` to both the boot banner and the
`getStatus` reply: why the board last started. One of `"power_on"`,
`"external"` (reset pin or button), `"software"` (a firmware restart, or a
flash or upload), `"watchdog"` (the board hung and the watchdog rebooted it),
`"brownout"` (supply voltage dipped, usually servo current on a weak supply),
`"panic"` (ESP32 crash), `"usb"` (ESP32 USB/JTAG reset, e.g. opening the
native USB port), `"other"` or `"unknown"`. The Uno R4 only reports
`"brownout"` when a voltage monitor reset is enabled. `getStatus` (not the
banner) also reports `"uptimeMs"`, milliseconds since boot (wraps after
about 49 days).

The first firmware release after 2.13.2 adds `"servoWriteFailures"` to the
`getStatus` reply (not the banner): how many PCA9685 I2C writes have failed
since boot. Each failed write is retried (twice straight away, then with a
driver restart), so a growing count means a noisy or marginal I2C bus or
servo supply even when nothing visibly went wrong.

Firmware 2.9.0+ adds `"servoDriver"` to both the boot banner and the
`getStatus` reply: `"ok"` if the PCA9685 acknowledges its I2C address
(`0x40`), `"missing"` if it doesn't even after an I2C restart (unplugged,
unpowered logic side, or miswired SDA/SCL). It only checks the logic side: a
driver whose V+ servo supply is missing still reports `"ok"`.

Firmware 2.10.0+ on ESP32 (and the first firmware release after 2.10.1 on the Uno R4 WiFi) adds `"wifi"` (`"unconfigured"`, `"connecting"`,
`"connected"` or `"paused"`) and `"cloud"` (`"unconfigured"`, `"offline"`,
`"connecting"`, `"connected"` or `"rejected"`) to the `getStatus` reply. See
`getWifi` for details. The app treats the presence of `"wifi"` as the board
supporting Wi-Fi remote access.

Firmware 2.14.0+ adds `"name"` to both the boot banner and the `getStatus`
reply: the name it advertises over BLE (see `setName`).

ToF-capable firmware adds `"tofMuxes"` and `"tofModules"` to both the boot
banner and the `getStatus` reply:
- `"tofMuxes"`: count of PCA9548A/TCA9548A I2C multiplexers detected on boot
  (`0`, `1`, or `2`, probed across `0x70`-`0x77` after disabling PCA9685
  All-Call at `0x70`).
- `"tofModules"`: count of module slots with an active VL53L0X ToF sensor
  detected behind those multiplexers.

### `setName` (firmware 2.14.0+)
```json
{"setName": "Kitchen sorter"}
```
→ `{"status":"ok","name":"Kitchen sorter"}`

Saves the name the sorter advertises over BLE (NVS on ESP32, EEPROM
elsewhere, kept across reboots and reflashes) and reports it as `"name"`. Up
to 29 bytes of UTF-8 (`{"error":"name must be up to 29 bytes"}` otherwise);
an empty string goes back to `"Mault Sorter XXXXXX"`. Advertising switches to
the new name at once, or after the current BLE central disconnects. Phones
and browsers may show a cached name until they scan again. The app sends it
after connecting and after a rename whenever the device record's name (cut to
29 bytes, without quotes, backslashes or control characters) differs from the
reported one.

### `setChannelOffset`
```json
{"setChannelOffset": 0}
```
`0` = standard layout, `4` = legacy layout. Also resets every servo to
neutral. → `{"status":"ok"}`

Firmware 2.14.1+ refuses an offset outside `0` to `12` with
`{"error":"channel offset must be 0 to 12"}` and changes nothing.

### `test`
```json
{"test": true}
```
Runs a full self-test sequence, one module at a time so only one module's
servos draw current at once: resets all to neutral, then for each module
opens its bottom + paddle → sweeps its pusher left → sweeps it right →
returns it to neutral, then briefly spins the feeder (500ms) → stops it.
Each servo's start is staggered, so the supply never sees every servo
starting together. Takes roughly 2 s per module, so up to about 12 s on a
5-module board. → `{"status":"test_complete"}`

Refuses to run (and reports which module) if any module's gate sensor
already reads a card present, since the sequence sweeps every
trapdoor/paddle/pusher without regard for something already sitting in the
mechanism - clear it first (`clearDevice`) and retry. Doesn't check the
hopper sensor, since cards waiting to be fed are a normal state, not a jam.
→ `{"error":"module 2 sensor is blocked - clear the device before testing","module":2}`

Firmware 2.9.0+ also refuses, before moving anything, if the PCA9685 doesn't
answer on I2C.
→ `{"error":"servo driver not detected - check the PCA9685 I2C wiring and power","servoDriver":"missing"}`

### `neutral`
```json
{"neutral": true}
```
Resets every module's bottom/paddle/pusher to closed/closed/neutral and
stops the feeder. Firmware 2.13.2+ also clears an emergency stop (see
`stop`). → `{"status":"ok"}`

### `stop` (emergency stop, firmware 2.13.2+)
```json
{"stop": true}
```
Cuts the signal on every PCA9685 channel at once (feeder, every module servo
and any raw channel under test) and latches the sorter in a stopped state.
→ `{"status":"stopped"}`

Unlike every other command it is accepted while another command is in
progress, so it interrupts a `route` (or `feeder`, `test`, `clearDevice`...)
mid-move. The interrupted command stops moving at once, prints nothing more
of its own (not even an already earned `routed`) and ends with
`{"error":"stopped"}` tagged with its own `seq`. The `stopped` reply to the
`stop` line itself arrives first. A card being sorted stays wherever it was;
it was not routed.

While latched, commands that move anything (`test`, `clearDevice`,
`retractCard`, `servo`, `channel`, `feeder`, `feederValue`, `route`,
`pushTest`) are refused with `{"error":"stopped"}` without running. Reads,
config writes, `feederStop`, `channelStop` and Wi-Fi commands still run;
`setChannelOffset` changes the layout but skips its neutral move, and `getStatus` adds `"stopped":true`. `neutral` is the reset: it
clears the latch and returns every servo to neutral. A reboot also clears
it. `stop` while already latched cuts the outputs again and replies
`stopped`.

Over BLE on the Uno R4 WiFi, a `stop` sent while a BLE-originated command
runs is only read once that command ends (see Transport), so it can't
interrupt it. Serial and Wi-Fi stops always can.

### `clearDevice`
```json
{"clearDevice": true}
```
Opens **every** module's bottom trapdoor, `SERVO_STAGGER_MS` apart (useful
for flushing a physically stuck card), then resets to neutral.
→ `{"status":"cleared"}`

### `retractCard` (2.11.0+)
```json
{"retractCard": true}
```
Runs the feeder backward with the rollback settings (`reverseSpeed` for
`reverseDuration` ms, see `setFeederConfig`) to pull a partly fed card back
into the hopper. Unlike the automatic rollback it runs whether or not the
hopper sensor sees cards. → `{"status":"retracted"}`, or
`{"error":"rollback_off"}` when `reverseDuration` is `0`. Older firmware
replies `{"error":"unknown command"}`.

### `servo` (manual single-servo move)
```json
{"servo": "bottom", "module": 1, "position": "open"}
```
or, to bypass calibrated positions and drive a raw pulse directly:
```json
{"servo": "bottom", "module": 1, "value": 250}
```
- `servo`: `"bottom" | "paddle" | "pusher"`
- `position`: `"open" | "closed"` (bottom/paddle), `"left" | "neutral" | "right"` (pusher)
- `value`: raw PWM pulse, clamped to `120–490`

→ `{"status":"ok","servo":"bottom","module":1}`, or
`{"error":"servo must be bottom, paddle, or pusher"}` /
`{"error":"invalid position"}` / `{"error":"module must be 1 to N"}`

#### Push safeguard (firmware 2.2.0+, always on since 2.3.0)

A pusher never moves off neutral unless its module's side paddle has been
commanded to its calibrated `paddleOpen` position and has had
that module's `paddleOpenDelay` (300 ms by default, set with `setConfig`
since 2.6.0; a fixed 300 ms before) to get there. The firmware has no paddle position
sensor, so it tracks the last position it commanded: any other paddle
pulse, or the idle servo release, counts as not open.

Since 2.3.0 this is enforced inside the firmware's single servo write path,
so it covers every pusher move (`servo`, `channel` writes that land on a
module's pusher channel, `route`, `pushTest`, the connect `test`) whether or
not a card is on the platform. Instead of refusing, a pusher move with the
paddle not known to be down lowers the paddle itself, waits out the rest of
`paddleOpenDelay`, then moves the pusher, so the command just takes up to
`paddleOpenDelay` ms longer and the paddle is left lowered. Returning a pusher to neutral
never touches the paddle.

Since 2.13.0 a pusher move that stays within 20 pulse units of `pusherNeutral`
and within 50% of the calibrated travel towards that side (`pusherLeft` or
`pusherRight`) is a nudge and doesn't lower the paddle. The boot banner and
`getStatus` report both limits as `"pusherNudgeMaxPulse"` and
`"pusherNudgeMaxTravelPercent"`; the app sizes its nudge from them and doesn't
nudge on firmware that leaves them out. The app uses it to shift a card slightly for its
foil check; a move that small can't reach the paddle. Any larger move still
lowers the paddle first.

2.2.x only applied the check while the module's IR sensor read a card, and
refused the move with
`{"error":"push_blocked","reason":"lower the side paddle before pushing a card","module":N}`
instead of lowering the paddle. 2.3.0+ never sends `push_blocked`; clients
still handle it for older firmware.

### `channel` (raw PCA9685 channel test)
```json
{"channel": 7, "value": 300}
```
Drives PCA9685 channel `channel` (0-15, or 0-31 from 2.15.0 while a second
board answers) at raw pulse `value` directly,
bypassing the module/servo mapping (`getChannel()`) and its module-range
validation entirely — unlike `servo` above, this works on a channel that
isn't wired into any module yet. For verifying a servo/channel works, or
finding which channel a given wire is on, during assembly or troubleshooting.
- `value`: raw PWM pulse, same `120–490` range as `servo`'s `value`
→ `{"status":"ok","channel":7}`, or `{"error":"channel must be 0 to 15"}`

### `channelStop`
```json
{"channelStop": 7}
```
Cuts PWM on a raw channel — needed after testing a continuous-rotation servo
via `channel` above, since (like the feeder) it has no neutral pulse that
stops it on its own. → `{"status":"ok","channel":7}`, or
`{"error":"channel must be 0 to 15"}`

### `setLed` (LED strip, firmware 2.14.0+)
```json
{"setLed": {"strip": 1, "led": 3, "on": true, "red": 255, "green": 0, "blue": 0, "white": 0, "brightness": 128}}
```
One 8-LED RGBW NeoPixel (SK6812) strip on GPIO 14.
- `strip`: 1 (required; 2.14.x firmware also accepted a second strip, 2)
- `led`: 1 to 8; omit it to change every LED on the strip
- `on`, `red`, `green`, `blue`, `white` and `brightness` (each 0 to 255):
  each optional, only the given ones change. Brightness scales all four
  channels of that LED.

Every LED starts off at boot (white 255, the rest 0, brightness 128) and
nothing is stored.
Not a motion command, so it still runs after an emergency stop.
→ `{"status":"ok"}`, or `{"error":"strip must be 1"}`,
`{"error":"led must be 1 to 8"}`, `{"error":"red must be 0 to 255"}` (or
`green`/`blue`/`white`),
`{"error":"brightness must be 0 to 255"}`

### `getLeds` (firmware 2.14.0+)
```json
{"getLeds": true}
```
→ `{"ledStrips":1,"ledsPerStrip":8,"leds":[[on,red,green,blue,white,brightness],...]}`
with one entry per LED (`on` is 0 or 1). The Pi controller has
no LED strips and answers both with `unknown command`.

### `ledEffect` (firmware 2.15.0+)
```json
{"ledEffect": {"brightness": 200, "steps": "000f000ff000005dc00f030000ff0003e8"}}
```
Plays a sequence of up to 8 steps on top of the `setLed` state, then shows
that state again. `steps` packs each step into 17 hex digits, back to back,
so a full sequence fits in one command line:

| Digits | Meaning |
| --- | --- |
| 4 | LED mask: bit 0 is LED 1, bit 7 LED 8 (never 0, no bits above 7) |
| 1 | effect: `0` solid, `1` blink (400 ms period), `2` pulse (1200 ms fade in and out), `3` fade (from what each LED showed when the step began to the step's color) |
| 8 | red, green, blue and white levels, two digits each |
| 4 | duration in ms, 1 to 10000 |

The example lights LEDs 1 to 4 green for 1.5 s, then fades LEDs 5 to 8 to
blue over 1 s. LEDs outside a step's mask show the `setLed` state during that step.
The steps may add up to 30000 ms. `brightness` (0 to 255, default 128) scales
every step. Empty `steps` ends a running effect; a new effect replaces the
running one. `setLed` during an effect only changes the state shown
afterwards. Frames keep drawing while a command runs. Not a motion command,
so it still runs after an emergency stop.
→ `{"status":"ok"}`, or `{"error":"steps must be up to 8 steps of 17 hex digits"}`,
`{"error":"invalid step"}`, `{"error":"steps must add up to 30000 ms or less"}`,
`{"error":"brightness must be 0 to 255"}`

### `setConfig` (calibration values — does not move anything)
```json
{
  "setConfig": {
    "module": 1,
    "bottomClosed": 400, "bottomOpen": 150,
    "paddleClosed": 420, "paddleOpen": 150,
    "pusherLeft": 150, "pusherNeutral": 230, "pusherRight": 300,
    "pusherHoldDuration": 150,
    "paddleCloseDelay": 150,
    "paddleOpenDelay": 300
  }
}
```
Every field except `module` is optional — omitted fields keep their
current stored value. `bottomClosed`/`bottomOpen`/`paddleClosed`/`paddleOpen`/
`pusherLeft`/`pusherNeutral`/`pusherRight` are raw PWM pulse values (same
`120–490` range as `servo`'s `value`), one pair/triple per servo defining
its two or three named positions. `pusherHoldDuration`,
`paddleCloseDelay` and `paddleOpenDelay` (firmware 2.6.0+, clamped to
0-5000) are different: they're durations in milliseconds, not pulses - see
`route` below for how they're used. `pusherHoldDuration` defaults to 150,
`paddleOpenDelay` to 300. → `{"status":"ok","module":1}`

### `pushTest` (tune push timings without a card)
```json
{"pushTest": {"module": 2, "direction": "left", "paddleOpenDelay": 300, "pusherHoldDuration": 150, "paddleCloseDelay": 1000}}
```
Runs only the left/right push step of `route` on `module`: opens its
paddle, waits `paddleOpenDelay` ms (2.6.0+), fires the pusher, retracts it after `pusherHoldDuration` ms, and
closes the paddle `paddleCloseDelay` ms after the pusher fired. No feed and
no IR checks. All timings are optional (default: the module's stored
`setConfig` values) and clamped to 0–5000 ms, so unsaved values can be
tried before committing them with `setConfig`.
→ `{"status":"pushed","module":2,"direction":"left"}`, or
`{"error":"module must be 1 to N"}` / `{"error":"direction must be left or right"}`.
Firmware older than this command answers `{"error":"unknown command"}`.

### `feeder`
```json
{"feeder": true}
```
Runs the feed sequence until module 1's IR sensor detects a card, the
hopper is found empty, or it times out.
→ `{"status":"ok","detected":true,"empty":false}`,
or on failure a `{"error":"...","empty":true|false}` shape (see Errors below).

#### `requireEmptyModuleOne` (firmware 2.13.4+, Pi controller pi-0.3.0)
```json
{"feeder": true, "requireEmptyModuleOne": true}
```
A plain `feeder` succeeds at once while a card sits in module 1. After a
routed card that should have left module 1, that would hand the client the
same card to scan again. With this flag the firmware checks module 1's IR
sensor first and, when it still reads a card, moves nothing and replies
`{"error":"module 1 still holds a card","moduleOneLoaded":true}`. It
replaces a separate `readIR` round trip before the feed. Older firmware
ignores the flag, so only send it to a version that supports it.

### `feederValue` (raw PWM preview)
```json
{"feederValue": 315}
```
Drives the feeder servo at a raw pulse directly. **Does not auto-stop** —
a client must follow up with `feederStop` (or any other command that
resets state, like `neutral` or `test`) to stop the motor.
→ `{"status":"ok"}`

### `feederStop`
```json
{"feederStop": true}
```
Immediately cuts PWM on the feeder channel. → `{"status":"ok"}`

### `setFeederConfig`
```json
{
  "setFeederConfig": {
    "speed": 250,
    "duration": 3000,
    "pulseDuration": 80,
    "pauseDuration": 0,
    "settleDuration": 500,
    "reverseSpeed": 333,
    "reverseDuration": 0
  }
}
```
All fields optional/partial, same merge behavior as `setConfig`. Stops
the feeder as a side effect. → `{"status":"ok"}`

Firmware 2.14.1+ clamps `duration` to `0–30000` ms and the other durations
to `0–5000` ms, and `setConfig` clamps its three timings to `0–5000` ms
(before, only `paddleOpenDelay` was). In pulsed mode it also checks the
sensor during `pauseDuration`, so a feed returns as soon as the card
arrives instead of waiting the pause out.

| Field | Meaning |
|---|---|
| `speed` | Raw PWM pulse driving the feeder motor while running |
| `duration` | Overall timeout (ms) to detect a card before giving up |
| `pulseDuration` | If `> 0`, run in pulsed mode: drive for this many ms, then check IR (`0` = continuous-drive mode instead) |
| `pauseDuration` | Pause (ms) between pulses in pulsed mode |
| `settleDuration` | Extra run time (ms) after detection, only when the hopper is now empty, so the last card (with nothing behind it) still fully clears into module 1. The feeder always stops at detection first; the hopper must read empty for 30 ms before this extra push runs |
| `reverseSpeed` | Raw PWM pulse driving the feeder motor backward during rollback (the other side of the motor's stop point from `speed`). Firmware 2.4.0+ |
| `reverseDuration` | Rollback time (ms): once a feed delivers a card to module 1 and cards remain in the hopper, the roller runs backward this long so the next card, dragged forward by friction, is pulled back instead of creeping in behind it (a double feed). `0` (the default) turns it off. Firmware 2.4.0+; older firmware ignores both fields |

### `storeConfig` (firmware 2.5.0+)
```json
{"storeConfig": true}
```
Persists the current channel offset, every module's `setConfig` values and
the `setFeederConfig` values to EEPROM (data flash on the Uno R4, NVS on
ESP32), and the device applies them on every boot. `setConfig`,
`setFeederConfig` and `setChannelOffset` never persist by themselves, so a
client can try unsaved values freely and only send `storeConfig` once they
are final. Writes only when something changed, to spare the flash.
→ `{"status":"ok","written":true}` (`false` when the stored copy already
matched).

### `getStoredConfig` (firmware 2.5.0+)
Reads back what `storeConfig` saved, one section per line so every reply
fits the 255-byte line limit.

```json
{"getStoredConfig": true}
```
→ `{"status":"ok","stored":true,"dirty":false,"channelOffset":0,"modules":10}`
(`"modules":5` before firmware 2.15.0 / Pi controller pi-0.4.0, whose stored
layout holds 5 modules; the newer layout loads an older one and gives the
added modules default calibration).
`stored` is `false` (with no other fields) until the first `storeConfig`.
Since 2.6.0 the stored layout includes `paddleOpenDelay`; calibration
stored by 2.5.0 still loads, with `paddleOpenDelay` at its 300 ms default.
`dirty` is `true` when the values in use differ from the stored copy
(e.g. after an unsaved `setConfig`). `modules` is how many module entries
are stored.

```json
{"getStoredConfig": 2}
```
→ `{"status":"ok","module":2,"bottomClosed":300,...}` with the same fields
as `setConfig`.

```json
{"getStoredConfig": "feeder"}
```
→ `{"status":"ok","feeder":{"speed":315,...}}` with the same fields as
`setFeederConfig`.

Both section forms answer `{"error":"no stored config"}` before the first
`storeConfig`. Older firmware answers `{"error":"unknown command"}`.

### Wi-Fi commands (ESP32 firmware 2.10.0+, Uno R4 WiFi from the first firmware release after 2.10.1)

Older firmware and boards without Wi-Fi (the Uno R4 Minima) answer
`{"error":"unknown command"}`. On the Uno R4 WiFi, a `setWifi` or
`clearWifi` that switches the radio between BLE and Wi-Fi answers
`{"status":"ok","restarting":true}` and restarts the board (see Uno R4
WiFi radio sharing above).

```json
{"setWifi": {"ssid": "Home", "password": "hunter22"}}
```
Stores the network and (re)joins it. `ssid` is 1 to 32 bytes, `password` is
empty (open network) or 8 to 64 characters. Only 2.4 GHz networks work.
→ `{"status":"ok"}`, or `{"error":"ssid must be 1 to 32 bytes"}` /
`{"error":"password must be empty or 8 to 64 characters"}`.

```json
{"setCloud": {"url": "wss://mault.example.com/api/sorter-link/device", "token": "mvs_..."}}
```
Stores the server link and reconnects. `url` is a `ws://` or `wss://`
address up to 150 characters, `token` is 16 to 80 characters (the server
issues it per device record). → `{"status":"ok"}`, or an `{"error":...}`
naming the bad field.

```json
{"clearWifi": true}
```
Forgets the network and the server link and turns the radio off.
→ `{"status":"ok"}`

```json
{"getWifi": true}
```
→ `{"status":"ok","wifi":"connected","ssid":"Home","ip":"192.168.1.40","rssi":-58,"cloud":"connected","host":"mault.example.com"}`.
`wifi` is `"unconfigured"`, `"connecting"`, `"connected"` or `"paused"`
(see Power safety above). `ssid` is present once set, `ip` and `rssi` only while joined, `host` once a
valid `setCloud` URL is stored. `cloud` is `"rejected"` when the server
refused the token (set it up again with a fresh token).

### `readIR`
```json
{"readIR": true}
```
→ `{"status":"ok","ir":[true,false,false],"hopper":true}`

`ir` is one boolean per addressable module (array length = the current
max module count for the active channel offset), `true` meaning a card
is present. `hopper` is `true` while cards remain in the feeder stack.

Any module or hopper slot with a detected VL53L0X ToF sensor is read via ToF
automatically (using the hysteresis thresholds from
`getToFConfig`/`setToFConfig` until per-slot ranges are enabled), while missing multiplexers or empty mux
channels fall back per slot to the existing GPIO IR pins. Mixed ToF and IR
setups therefore work transparently through `readIR` and the rest of the
sorting commands.

### `detectModules` (ESP32 firmware 2.12.0+, Pi controller pi-0.2.0)
```json
{"detectModules": true}
```
→ `{"status":"ok","modules":2,"sensors":[true,true,false,false,false]}`

On ESP32, any addressable module slot backed by an active VL53L0X ToF sensor
is reported as connected (`true`) directly before probing the GPIO IR pin.
Slots without a ToF sensor still probe their IR pin to see whether a sensor
is wired:
a pin reading LOW under the pull-up is a sensor seeing a card, otherwise
the pin is switched to a pull-down for 2 ms and a sensor holds it HIGH
while an empty pin drops LOW. `modules` counts wired sensors from module 1
up to the first missing one; `sensors` lists every addressable module.
The built-in Raspberry Pi and Orange Pi controller uses the same command
and reply with its supported GPIO pull-up/pull-down probe. Both report
`board:"raspberry_pi"`; `pi-0.1.0` does not support detection. The
addressable module count (see `maxModules` under `getStatus`) defines the maximum addressable sensor array length,
not the number of connected modules. Changing channel offset still changes
that addressable capacity; detection does not change channel allocation or
feeder behavior. Raspberry Pi and Orange Pi API support does not establish
physical validation on both boards.

Boards without an internal pull-down (Uno R4) reply
`{"error":"module detection unsupported"}`, and the app keeps the module
count the user picked.

### `readToF`
```json
{"readToF": true}
```
→ `{"status":"ok","muxes":[112],"mm":[42,8190,null,null,null],"hopperMm":38}`

Returns raw distance readings from active VL53L0X ToF sensors behind any
detected PCA9548A/TCA9548A I2C multiplexers.
- `muxes`: array of detected multiplexer I2C addresses in decimal (`112`-`119`
  for `0x70`-`0x77`, up to 2 multiplexers).
- `mm`: one entry per addressable module (`maxModules` entries); the last
  measured distance in mm (`8190` when no target is in range) for ToF-backed
  slots, or `null` for slots using IR fallback.
- `hopperMm`: distance in mm (`8190` when no target is in range) when a
  VL53L0X is active on mux 0 channel 7, or `null` when the hopper uses its
  GPIO IR pin.

Channel mapping: mux 0 channels `0`-`4` map to modules `1`-`5`, mux 0 channel
`7` maps to the hopper, and an optional second multiplexer (mux 1) channels
`0`-`4` map to modules `6`-`10`. Not a motion command, so it still runs after
an emergency stop. Older firmware answers `{"error":"unknown command"}`.

### `getToFConfig`
```json
{"getToFConfig": true}
```
→ `{"status":"ok","presentThresholdMm":55,"clearThresholdMm":65,"timingBudgetUs":20000,"readTimeoutMs":25,"staleMs":250}`

Returns the active ToF sensor thresholds and timing parameters. Not a motion
command, so it still runs after an emergency stop. Older firmware answers
`{"error":"unknown command"}`.

### Per-slot ToF ranges

Ranges are disabled by default so existing detection behavior remains in effect
until the ToF calibration feature is enabled. On connection, supported apps
enable ranges only when at least one ToF sensor is detected; a headless Pi
does the same when starting a scan. Existing stored limits are not reset.

`{"getToFRanges":true}` returns
`{"status":"ok","enabled":false,"modules":[[true,5,8],[false,5,8]],"hopper":[true,5,8]}`.
Each tuple is `[tof, lower, upper]`, in millimeters, with one module entry per
addressable module. `tof: false` means no active ToF sensor was detected and
the slot uses the IR fallback; it does not confirm that an IR sensor is wired.
The limits default to 5 and 8 mm and are stored independently for each slot.

`{"enableToFRanges":true}` enables the stored ranges without resetting them.
Once enabled, a ToF sensor reports a card present only when its reading is
within its inclusive lower and upper limits. The legacy presence and clear
thresholds no longer control ToF presence, while the timing settings still
apply. A zero or stale ToF reading does not count as a card. IR fallback
behavior is unchanged.

`{"setToFRange":{"module":1,"lower":5,"upper":8}}` stores one detected
ToF sensor's limits immediately. Use module `0` for the hopper. Both limits
must be whole millimeters from 4 through 15, with lower no greater than upper.
The command requires ranges to be enabled and returns an error if the sensor
is not active or persistence fails.
Sensors and multiplexers are detected when the firmware starts; restart the
sorter after changing their connections.

### `setToFConfig`
```json
{
  "setToFConfig": {
    "presentThresholdMm": 55,
    "clearThresholdMm": 65,
    "timingBudgetUs": 20000,
    "readTimeoutMs": 25,
    "staleMs": 250
  }
}
```
Updates any subset of the ToF thresholds and timing parameters (omitted fields
keep their current values). Passing `"reset": true` restores all defaults
first, then applies any other fields present in the same object.

| Field | Default | Clamp range | Meaning |
| --- | --- | --- | --- |
| `presentThresholdMm` | `55` | `10`-`500` | Distance (mm); a card reads present when `0 < mm < presentThresholdMm` |
| `clearThresholdMm` | `65` | `presentThresholdMm`-`500` | Distance (mm); a card reads clear when `mm > clearThresholdMm` (hysteresis) |
| `timingBudgetUs` | `20000` | `20000`-`200000` | VL53L0X measurement timing budget (microseconds) |
| `readTimeoutMs` | `25` | `5`-`250` | VL53L0X I2C read timeout (ms) |
| `staleMs` | `250` | `max(50, (timingBudgetUs / 1000) * 3)`-`5000` | Max age (ms) without a fresh reading before the firmware re-probes and restarts continuous ranging on that channel |
| `reset` | `false` | boolean | When `true`, resets all fields to defaults before merging any other fields in the request |

Unlike `setConfig`/`setFeederConfig`, `setToFConfig` persists immediately
(ESP32 NVS namespace `"tof"`, Uno R4 EEPROM offset `1088`), and reapplies
sensor timing to active VL53L0X channels when `timingBudgetUs` or
`readTimeoutMs` changes. Not a motion command, so it still runs after an
emergency stop. Replies with the sanitized config in the same shape as
`getToFConfig`. Older firmware answers `{"error":"unknown command"}`.

### `route` (the normal per-card sorting command)
```json
{"route": {"module": 2, "direction": "left"}}
```
- `direction`: `"left" | "right" | "bottom"`
- Runs the feeder first, then routes the card: opens every preceding
  module's bottom together (`SERVO_STAGGER_MS` apart) so the card falls
  straight through to the target module, whose bottom stays closed, and
  waits up to 1.5s (3s before firmware 2.16.1) for the target's IR sensor
  to see it. If it doesn't, the firmware finds the last preceding module
  whose sensor still sees the card, flaps that module's paddle (the same
  recovery `jam` handling uses) and waits another 3s, at most once per
  preceding module, before
  reporting `timeout: no card detected at module N` (N is the module
  below the one the card is caught in). Then it either opens the target
  module's paddle and drives its pusher in the requested direction
  (`"left"`/`"right"`), or opens just the target module's own bottom to
  drop the card there (`"bottom"`). Before firmware 2.13.1 the card
  stopped at each module on the way and the next bottom only opened once
  that module's sensor saw it.
- For a `"left"`/`"right"` push, the target module's paddle opens first
  and gets `paddleOpenDelay` ms (per-module, via `setConfig`, firmware
  2.6.0+; a fixed 300 ms before) to lower before the pusher fires. Then
  two timings run independently once the pusher fires: the pusher itself returns to neutral after
  `pusherHoldDuration` ms (per-module, via `setConfig`: long enough to
  complete its stroke and fling the card, short enough not to stall
  against the mechanical stop for long); the
  target module's paddle instead closes `paddleCloseDelay` ms after the
  pusher fired (per-module, via `setConfig`) - independent of the pusher's
  own timing, so the paddle can be tuned to stay open longer than the
  pusher is held, to make sure the card has actually cleared before the
  gate closes.
- A card destined for a module's bottom output doesn't need to be the
  last module — any module can be targeted with `direction: "bottom"`.

→ `{"status":"routed","module":2,"direction":"left"}` on success.

#### `requireLoaded` (firmware 2.13.4+, Pi controller pi-0.3.0)
```json
{"route": {"module": 2, "direction": "left", "requireLoaded": true}}
```
`route` runs the feeder first when module 1 is empty, which is right for
calibration but wrong for a scanned card: the card the client identified is
gone and the route would sort an unscanned one. With this flag the firmware
checks module 1's IR sensor first and, when it reads empty, moves nothing
and replies `{"error":"no card loaded at module 1","noLoadedCard":true}`.
It replaces a separate `readIR` round trip before the route. Older firmware
ignores the flag, so only send it to a version that supports it.

#### `feedNext` (firmware 2.1.0+)
```json
{"route": {"module": 3, "direction": "left", "feedNext": true}}
```
Feeds the next card into module 1 as part of this route, so a client can
start scanning it while this card is still travelling. Once the routed
card has reached its target module and module 1's IR sensor reads clear,
module 1's bottom closes and the feeder runs. The feed never starts while
the routed card is still falling: closing module 1's bottom that early
caught the card's trailing edge between modules 1 and 2, out of every
sensor's view. From firmware 2.13.4 (Pi controller pi-0.3.0) the 300 ms
the card gets to settle at the target is counted from its arrival, so the
close and the feed cover it instead of being followed by it. If the target
is module 1 itself (or module 1's sensor never clears within 3s), the feed
runs after the card has been pushed/dropped instead. Either way, exactly
one extra line is sent before the final response, from the same transport:

- `{"event":"fed","status":"ok","detected":true,"empty":false}` when a card arrived at module 1
- `{"event":"fed","error":"empty: feeder hopper is out of cards","empty":true}` or
  `{"event":"fed","error":"timeout: feeder did not deliver card to module 1","empty":false}` otherwise

A failed mid-route feed doesn't abort the route. The final response then
carries `"fedNext":true`, e.g.
`{"status":"routed","module":3,"direction":"left","fedNext":true}`, so a
client can tell a firmware that honored the flag from an older one that
silently ignored it (older firmware sends no event and no `fedNext`). If
the route itself fails after the mid-route feed, the `fed` event has
already been sent and the next card is sitting in module 1. Allow extra
response time for the feed (the web client waits 25s instead of 15s).

#### `announceClear` (firmware 2.16.0+)
```json
{"route": {"module": 3, "direction": "left", "announceClear": true}}
```
For cards that reach module 1 from outside the sorter, such as a document
scanner whose output drops straight into module 1. At the same safe point
where `feedNext` would run the feeder (the routed card has reached its
target module and module 1's sensor reads clear), the firmware tells module
1's bottom to close, runs nothing and prints one extra line before the final
response. From firmware 2.16.1 the line goes out as soon as the close is
commanded, without the 200 ms the feeder waits for it: a card from outside
takes far longer than that to arrive, so it still lands on a closed bottom.
From firmware 2.16.2 the line goes out earlier still: once module 1's sensor
has read clear for 120 ms while the routed card falls toward its target, the
firmware closes module 1's bottom and prints the line, before that card
lands. If the routed card jams on the way, the next card may already be on
its way, so treat the route error as a stop.

- `{"event":"moduleOneClear"}`

The client can then send the next card into module 1 while this route is
still pushing. The route itself goes on unchanged and its final response is
the usual `{"status":"routed",...}`. When `feedNext` is also set, `feedNext`
wins and no `moduleOneClear` is printed. Routes to module 1, and routes
whose module 1 sensor never clears within 3s, print nothing, so a client
must still start the next card from the final response when no event came.
Older firmware ignores the flag, so only send it to a version that supports
it.

#### `overlap` (firmware 2.17.0+, Pi controller pi-0.5.0)
```json
{"route": {"module": 3, "direction": "left", "feedNext": true, "overlap": true}}
```
Keeps several cards moving at once. Two things change compared with a plain
`feedNext` route:

- **The next card is fed earlier.** Module 1 closes and the feeder runs once
  module 1's sensor has read clear for 120 ms and a lower module's sensor has
  seen the card, instead of when the card reaches its target. A card no lower
  sensor has seen could be caught between modules 1 and 2, so nothing is fed
  until it turns up or the jam recovery has run.
- **The next route can start earlier.** From the `fed` event on, the firmware
  accepts the next `overlap` route while this card is still being pushed or
  dropped. The final `{"status":"routed",...}` still comes once this card is
  out, tagged with this route's own `seq`, so it can arrive after the next
  route was sent. Always send a `seq` with `overlap`.

A route waits inside the firmware until every module its card falls through or
lands in is done with the previous card and closed again, so cards never
overtake each other. The `fed` event is held back until the routed card has
landed: if it jams, the error follows the event and no later route has started.
A `"bottom"` drop also closes as soon as the module's sensor has read clear for
120 ms, instead of after a fixed 600 ms.

If a module on the way still holds a card, nothing moves and the reply is
`{"error":"module 2 still holds a card - remove it before continuing"}`.
`getStatus`, `readIR`, the LED commands and `feeder` run while earlier cards are
still being pushed; every other command waits for them first. `stop` ends all of
them, each with its own `{"error":"stopped"}`. A route to module 1 with
`feedNext` runs as a plain route, since module 1 can't take the next card yet.

The Pi controller feeds early in the same way but still handles one route at a
time: it answers `busy` until the final reply. Older firmware ignores the flag.

## Error responses

| Response | When |
|---|---|
| `{"error":"module must be 1 to N"}` | `module` outside the valid range for the current channel offset |
| `{"error":"channel must be 0 to 15"}` | `channel`/`channelStop` outside the PCA9685's addressable range |
| `{"error":"servo must be bottom, paddle, or pusher"}` | invalid `servo` field |
| `{"error":"invalid position"}` | `position` not valid for that servo type |
| `{"error":"direction must be left, right, or bottom"}` | invalid `direction` in `route` |
| `{"error":"empty: feeder hopper is out of cards","empty":true}` | feed attempted with no cards in the hopper |
| `{"error":"timeout: feeder did not deliver card to module 1","empty":false}` | feeder ran its full configured `duration` without module 1's IR triggering |
| `{"error":"timeout: no card detected at module N"}` | during routing, a card didn't advance to module *N* in time (1.5s, 3s before 2.16.1, plus one paddle-flap retry and another 3s per module whose sensor still sees it; a card no sensor sees, caught between two modules, gets every module on the way flapped once, top down, then 1s more) |
| `{"error":"no card loaded at module 1","noLoadedCard":true}` | 2.13.4+: `route` with `requireLoaded` while module 1's sensor reads empty; nothing moved |
| `{"error":"module 1 still holds a card","moduleOneLoaded":true}` | 2.13.4+: `feeder` with `requireEmptyModuleOne` while module 1's sensor reads a card; nothing moved |
| `{"error":"servo driver not detected - ...","servoDriver":"missing"}` | firmware 2.9.0+: `test` while the PCA9685 doesn't answer on I2C |
| `{"error":"invalid JSON","reason":"...","length":N,"received":"..."}` | line didn't parse as JSON |
| `{"error":"command too long"}` | line exceeded 255 characters |
| `{"error":"push_blocked","reason":"lower the side paddle before pushing a card","module":N}` | firmware 2.2.x only: a `servo`/`channel` pusher move while a card is on module *N*'s platform and its side paddle isn't down (see Push safeguard) |
| `{"error":"busy","reason":"another command is in progress"}` | a line arrived while another command (from any transport) was still executing; the line was not run |
| `{"error":"stopped"}` | firmware 2.13.2+: the command was interrupted by `stop`, or is a motion command sent while an emergency stop is latched (see `stop`) |
| `{"error":"unknown command"}` | valid JSON, but no recognized top-level key |
| `{"error":"jam","module":N}` | **unsolicited** — module *N*'s IR saw a card continuously for 20s with no servo activity (informational only - no paddle-flap is attempted since nothing is actively sorting) |
