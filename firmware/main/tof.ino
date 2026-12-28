//Time-of-Flight (VL53L0X) sensors are behind one or two multiplexers. Includes a fallback to GPIO IR sensors when missing VL53L0X and mux channnel. 
// Channel map:
// Mux 0, ch 0-4 -> Modules 1 to 5
// Mux 0, ch 7 -> Hopper (Can keep original GPIO IR sensor Pin, IR_PIN_HOPPER, if port left empty)
// Mux 1, ch 0-4 -> Modules 6 to 10 (Optional second mux) (Not tested)

#define TOF_MUX_ADDR_MIN 0x70
#define TOF_MUX_ADDR_MAX 0x77
#define TOF_MAX_MUXES 2
#define TOF_I2C_ADDR 0x29
#define TOF_MODEL_ID_REG 0xC0
#define TOF_MODEL_ID_EXPECTED 0xEE
#define TOF_HOPPER_CHANNEL 7
#define TOF_SLOT_HOPPER MAX_MODULES
#define TOF_SLOT_COUNT (MAX_MODULES + 1)

// Defaults (used until changed via {"setToFConfig": {...}})
#define TOF_DEFAULT_PRESENT_THRESHOLD_MM 55
#define TOF_DEFAULT_CLEAR_THRESHOLD_MM 65
#define TOF_DEFAULT_TIMING_BUDGET_US 20000
#define TOF_DEFAULT_READ_TIMEOUT_MS 25
#define TOF_DEFAULT_STALE_MS 250
#define TOF_NO_TARGET_MM 8190

#define TOF_MIN_THRESHOLD_MM 10
#define TOF_MAX_THRESHOLD_MM 500
#define TOF_MIN_TIMING_BUDGET_US 20000UL
#define TOF_MAX_TIMING_BUDGET_US 200000UL
#define TOF_MIN_READ_TIMEOUT_MS 5
#define TOF_MAX_READ_TIMEOUT_MS 250
#define TOF_MIN_STALE_MS 50
#define TOF_MAX_STALE_MS 5000

#define TOF_RANGE_MIN_MM 4
#define TOF_RANGE_MAX_MM 15
#define TOF_RANGE_DEFAULT_LOWER_MM 5
#define TOF_RANGE_DEFAULT_UPPER_MM 8

struct TofConfig {
  uint16_t presentThresholdMm;
  uint16_t clearThresholdMm;
  uint32_t timingBudgetUs;
  uint16_t readTimeoutMs;
  uint16_t staleMs;
};

struct TofRanges {
  uint8_t enabled;
  uint8_t lower[TOF_SLOT_COUNT];
  uint8_t upper[TOF_SLOT_COUNT];
};

TofRanges tofRanges;

void resetTofRanges() {
  tofRanges.enabled = 0;
  for (int slot = 0; slot < TOF_SLOT_COUNT; slot++) {
    tofRanges.lower[slot] = TOF_RANGE_DEFAULT_LOWER_MM;
    tofRanges.upper[slot] = TOF_RANGE_DEFAULT_UPPER_MM;
  }
}

bool tofRangesValid() {
  if (tofRanges.enabled > 1) return false;
  for (int slot = 0; slot < TOF_SLOT_COUNT; slot++) {
    if (tofRanges.lower[slot] < TOF_RANGE_MIN_MM ||
        tofRanges.upper[slot] > TOF_RANGE_MAX_MM ||
        tofRanges.lower[slot] > tofRanges.upper[slot]) return false;
  }
  return true;
}

TofConfig tofConfig = {
  TOF_DEFAULT_PRESENT_THRESHOLD_MM,
  TOF_DEFAULT_CLEAR_THRESHOLD_MM,
  TOF_DEFAULT_TIMING_BUDGET_US,
  TOF_DEFAULT_READ_TIMEOUT_MS,
  TOF_DEFAULT_STALE_MS,
};

VL53L0X tofSensor;

uint8_t tofMuxAddrs[TOF_MAX_MUXES] = {0};
uint8_t tofMuxCount = 0;

