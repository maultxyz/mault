# Firmware and hardware

The sorter's sketch is `main/` (`main.ino` plus the BLE, Wi-Fi, LED, overlapping-route and ESP32 Wi-Fi update tabs). The full bill of materials, wiring and assembly steps are in the [build guide](https://mault.xyz/build); the enclosure source is in `3d model/` and the printable files are on [MakerWorld](https://makerworld.com/en/models/3066180-tcg-card-sorting-machine).

## Hardware in short

- **Controller:** Arduino Uno R4 Minima (USB), Uno R4 WiFi (USB and Bluetooth) or ESP32 / ESP32-S3 (USB, Bluetooth and Wi-Fi), driving a PCA9685 over I2C. A Raspberry Pi can drive the PCA9685 directly instead (see [`scripts/pi`](../scripts/pi/README.md)).
- **Modules:** 3 positional SG90 servos each (trapdoor, paddle gate, pusher). Add modules any time without reflashing; the count is set in Calibration.
- **Feeder:** one continuous-rotation servo plus an IR sensor for feed detection.

## Flashing

The easiest path is flashing from the app, which uses the builds published by [Firmware Release](../.github/workflows/firmware-release.yml) ([all versions](https://github.com/maultxyz/mault/releases?q=firmware&expanded=true)). [Firmware PR Check](../.github/workflows/firmware-pr-check.yml) compiles every board on pull requests.

To build it yourself, install ArduinoJson, Adafruit PWM Servo Driver, Adafruit NeoPixel and (Uno R4 WiFi) ArduinoBLE, and use the FQBNs from the release workflow. ESP32-S3 builds need `USBMode=hwcdc,CDCOnBoot=cdc,FlashMode=dio,PartitionScheme=min_spiffs`.

## Protocol

The firmware has no idea what a bin is: the app resolves each bin to a module and direction (`left`, `right` or `bottom`) and sends newline-delimited JSON at 9600 baud, such as `{"seq":42,"route":{"module":2,"direction":"left"}}`. `"left"` lands on the physical right. [`PROTOCOL.md`](PROTOCOL.md) documents every command and the USB, BLE and Wi-Fi transports. The PCA9685 channel layout (Standard from channel 0, or Legacy from channel 4 for older wiring) is chosen in Calibration and sent at connect time.

## Wi-Fi remote

ESP32 boards on firmware 2.10.0+ can be driven without a cable. Wi-Fi is configured over USB or Bluetooth, then the board holds a WebSocket to `/sorter-link/device` and the server relays it to one browser. The board dials `SORTER_LINK_URL`, else `API_URL`, else the web origin. In local development set it to a LAN address the board can reach, e.g. `ws://192.168.1.20:3001/sorter-link/device`. The relay is in process, so the board and its browser must reach the same server instance.

## Webcam

A Logitech C920 works well with: auto focus off, focus 50%, auto exposure on, low light compensation on, auto white balance on, brightness 140, contrast 140, saturation 160, sharpness 130.
