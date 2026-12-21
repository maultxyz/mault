// Optional status screen: a 128x64 SSD1306 OLED on the same I2C bus as the
// PCA9685 (ESP32-S3 SDA 8, SCL 9; 3.3 V and GND), at address 0x3C. It shows
// the app's session card count and cards per hour (sent with setDisplay, so
// they always match what the app shows), which transport is driving the
// sorter and whether the LED strip is lit. While there's no session rate
// (no app connected, or a session that hasn't started timing yet) the stats
// area shows the Mault logo instead. While the sorter waits for the app over
// Bluetooth, the whole screen shows a QR code the Mault phone app scans to
// connect to this sorter (it finds it by the device ID in the advertisement,
// see ble_esp32.ino).
//
// The screen is probed once at boot; without it nothing here touches the
// bus. A full redraw is about 1 KB of I2C traffic, so it only runs from
// loop() (never inside waitMs(), where a route is moving servos), at most
// every DISPLAY_REFRESH_MS, and only when the text actually changed. The
// app's figures are dropped once no transport is connected, so a closed app
// never leaves stale numbers up.
//
// {"setDisplay": {"cards": 120, "cardsPerHour": 432}} (2.17.0+) is
// answered on every board, with or without a screen, so the app needn't
// know which board it talks to. Either field may be left out to keep its
// value; -1 shows a dash.

#define DISPLAY_NO_VALUE -1L

long appSessionCards = DISPLAY_NO_VALUE;
long appCardsPerHour = DISPLAY_NO_VALUE;
uint8_t lastCommandTransport = TRANSPORT_NONE;

void recordCommandTransport(uint8_t transport) {
  lastCommandTransport = transport;
}

long displayValueFrom(JsonVariantConst value, long current) {
  if (!value.is<long>()) return current;
  long given = value.as<long>();
  return given < 0 ? DISPLAY_NO_VALUE : given;
}

bool handleDisplayCommand(JsonDocument& doc, Print& reply) {
  if (!doc["setDisplay"].is<JsonObject>()) return false;
  JsonObjectConst values = doc["setDisplay"];
  appSessionCards = displayValueFrom(values["cards"], appSessionCards);
  appCardsPerHour = displayValueFrom(values["cardsPerHour"], appCardsPerHour);
  reply.println(F("{\"status\":\"ok\"}"));
  return true;
}

#if DISPLAY_SUPPORTED

#define DISPLAY_I2C_ADDR 0x3C
#define DISPLAY_WIDTH 128
#define DISPLAY_HEIGHT 64
#define DISPLAY_REFRESH_MS 500
#define DISPLAY_LINE_LENGTH 22
#define DISPLAY_LOGO_WIDTH 52
#define DISPLAY_LOGO_HEIGHT 32
#define DISPLAY_LOGO_X 5
#define DISPLAY_LOGO_Y 4
#define DISPLAY_LOGO_TEXT_X 63
#define DISPLAY_LOGO_TEXT_Y 13
// The connect QR code: "mault://sorter?connect=<deviceId>" is 29 bytes, a
// version 2 code (25x25 modules) at low error correction. Drawn 2 px a
// module, dark on a lit square with a 2-module quiet zone (58 px), which
// phone cameras read at arm's length. Must match shared
// SORTER_CONNECT_LINK_PREFIX.
#define SORTER_CONNECT_LINK_PREFIX "mault://sorter?connect="
#define DISPLAY_QR_MAX_VERSION 3
#define DISPLAY_QR_MAX_SIZE 29
#define DISPLAY_QR_SCALE 2
#define DISPLAY_QR_QUIET_MODULES 2
#define DISPLAY_QR_TEXT_GAP 6