bool tofSlotActive[TOF_SLOT_COUNT] = {false};
uint8_t tofSlotMux[TOF_SLOT_COUNT] = {0};
uint8_t tofSlotChannel[TOF_SLOT_COUNT] = {0};
uint16_t tofLastMm[TOF_SLOT_COUNT];
bool tofLastPresent[TOF_SLOT_COUNT] = {false};
unsigned long tofLastReadAt[TOF_SLOT_COUNT] = {0};

void resetTofConfigDefaults() {
  tofConfig.presentThresholdMm = TOF_DEFAULT_PRESENT_THRESHOLD_MM;
  tofConfig.clearThresholdMm = TOF_DEFAULT_CLEAR_THRESHOLD_MM;
  tofConfig.timingBudgetUs = TOF_DEFAULT_TIMING_BUDGET_US;
  tofConfig.readTimeoutMs = TOF_DEFAULT_READ_TIMEOUT_MS;
  tofConfig.staleMs = TOF_DEFAULT_STALE_MS;
}

void sanitizeTofConfig() {
  tofConfig.presentThresholdMm = constrain(tofConfig.presentThresholdMm,
                                           TOF_MIN_THRESHOLD_MM, TOF_MAX_THRESHOLD_MM);
  tofConfig.clearThresholdMm = constrain(tofConfig.clearThresholdMm,
                                         tofConfig.presentThresholdMm, TOF_MAX_THRESHOLD_MM);
  tofConfig.timingBudgetUs = constrain(tofConfig.timingBudgetUs,
                                       TOF_MIN_TIMING_BUDGET_US, TOF_MAX_TIMING_BUDGET_US);
  tofConfig.readTimeoutMs = constrain(tofConfig.readTimeoutMs,
                                      TOF_MIN_READ_TIMEOUT_MS, TOF_MAX_READ_TIMEOUT_MS);
  uint16_t minStale = (uint16_t)max((unsigned long)TOF_MIN_STALE_MS,
                                    (tofConfig.timingBudgetUs / 1000UL) * 3UL);
  tofConfig.staleMs = constrain(tofConfig.staleMs, minStale, (uint16_t)TOF_MAX_STALE_MS);
}

#if defined(ARDUINO_ARCH_ESP32)
#define TOF_PREFS_NAMESPACE "tof"
#define TOF_PREFS_KEY "cfg"
#define TOF_RANGES_PREFS_KEY "ranges"

void loadTofRanges() {
  resetTofRanges();
  Preferences prefs;
  if (!prefs.begin(TOF_PREFS_NAMESPACE, true)) return;
  if (prefs.getBytesLength(TOF_RANGES_PREFS_KEY) == sizeof(TofRanges)) {
    prefs.getBytes(TOF_RANGES_PREFS_KEY, &tofRanges, sizeof(TofRanges));
    if (!tofRangesValid()) resetTofRanges();
  }
  prefs.end();
}

bool storeTofRanges() {
  Preferences prefs;
  if (!prefs.begin(TOF_PREFS_NAMESPACE, false)) return false;
  bool written = prefs.putBytes(TOF_RANGES_PREFS_KEY, &tofRanges, sizeof(TofRanges)) == sizeof(TofRanges);
  prefs.end();
  return written;
}

void loadTofConfig() {
  Preferences prefs;
  if (!prefs.begin(TOF_PREFS_NAMESPACE, true)) return;
  if (prefs.getBytesLength(TOF_PREFS_KEY) == sizeof(TofConfig)) {
    prefs.getBytes(TOF_PREFS_KEY, &tofConfig, sizeof(TofConfig));
    sanitizeTofConfig();
  }
  prefs.end();
}

void storeTofConfig() {
  Preferences prefs;
  if (!prefs.begin(TOF_PREFS_NAMESPACE, false)) return;
  prefs.putBytes(TOF_PREFS_KEY, &tofConfig, sizeof(TofConfig));
  prefs.end();
}
#else
#define TOF_CONFIG_EEPROM_ADDR 1088
#define TOF_CONFIG_EEPROM_MAGIC 0xE3
#define TOF_CONFIG_EEPROM_LAYOUT 1
#define TOF_RANGES_EEPROM_ADDR 1120
#define TOF_RANGES_EEPROM_MAGIC 0xE4
#define TOF_RANGES_EEPROM_LAYOUT 1

