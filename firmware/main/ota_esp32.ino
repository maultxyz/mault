// Wi-Fi firmware updates for ESP32 builds (2.18.0+), see PROTOCOL.md's
// otaUpdate. The board downloads the same merged image the browser flasher
// writes, from its own server, so a phone over Bluetooth or a browser over
// the Wi-Fi remote can update it without a USB cable.
//
// The merged image holds the bootloader, the partition table and the app at
// OTA_APP_OFFSET. Only the app goes into the spare OTA slot: the download
// skips to it and stops once the app image ends (its segment headers give
// its length), so it never reads the 4 MB file's erased tail. Update.end()
// runs ESP-IDF's image check (checksum, appended SHA-256, chip ID) before it
// switches the boot slot, so a cut-off or wrong download never boots.
//
// Only an http(s) URL on the host the sorter's server link points at is
// accepted, so a stranger over Bluetooth can't install firmware from
// anywhere else.
//
// The board restarts into the new firmware once nothing has run for
// OTA_IDLE_BEFORE_RESTART_MS. That boot is marked pending: if it then resets
// abnormally ABNORMAL_SAFE_BOOTS times in a row before ABNORMAL_STABLE_UPTIME_MS
// of uptime, setup() switches back to the previous slot.
//
// The download runs in its own FreeRTOS task, like the Wi-Fi link, so a
// slow network never stretches servo timings or starves the loop watchdog.
#if WIFI_BACKEND_ESP32
#include <HTTPClient.h>
#include <Update.h>
#include <esp_ota_ops.h>

#define OTA_URL_MAX 160
#define OTA_APP_OFFSET 0x10000
#define OTA_IMAGE_MAGIC 0xE9
#define OTA_IMAGE_HEADER_LENGTH 24
#define OTA_IMAGE_HASH_APPENDED_OFFSET 23
#define OTA_IMAGE_SEGMENT_HEADER_LENGTH 8
#define OTA_IMAGE_MAX_SEGMENTS 16
#define OTA_IMAGE_HASH_LENGTH 32
#define OTA_CHUNK_BYTES 1024
#define OTA_HTTP_TIMEOUT_MS 15000
#define OTA_TASK_STACK 12288
#define OTA_IDLE_BEFORE_RESTART_MS 2000
#define OTA_PREFS_NAMESPACE "ota"

#define OTA_IDLE 0
#define OTA_DOWNLOADING 1
#define OTA_READY 2
#define OTA_FAILED 3
#define OTA_ROLLED_BACK 4

volatile uint8_t otaState = OTA_IDLE;
volatile uint8_t otaProgressPercent = 0;
const char* volatile otaError = "";
char otaUrl[OTA_URL_MAX + 1];
size_t otaExpectedAppBytes = 0;
uint8_t otaChunk[OTA_CHUNK_BYTES];
bool otaPendingConfirm = false;

const char* otaStateName() {
  switch (otaState) {
    case OTA_DOWNLOADING: return "downloading";
    case OTA_READY: return "ready";
    case OTA_FAILED: return "failed";
    case OTA_ROLLED_BACK: return "rolled_back";
    default: return "idle";
  }
}

void printOtaStatus(Print& reply) {
  reply.print(F(",\"ota\":\""));
  reply.print(otaStateName());
  reply.write('"');
  if (otaState == OTA_DOWNLOADING) {
    reply.print(F(",\"otaProgress\":"));
    reply.print(otaProgressPercent);
  }
  if (otaState == OTA_FAILED) {
    reply.print(F(",\"otaError\":\""));
    reply.print((const char*)otaError);
    reply.write('"');
  }
}

// Runs from setup() right after trackAbnormalBoots().
void otaCheckPendingBoot() {
  Preferences prefs;
  if (!prefs.begin(OTA_PREFS_NAMESPACE, false)) return;
  bool pending = prefs.getBool("pending", false);
  if (prefs.getBool("rolledBack", false)) {
    otaState = OTA_ROLLED_BACK;
    prefs.remove("rolledBack");
  }
  if (pending && bootingAfterRepeatedAbnormalResets()) {
    const esp_partition_t* previous = esp_ota_get_next_update_partition(nullptr);
    prefs.remove("pending");
    if (previous && esp_ota_set_boot_partition(previous) == ESP_OK) {
      prefs.putBool("rolledBack", true);
      prefs.end();
      ESP.restart();
    }
  }
  otaPendingConfirm = pending;
  prefs.end();
}