// The brand icon (shared BRAND_ICON_STROKE_PATHS, tight view box) rendered
// at 52x32, one bit per pixel, rows padded to whole bytes, MSB first.
const uint8_t STATUS_DISPLAY_LOGO[] PROGMEM = {
  0x00, 0x00, 0x07, 0x00, 0x0e, 0x00, 0x00, 0x00, 0x00, 0x3f, 0xe0, 0x7f, 0xc0, 0x00,
  0x00, 0x00, 0xff, 0xf1, 0xff, 0xe0, 0x00, 0x00, 0x01, 0xff, 0xf3, 0xff, 0xe0, 0x00,
  0x00, 0x03, 0xff, 0xe3, 0xff, 0xc0, 0x00, 0x00, 0x03, 0xff, 0xe7, 0xff, 0xc0, 0x00,
  0x00, 0x07, 0xff, 0xcf, 0xff, 0x80, 0x00, 0x00, 0x07, 0xff, 0x8f, 0xff, 0x00, 0x00,
  0x00, 0x0f, 0xff, 0x9f, 0xff, 0x00, 0x00, 0x00, 0x1f, 0xff, 0x1f, 0xfe, 0x00, 0x00,
  0x00, 0x1f, 0xff, 0x3f, 0xfe, 0x00, 0x00, 0x00, 0x3f, 0xfe, 0x7f, 0xfc, 0x07, 0x00,
  0x00, 0x3f, 0xfc, 0x7f, 0xfc, 0x3f, 0xe0, 0x00, 0x7f, 0xfc, 0xff, 0xf8, 0xff, 0xf0,
  0x00, 0x7f, 0xf8, 0xff, 0xf1, 0xff, 0xe0, 0x00, 0xff, 0xf9, 0xff, 0xf3, 0xff, 0xe0,
  0x01, 0xff, 0xf1, 0xff, 0xe3, 0xff, 0xc0, 0x01, 0xff, 0xf3, 0xff, 0xe7, 0xff, 0xc0,
  0x03, 0xff, 0xe7, 0xff, 0xcf, 0xff, 0x80, 0x03, 0xff, 0xc7, 0xff, 0xcf, 0xff, 0x80,
  0x07, 0xff, 0xcf, 0xff, 0x9f, 0xff, 0x00, 0x07, 0xff, 0x8f, 0xff, 0x1f, 0xfe, 0x00,
  0x0f, 0xff, 0x9f, 0xff, 0x3f, 0xfe, 0x00, 0x1f, 0xff, 0x3f, 0xfe, 0x3f, 0xfc, 0x00,
  0x1f, 0xff, 0x3f, 0xfe, 0x7f, 0xfc, 0x00, 0x3f, 0xfe, 0x7f, 0xfc, 0xff, 0xf8, 0x00,
  0x3f, 0xfc, 0x7f, 0xf8, 0xff, 0xf8, 0x00, 0x7f, 0xfc, 0xff, 0xf9, 0xff, 0xf0, 0x00,
  0x7f, 0xf8, 0xff, 0xf1, 0xff, 0xe0, 0x00, 0xff, 0xf1, 0xff, 0xe3, 0xff, 0xc0, 0x00,
  0x7f, 0xc0, 0xff, 0x81, 0xff, 0x00, 0x00, 0x0e, 0x00, 0x1c, 0x00, 0x18, 0x00, 0x00,
};

Adafruit_SSD1306 statusDisplay(DISPLAY_WIDTH, DISPLAY_HEIGHT, &Wire, -1);
bool statusDisplayPresent = false;
unsigned long statusDisplayLastRefreshAt = 0;
char statusDisplayShownCount[DISPLAY_LINE_LENGTH] = "";
char statusDisplayShownRate[DISPLAY_LINE_LENGTH] = "";
char statusDisplayShownConnection[DISPLAY_LINE_LENGTH] = "";
char statusDisplayShownLeds[DISPLAY_LINE_LENGTH] = "";
bool statusDisplayShownQr = false;
#if BLE_SUPPORTED
bool connectQrModules[DISPLAY_QR_MAX_SIZE * DISPLAY_QR_MAX_SIZE];
int connectQrSize = 0;
bool connectQrFailed = false;
#endif

void displayInit() {
  if (!i2cAddressAnswers(DISPLAY_I2C_ADDR)) return;
  statusDisplayPresent = statusDisplay.begin(SSD1306_SWITCHCAPVCC, DISPLAY_I2C_ADDR, false, false);
  if (!statusDisplayPresent) return;
  statusDisplay.setTextColor(SSD1306_WHITE);
}