void loadTofRanges() {
  resetTofRanges();
  if (EEPROM.read(TOF_RANGES_EEPROM_ADDR) != TOF_RANGES_EEPROM_MAGIC ||
      EEPROM.read(TOF_RANGES_EEPROM_ADDR + 1) != TOF_RANGES_EEPROM_LAYOUT) return;
  EEPROM.get(TOF_RANGES_EEPROM_ADDR + 2, tofRanges);
  if (!tofRangesValid()) resetTofRanges();
}

bool storeTofRanges() {
  writeEepromByte(TOF_RANGES_EEPROM_ADDR, 0);
  const uint8_t* bytes = (const uint8_t*)&tofRanges;
  for (size_t i = 0; i < sizeof(TofRanges); i++) {
    writeEepromByte(TOF_RANGES_EEPROM_ADDR + 2 + i, bytes[i]);
    feedWatchdog();
  }
  writeEepromByte(TOF_RANGES_EEPROM_ADDR + 1, TOF_RANGES_EEPROM_LAYOUT);
  writeEepromByte(TOF_RANGES_EEPROM_ADDR, TOF_RANGES_EEPROM_MAGIC);
  for (size_t i = 0; i < sizeof(TofRanges); i++) {
    if (EEPROM.read(TOF_RANGES_EEPROM_ADDR + 2 + i) != bytes[i]) return false;
  }
  return EEPROM.read(TOF_RANGES_EEPROM_ADDR) == TOF_RANGES_EEPROM_MAGIC;
}

void loadTofConfig() {
  if (EEPROM.read(TOF_CONFIG_EEPROM_ADDR) != TOF_CONFIG_EEPROM_MAGIC ||
      EEPROM.read(TOF_CONFIG_EEPROM_ADDR + 1) != TOF_CONFIG_EEPROM_LAYOUT) {
    return;
  }
  EEPROM.get(TOF_CONFIG_EEPROM_ADDR + 2, tofConfig);
  sanitizeTofConfig();
}

void storeTofConfig() {
  writeEepromByte(TOF_CONFIG_EEPROM_ADDR, 0);
  const uint8_t* bytes = (const uint8_t*)&tofConfig;
  for (size_t i = 0; i < sizeof(TofConfig); i++) {
    writeEepromByte(TOF_CONFIG_EEPROM_ADDR + 2 + i, bytes[i]);
    feedWatchdog();
  }
  writeEepromByte(TOF_CONFIG_EEPROM_ADDR + 1, TOF_CONFIG_EEPROM_LAYOUT);
  writeEepromByte(TOF_CONFIG_EEPROM_ADDR, TOF_CONFIG_EEPROM_MAGIC);
}
#endif

void tofDeselectAllMuxes() {
  for (uint8_t i = 0; i < tofMuxCount; i++) {
    Wire.beginTransmission(tofMuxAddrs[i]);
    Wire.write((uint8_t)0x00);
    Wire.endTransmission();
  }
}

bool tofSelectChannel(uint8_t muxAddr, uint8_t channel) {
  tofDeselectAllMuxes();
  Wire.beginTransmission(muxAddr);
  Wire.write((uint8_t)(1 << channel));
  return Wire.endTransmission() == 0;
}

bool probeI2cMux(uint8_t addr) {
  if (!i2cAddressAnswers(addr)) return false;

  Wire.beginTransmission(addr);
  Wire.write((uint8_t)0x01);
  if (Wire.endTransmission() != 0) return false;
  if (Wire.requestFrom(addr, (uint8_t)1) != 1 || Wire.read() != 0x01) return false;

  Wire.beginTransmission(addr);
  Wire.write((uint8_t)0x00);
  if (Wire.endTransmission() != 0) return false;
  if (Wire.requestFrom(addr, (uint8_t)1) != 1 || Wire.read() != 0x00) return false;

  return true;
}