void otaSetPending(bool pending) {
  Preferences prefs;
  if (!prefs.begin(OTA_PREFS_NAMESPACE, false)) return;
  if (pending) {
    prefs.putBool("pending", true);
  } else {
    prefs.remove("pending");
  }
  prefs.end();
}

void otaFail(const char* error) {
  if (Update.isRunning()) Update.abort();
  otaError = error;
  otaState = OTA_FAILED;
}

bool otaReadExact(NetworkClient* stream, uint8_t* buffer, size_t length) {
  return stream->readBytes(buffer, length) == length;
}

bool otaCopy(NetworkClient* stream, size_t length, size_t& written) {
  while (length > 0) {
    size_t part = length < OTA_CHUNK_BYTES ? length : OTA_CHUNK_BYTES;
    if (!otaReadExact(stream, otaChunk, part)) return false;
    if (Update.write(otaChunk, part) != part) return false;
    written += part;
    length -= part;
    if (otaExpectedAppBytes > 0) {
      otaProgressPercent = (uint8_t)min((size_t)99, written * 100 / otaExpectedAppBytes);
    }
  }
  return true;
}

void otaDownload() {
  NetworkClientSecure tlsClient;
  NetworkClient plainClient;
  bool secure = strncmp(otaUrl, "https://", 8) == 0;
  if (secure) {
    tlsClient.setCACertBundle(x509_crt_bundle_start,
                              x509_crt_bundle_end - x509_crt_bundle_start);
  }
  HTTPClient http;
  http.setTimeout(OTA_HTTP_TIMEOUT_MS);
  if (!http.begin(secure ? (NetworkClient&)tlsClient : plainClient, otaUrl)) {
    otaFail("download_failed");
    return;
  }
  int status = http.GET();
  if (status != HTTP_CODE_OK) {
    http.end();
    otaFail("download_failed");
    return;
  }
  NetworkClient* stream = http.getStreamPtr();
  stream->Stream::setTimeout(OTA_HTTP_TIMEOUT_MS);

  uint8_t first = 0;
  if (!otaReadExact(stream, &first, 1) || first != OTA_IMAGE_MAGIC) {
    http.end();
    otaFail("invalid_image");
    return;
  }
  size_t skip = OTA_APP_OFFSET - 1;
  while (skip > 0) {
    size_t part = skip < OTA_CHUNK_BYTES ? skip : OTA_CHUNK_BYTES;
    if (!otaReadExact(stream, otaChunk, part)) {
      http.end();
      otaFail("download_failed");
      return;
    }
    skip -= part;
  }

  uint8_t header[OTA_IMAGE_HEADER_LENGTH];
  if (!otaReadExact(stream, header, sizeof(header)) || header[0] != OTA_IMAGE_MAGIC ||
      header[1] == 0 || header[1] > OTA_IMAGE_MAX_SEGMENTS) {
    http.end();
    otaFail("invalid_image");
    return;
  }
  if (!Update.begin(UPDATE_SIZE_UNKNOWN, U_FLASH)) {
    http.end();
    otaFail("no_space");
    return;
  }
  size_t written = 0;
  if (Update.write(header, sizeof(header)) != sizeof(header)) {
    http.end();
    otaFail("write_failed");
    return;
  }
  written += sizeof(header);

  for (uint8_t segment = 0; segment < header[1]; segment++) {
    uint8_t segmentHeader[OTA_IMAGE_SEGMENT_HEADER_LENGTH];
    if (!otaReadExact(stream, segmentHeader, sizeof(segmentHeader)) ||
        Update.write(segmentHeader, sizeof(segmentHeader)) != sizeof(segmentHeader)) {
      http.end();
      otaFail("download_failed");
      return;
    }
    written += sizeof(segmentHeader);
    uint32_t segmentLength = (uint32_t)segmentHeader[4] | ((uint32_t)segmentHeader[5] << 8) |
                             ((uint32_t)segmentHeader[6] << 16) |
                             ((uint32_t)segmentHeader[7] << 24);
    if (segmentLength > Update.remaining() || !otaCopy(stream, segmentLength, written)) {
      http.end();
      otaFail("download_failed");
      return;
    }
  }
  // esptool pads to a 16-byte boundary with the checksum as its last byte,
  // then appends the image's SHA-256 when the header says so.
  size_t tail = 16 - (written % 16);
  if (header[OTA_IMAGE_HASH_APPENDED_OFFSET] == 1) tail += OTA_IMAGE_HASH_LENGTH;
  if (!otaCopy(stream, tail, written)) {
    http.end();
    otaFail("download_failed");
    return;
  }
  http.end();
  if (!Update.end(true)) {
    otaFail("verify_failed");
    return;
  }
  otaProgressPercent = 100;
  otaState = OTA_READY;
}