bool transportConnected(uint8_t transport) {
  if (transport == TRANSPORT_USB) return (bool)Serial;
#if BLE_SUPPORTED
  if (transport == TRANSPORT_BLE) return bleIsConnected();
#endif
#if WIFI_SUPPORTED
  if (transport == TRANSPORT_WIFI) return cloudIsConnected();
#endif
  return false;
}

uint8_t connectedTransport() {
  if (transportConnected(lastCommandTransport)) return lastCommandTransport;
  const uint8_t fallbackOrder[] = {TRANSPORT_WIFI, TRANSPORT_BLE, TRANSPORT_USB};
  for (uint8_t transport : fallbackOrder) {
    if (transportConnected(transport)) return transport;
  }
  return TRANSPORT_NONE;
}

const char* transportLabel(uint8_t transport) {
  if (transport == TRANSPORT_USB) return "USB";
  if (transport == TRANSPORT_BLE) return "Bluetooth";
  if (transport == TRANSPORT_WIFI) return "Wi-Fi";
  return "Not connected";
}

void formatDisplayValue(char* out, size_t size, long value, const char* suffix) {
  if (value == DISPLAY_NO_VALUE) {
    snprintf(out, size, "-%s", suffix);
  } else {
    snprintf(out, size, "%ld%s", value, suffix);
  }
}

void drawStatusDisplayLogo() {
  statusDisplay.drawBitmap(DISPLAY_LOGO_X, DISPLAY_LOGO_Y, STATUS_DISPLAY_LOGO,
                           DISPLAY_LOGO_WIDTH, DISPLAY_LOGO_HEIGHT, SSD1306_WHITE);
  statusDisplay.setTextSize(2);
  statusDisplay.setCursor(DISPLAY_LOGO_TEXT_X, DISPLAY_LOGO_TEXT_Y);
  statusDisplay.print(F("Mault"));
}

void drawStatusDisplaySessionStats() {
  statusDisplay.setTextSize(1);
  statusDisplay.setCursor(0, 0);
  statusDisplay.print(F("Session cards"));
  statusDisplay.setTextSize(2);
  statusDisplay.setCursor(0, 10);
  statusDisplay.print(statusDisplayShownCount);
  statusDisplay.setTextSize(1);
  statusDisplay.setCursor(0, 29);
  statusDisplay.print(statusDisplayShownRate);
}

#if BLE_SUPPORTED
void storeConnectQrCode(esp_qrcode_handle_t qrcode) {
  int size = esp_qrcode_get_size(qrcode);
  if (size > DISPLAY_QR_MAX_SIZE) return;
  for (int y = 0; y < size; y++) {
    for (int x = 0; x < size; x++) {
      connectQrModules[y * size + x] = esp_qrcode_get_module(qrcode, x, y);
    }
  }
  connectQrSize = size;
}

// Built on first use: deviceId is only known late in setup().
bool connectQrCodeReady() {
  if (connectQrSize > 0) return true;
  if (connectQrFailed || deviceId[0] == '\0') return false;
  char link[DISPLAY_LINE_LENGTH * 2];
  snprintf(link, sizeof(link), SORTER_CONNECT_LINK_PREFIX "%s", deviceId);
  esp_qrcode_config_t config = {};
  config.display_func = storeConnectQrCode;
  config.max_qrcode_version = DISPLAY_QR_MAX_VERSION;
  config.qrcode_ecc_level = ESP_QRCODE_ECC_LOW;
  connectQrFailed = esp_qrcode_generate(&config, link) != ESP_OK || connectQrSize == 0;
  return connectQrSize > 0;
}

// Shown while the sorter waits for the app over Bluetooth. USB counts as in
// use only once a command arrived over it, because (bool)Serial stays true on
// boards that power from a USB port with nothing listening.
bool showsConnectQrCode() {
  if (!bleIsAdvertising()) return false;
#if WIFI_SUPPORTED
  if (cloudIsConnected()) return false;
#endif
  if (lastCommandTransport == TRANSPORT_USB && (bool)Serial) return false;
  return connectQrCodeReady();
}