bool probeVl53l0xOnCurrentChannel() {
  if (!i2cAddressAnswers(TOF_I2C_ADDR)) return false;
  Wire.beginTransmission(TOF_I2C_ADDR);
  Wire.write((uint8_t)TOF_MODEL_ID_REG);
  if (Wire.endTransmission(false) != 0) return false;
  if (Wire.requestFrom((uint8_t)TOF_I2C_ADDR, (uint8_t)1) != 1) return false;
  return Wire.read() == TOF_MODEL_ID_EXPECTED;
}

bool tofStartContinuousOnCurrentChannel() {
  tofSensor.setTimeout(tofConfig.readTimeoutMs);
  if (!tofSensor.init()) return false;
  tofSensor.setMeasurementTimingBudget(tofConfig.timingBudgetUs);
  tofSensor.startContinuous(0);
  return true;
}

void tofReapplySensorTiming() {
  for (int slot = 0; slot < TOF_SLOT_COUNT; slot++) {
    if (!tofSlotActive[slot]) continue;
    if (tofSelectChannel(tofSlotMux[slot], tofSlotChannel[slot])) {
      tofStartContinuousOnCurrentChannel();
      tofLastReadAt[slot] = millis();
    }
    feedWatchdog();
  }
  tofDeselectAllMuxes();
}

void tofInitSlot(int slot, uint8_t muxAddr, uint8_t channel) {
  if (!tofSelectChannel(muxAddr, channel)) return;
  if (!probeVl53l0xOnCurrentChannel()) return;
  if (!tofStartContinuousOnCurrentChannel()) return;

  tofSlotActive[slot] = true;
  tofSlotMux[slot] = muxAddr;
  tofSlotChannel[slot] = channel;
  tofLastMm[slot] = TOF_NO_TARGET_MM;
  tofLastPresent[slot] = false;
  tofLastReadAt[slot] = millis();
}

void tofInit() {
  loadTofConfig();
  loadTofRanges();
  tofMuxCount = 0;
  for (int s = 0; s < TOF_SLOT_COUNT; s++) {
    tofSlotActive[s] = false;
    tofLastPresent[s] = false;
    tofLastMm[s] = TOF_NO_TARGET_MM;
    tofLastReadAt[s] = 0;
  }

  for (uint8_t addr = TOF_MUX_ADDR_MIN; addr <= TOF_MUX_ADDR_MAX; addr++) {
    if (tofMuxCount >= TOF_MAX_MUXES) break;
    if (probeI2cMux(addr)) {
      tofMuxAddrs[tofMuxCount++] = addr;
    }
    feedWatchdog();
  }
  if (tofMuxCount == 0) return;

  tofDeselectAllMuxes();

  for (int m = 0; m < 5; m++) {
    tofInitSlot(m, tofMuxAddrs[0], (uint8_t)m);
    feedWatchdog();
  }
  tofInitSlot(TOF_SLOT_HOPPER, tofMuxAddrs[0], TOF_HOPPER_CHANNEL);
  feedWatchdog();

  if (tofMuxCount >= 2) {
    for (int m = 5; m < MAX_MODULES; m++) {
      tofInitSlot(m, tofMuxAddrs[1], (uint8_t)(m - 5));
      feedWatchdog();
    }
  }

  tofDeselectAllMuxes();
}