void otaTask(void*) {
  otaDownload();
  vTaskDelete(nullptr);
}

// The URL's host must be the one the sorter's server link points at.
bool otaUrlAllowed(const char* url) {
  const char* rest;
  if (strncmp(url, "https://", 8) == 0) {
    rest = url + 8;
  } else if (strncmp(url, "http://", 7) == 0) {
    rest = url + 7;
  } else {
    return false;
  }
  CloudSettings settings = currentCloudSettings();
  CloudUrl server;
  if (!settings.url[0] || !parseCloudUrl(settings.url, server)) return false;
  size_t hostLength = strlen(server.host);
  return strncmp(rest, server.host, hostLength) == 0 &&
         (rest[hostLength] == ':' || rest[hostLength] == '/');
}

// {"otaUpdate": {"url": "https://<server>/firmware/esp32-latest.bin"}}
bool handleOtaCommand(JsonDocument& doc, Print& reply) {
  if (doc["otaUpdate"].isNull()) return false;
  const char* url = doc["otaUpdate"]["url"] | "";
  if (otaState == OTA_DOWNLOADING || otaState == OTA_READY) {
    reply.println(F("{\"error\":\"ota_busy\",\"reason\":\"an update is already downloading\"}"));
    return true;
  }
  if (strlen(url) > OTA_URL_MAX || !otaUrlAllowed(url)) {
    reply.println(F("{\"error\":\"ota_url\",\"reason\":\"url must be http(s) on the sorter's own server\"}"));
    return true;
  }
  if (WiFi.status() != WL_CONNECTED) {
    reply.println(F("{\"error\":\"ota_unavailable\",\"reason\":\"the sorter isn't on Wi-Fi\"}"));
    return true;
  }
  strcpy(otaUrl, url);
  otaExpectedAppBytes = ESP.getSketchSize();
  otaProgressPercent = 0;
  otaError = "";
  otaState = OTA_DOWNLOADING;
  if (xTaskCreatePinnedToCore(otaTask, "ota", OTA_TASK_STACK, nullptr, 1, nullptr,
                              (ARDUINO_RUNNING_CORE + 1) % portNUM_PROCESSORS) != pdPASS) {
    otaFail("no_memory");
    reply.println(F("{\"error\":\"ota_unavailable\",\"reason\":\"not enough memory to start the update\"}"));
    return true;
  }
  reply.println(F("{\"status\":\"ok\",\"ota\":\"downloading\"}"));
  return true;
}

// From loop(): restarts into a downloaded update once the sorter is idle,
// and confirms a pending update once it has run long enough.
void otaPoll() {
  if (otaPendingConfirm && millis() > ABNORMAL_STABLE_UPTIME_MS) {
    otaPendingConfirm = false;
    otaSetPending(false);
  }
  if (otaState != OTA_READY || commandInProgress || overlappedRoutesActive()) return;
  if (millis() - lastCommandAt < OTA_IDLE_BEFORE_RESTART_MS) return;
  otaSetPending(true);
  stopFeeder();
  cutAllServoSignals();
  Serial.flush();
  delay(100);
  ESP.restart();
}
#endif  // WIFI_BACKEND_ESP32