void drawConnectQrCode() {
  int side = (connectQrSize + 2 * DISPLAY_QR_QUIET_MODULES) * DISPLAY_QR_SCALE;
  int top = (DISPLAY_HEIGHT - side) / 2;
  int origin = DISPLAY_QR_QUIET_MODULES * DISPLAY_QR_SCALE;
  statusDisplay.fillRect(0, top, side, side, SSD1306_WHITE);
  for (int y = 0; y < connectQrSize; y++) {
    for (int x = 0; x < connectQrSize; x++) {
      if (!connectQrModules[y * connectQrSize + x]) continue;
      statusDisplay.fillRect(origin + x * DISPLAY_QR_SCALE, top + origin + y * DISPLAY_QR_SCALE,
                             DISPLAY_QR_SCALE, DISPLAY_QR_SCALE, SSD1306_BLACK);
    }
  }
  int textX = side + DISPLAY_QR_TEXT_GAP;
  statusDisplay.setTextSize(1);
  statusDisplay.setCursor(textX, 4);
  statusDisplay.print(F("Scan with"));
  statusDisplay.setCursor(textX, 14);
  statusDisplay.print(F("the Mault"));
  statusDisplay.setCursor(textX, 24);
  statusDisplay.print(F("app"));
  statusDisplay.setCursor(textX, 45);
  statusDisplay.print(deviceId);
  statusDisplay.setCursor(textX, 56);
  statusDisplay.print(statusDisplayShownLeds);
}
#else
bool showsConnectQrCode() { return false; }
void drawConnectQrCode() {}
#endif

void drawStatusDisplay(bool showsLogo) {
  statusDisplay.clearDisplay();
  if (statusDisplayShownQr) {
    drawConnectQrCode();
    statusDisplay.display();
    return;
  }
  if (showsLogo) {
    drawStatusDisplayLogo();
  } else {
    drawStatusDisplaySessionStats();
  }
  statusDisplay.setTextSize(1);
  statusDisplay.drawFastHLine(0, 40, DISPLAY_WIDTH, SSD1306_WHITE);
  statusDisplay.setCursor(0, 45);
  statusDisplay.print(statusDisplayShownConnection);
  statusDisplay.setCursor(0, 56);
  statusDisplay.print(statusDisplayShownLeds);
  statusDisplay.display();
}

void displayTick() {
  if (!statusDisplayPresent || millis() - statusDisplayLastRefreshAt < DISPLAY_REFRESH_MS) return;
  statusDisplayLastRefreshAt = millis();

  bool showsQr = showsConnectQrCode();
  uint8_t transport = connectedTransport();
  if (transport == TRANSPORT_NONE) {
    appSessionCards = DISPLAY_NO_VALUE;
    appCardsPerHour = DISPLAY_NO_VALUE;
  }
  char count[DISPLAY_LINE_LENGTH];
  char rate[DISPLAY_LINE_LENGTH];
  char connection[DISPLAY_LINE_LENGTH];
  char leds[DISPLAY_LINE_LENGTH];
  formatDisplayValue(count, sizeof(count), appSessionCards, "");
  formatDisplayValue(rate, sizeof(rate), appCardsPerHour, " cards/hour");
  snprintf(connection, sizeof(connection), "%s", transportLabel(transport));
  snprintf(leds, sizeof(leds), "LEDs %s", ledsLit() ? "on" : "off");
  if (showsQr == statusDisplayShownQr && strcmp(count, statusDisplayShownCount) == 0 &&
      strcmp(rate, statusDisplayShownRate) == 0 &&
      strcmp(connection, statusDisplayShownConnection) == 0 &&
      strcmp(leds, statusDisplayShownLeds) == 0) {
    return;
  }
  strcpy(statusDisplayShownCount, count);
  strcpy(statusDisplayShownRate, rate);
  strcpy(statusDisplayShownConnection, connection);
  strcpy(statusDisplayShownLeds, leds);
  statusDisplayShownQr = showsQr;
  drawStatusDisplay(appCardsPerHour == DISPLAY_NO_VALUE);
}

#else

void displayInit() {}
void displayTick() {}

#endif