uint16_t tofReadSlotMm(int slot) {
  if (!tofSlotActive[slot]) return TOF_NO_TARGET_MM;
  if (!tofSelectChannel(tofSlotMux[slot], tofSlotChannel[slot])) {
    if (tofRanges.enabled && millis() - tofLastReadAt[slot] > tofConfig.staleMs) {
      tofLastMm[slot] = TOF_NO_TARGET_MM;
    }
    tofDeselectAllMuxes();
    return tofLastMm[slot];
  }

  uint8_t status = tofSensor.readReg(0x13);
  if ((status & 0x07) != 0) {
    uint16_t mm = tofSensor.readReg16Bit(0x1E);
    tofSensor.writeReg(0x0B, 0x01);
    if (mm > 0 || tofRanges.enabled) {
      tofLastMm[slot] = mm;
      tofLastReadAt[slot] = millis();
    }
  } else if (millis() - tofLastReadAt[slot] > tofConfig.staleMs) {
    tofLastReadAt[slot] = millis();
    if (tofRanges.enabled) tofLastMm[slot] = TOF_NO_TARGET_MM;
    if (probeVl53l0xOnCurrentChannel()) {
      tofStartContinuousOnCurrentChannel();
    }
  }

  tofDeselectAllMuxes();
  return tofLastMm[slot];
}

bool tofSlotPresent(int slot) {
  uint16_t mm = tofReadSlotMm(slot);
  if (tofRanges.enabled) {
    return mm >= tofRanges.lower[slot] && mm <= tofRanges.upper[slot];
  }
  if (tofLastPresent[slot]) {
    if (mm > tofConfig.clearThresholdMm) tofLastPresent[slot] = false;
  } else {
    if (mm > 0 && mm < tofConfig.presentThresholdMm) tofLastPresent[slot] = true;
  }
  return tofLastPresent[slot];
}

bool tofModuleActive(int module) {
  return module >= 1 && module <= MAX_MODULES && tofSlotActive[module - 1];
}

bool tofModulePresent(int module) {
  return tofSlotPresent(module - 1);
}

bool tofHopperActive() {
  return tofSlotActive[TOF_SLOT_HOPPER];
}

bool tofHopperPresent() {
  return tofSlotPresent(TOF_SLOT_HOPPER);
}

uint8_t tofMuxCountValue() {
  return tofMuxCount;
}

int tofActiveModuleCount() {
  int count = 0;
  for (int m = 0; m < MAX_MODULES; m++) {
    if (tofSlotActive[m]) count++;
  }
  return count;
}

void printTofConfig(Print& reply) {
  reply.print(F("{\"status\":\"ok\",\"presentThresholdMm\":"));
  reply.print(tofConfig.presentThresholdMm);
  reply.print(F(",\"clearThresholdMm\":"));
  reply.print(tofConfig.clearThresholdMm);
  reply.print(F(",\"timingBudgetUs\":"));
  reply.print(tofConfig.timingBudgetUs);
  reply.print(F(",\"readTimeoutMs\":"));
  reply.print(tofConfig.readTimeoutMs);
  reply.print(F(",\"staleMs\":"));
  reply.print(tofConfig.staleMs);
  reply.println(F("}"));
}

bool handleTofCommand(JsonDocument& doc, Print& reply) {
  if (isTrue(doc["enableToFRanges"])) {
    if (!tofRanges.enabled) {
      tofRanges.enabled = 1;
      if (!storeTofRanges()) {
        tofRanges.enabled = 0;
        reply.println(F("{\"error\":\"could not save ToF ranges\"}"));
        return true;
      }
    }
    reply.println(F("{\"status\":\"ok\"}"));
    return true;
  }

  if (doc["setToFRange"].is<JsonObject>()) {
    JsonObjectConst cfg = doc["setToFRange"];
    if (!tofRanges.enabled || !cfg["module"].is<int>() ||
        !cfg["lower"].is<int>() || !cfg["upper"].is<int>()) {
      reply.println(F("{\"error\":\"invalid ToF range\"}"));
      return true;
    }
    int module = cfg["module"].as<int>();
    int lower = cfg["lower"].as<int>();
    int upper = cfg["upper"].as<int>();
    if (module < 0 || module > maxModuleForOffset() ||
        lower < TOF_RANGE_MIN_MM || upper > TOF_RANGE_MAX_MM || lower > upper) {
      reply.println(F("{\"error\":\"invalid ToF range\"}"));
      return true;
    }
    int slot = module == 0 ? TOF_SLOT_HOPPER : module - 1;
    if (!tofSlotActive[slot]) {
      reply.println(F("{\"error\":\"ToF sensor not detected\"}"));
      return true;
    }
    uint8_t oldLower = tofRanges.lower[slot];
    uint8_t oldUpper = tofRanges.upper[slot];
    tofRanges.lower[slot] = (uint8_t)lower;
    tofRanges.upper[slot] = (uint8_t)upper;
    if (!storeTofRanges()) {
      tofRanges.lower[slot] = oldLower;
      tofRanges.upper[slot] = oldUpper;
      reply.println(F("{\"error\":\"could not save ToF range\"}"));
      return true;
    }
    reply.println(F("{\"status\":\"ok\"}"));
    return true;
  }

  if (isTrue(doc["getToFRanges"])) {
    reply.print(F("{\"status\":\"ok\",\"enabled\":"));
    printBool(tofRanges.enabled, reply);
    reply.print(F(",\"modules\":["));
    for (int module = 1; module <= maxModuleForOffset(); module++) {
      if (module > 1) reply.write(',');
      int slot = module - 1;
      reply.write('[');
      printBool(tofSlotActive[slot], reply);
      reply.write(',');
      reply.print(tofRanges.lower[slot]);
      reply.write(',');
      reply.print(tofRanges.upper[slot]);
      reply.write(']');
    }
    reply.print(F("],\"hopper\":["));
    printBool(tofHopperActive(), reply);
    reply.write(',');
    reply.print(tofRanges.lower[TOF_SLOT_HOPPER]);
    reply.write(',');
    reply.print(tofRanges.upper[TOF_SLOT_HOPPER]);
    reply.println(F("]}"));
    return true;
  }

  if (isTrue(doc["getToFConfig"])) {
    printTofConfig(reply);
    return true;
  }

  if (doc["setToFConfig"].is<JsonObject>()) {
    JsonObjectConst cfg = doc["setToFConfig"];
    uint32_t prevBudget = tofConfig.timingBudgetUs;
    uint16_t prevTimeout = tofConfig.readTimeoutMs;

    if (isTrue(cfg["reset"])) {
      resetTofConfigDefaults();
    }
    if (!cfg["presentThresholdMm"].isNull()) {
      tofConfig.presentThresholdMm = cfg["presentThresholdMm"].as<uint16_t>();
    }
    if (!cfg["clearThresholdMm"].isNull()) {
      tofConfig.clearThresholdMm = cfg["clearThresholdMm"].as<uint16_t>();
    }
    if (!cfg["timingBudgetUs"].isNull()) {
      tofConfig.timingBudgetUs = cfg["timingBudgetUs"].as<uint32_t>();
    }
    if (!cfg["readTimeoutMs"].isNull()) {
      tofConfig.readTimeoutMs = cfg["readTimeoutMs"].as<uint16_t>();
    }
    if (!cfg["staleMs"].isNull()) {
      tofConfig.staleMs = cfg["staleMs"].as<uint16_t>();
    }

    sanitizeTofConfig();
    storeTofConfig();
    if (tofConfig.timingBudgetUs != prevBudget || tofConfig.readTimeoutMs != prevTimeout) {
      tofReapplySensorTiming();
    }
    printTofConfig(reply);
    return true;
  }

  if (!isTrue(doc["readToF"])) return false;
  reply.print(F("{\"status\":\"ok\",\"muxes\":["));
  for (uint8_t i = 0; i < tofMuxCount; i++) {
    if (i > 0) reply.write(',');
    reply.print(tofMuxAddrs[i]);
  }
  reply.print(F("],\"mm\":["));
  for (int m = 1; m <= maxModuleForOffset(); m++) {
    if (m > 1) reply.write(',');
    if (tofModuleActive(m)) {
      reply.print(tofReadSlotMm(m - 1));
    } else {
      reply.print(F("null"));
    }
  }
  reply.print(F("],\"hopperMm\":"));
  if (tofHopperActive()) {
    reply.print(tofReadSlotMm(TOF_SLOT_HOPPER));
  } else {
    reply.print(F("null"));
  }
  reply.println(F("}"));
  return true;
}