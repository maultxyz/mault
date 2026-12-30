// LED strip: one 8-LED RGBW NeoPixel (SK6812) strip on one data pin, strip 1
// in the protocol, pixels 0-7. Each LED keeps
// its own on/off, red, green, blue and white levels and a brightness that
// scales all four channels of that pixel only, so the library's global
// setBrightness() stays at full and one LED can be dimmed without touching
// the others. Everything starts off at boot and nothing is persisted. See
// PROTOCOL.md (setLed, getLeds, ledEffect).
//
// ledEffect plays a sequence of up to 8 steps on top of the per-LED state,
// then shows that state again. Each step lights a chosen set of LEDs in one
// color (solid, blink, pulse, or a fade from whatever each LED showed when
// the step began) for its duration; LEDs outside a step's set show the
// per-LED state. setLed during an effect only changes what comes back
// afterwards. Frames are drawn from loop() and waitMs(), so effects keep
// animating while a route runs. Steps arrive packed as hex (see
// handleLedEffect) so a full sequence fits in one MAX_CMD_LEN line.
//
// GPIO 14 on every board: free on the ESP32-S3 (IR uses 4-7, 15, 16, I2C
// 8/9) and classic ESP32 (not strapping or flash); on the Uno R4 it's A0.

#define LED_DATA_PIN 14
#define LED_STRIP_COUNT 1
#define LEDS_PER_STRIP 8
#define LED_COUNT (LED_STRIP_COUNT * LEDS_PER_STRIP)
#define LED_CHANNEL_COUNT 4
#define LED_DEFAULT_WHITE 255
#define LED_DEFAULT_BRIGHTNESS 128
#define LED_EFFECT_SOLID 0
#define LED_EFFECT_BLINK 1
#define LED_EFFECT_PULSE 2
#define LED_EFFECT_FADE 3
#define LED_EFFECT_BLINK_PERIOD_MS 400
#define LED_EFFECT_PULSE_PERIOD_MS 1200
#define LED_EFFECT_FRAME_MS 20
#define LED_EFFECT_MAX_DURATION_MS 30000
#define LED_EFFECT_MAX_STEPS 8
#define LED_EFFECT_STEP_HEX_LENGTH 17

Adafruit_NeoPixel ledPixels(LED_COUNT, LED_DATA_PIN, NEO_GRBW + NEO_KHZ800);

const char* const LED_CHANNEL_KEYS[LED_CHANNEL_COUNT] = {"red", "green", "blue", "white"};

bool ledOn[LED_COUNT];
uint8_t ledChannels[LED_COUNT][LED_CHANNEL_COUNT];
uint8_t ledBrightness[LED_COUNT];

uint8_t ledFrame[LED_COUNT][LED_CHANNEL_COUNT];
uint8_t ledFadeFrom[LED_COUNT][LED_CHANNEL_COUNT];

bool ledEffectActive = false;
uint8_t ledEffectBrightness = 0;
uint8_t ledEffectStepCount = 0;
uint8_t ledEffectStepIndex = 0;
uint16_t ledEffectStepMask[LED_EFFECT_MAX_STEPS];
uint8_t ledEffectStepMode[LED_EFFECT_MAX_STEPS];
uint8_t ledEffectStepChannels[LED_EFFECT_MAX_STEPS][LED_CHANNEL_COUNT];
uint16_t ledEffectStepDurationMs[LED_EFFECT_MAX_STEPS];
unsigned long ledEffectStepStartedAt = 0;
unsigned long ledEffectLastFrameAt = 0;

uint8_t ledScaled(int pixel, int channel) {
  return (uint8_t)(((uint16_t)ledChannels[pixel][channel] * ledBrightness[pixel]) / 255);
}

uint8_t ledBaseLevel(int pixel, int channel) {
  return ledOn[pixel] ? ledScaled(pixel, channel) : 0;
}

uint8_t ledEffectLevel(uint8_t mode, unsigned long elapsed) {
  if (mode == LED_EFFECT_BLINK) {
    return (elapsed % LED_EFFECT_BLINK_PERIOD_MS) < LED_EFFECT_BLINK_PERIOD_MS / 2 ? 255 : 0;
  }
  if (mode == LED_EFFECT_PULSE) {
    unsigned long phase = elapsed % LED_EFFECT_PULSE_PERIOD_MS;
    unsigned long half = LED_EFFECT_PULSE_PERIOD_MS / 2;
    unsigned long rising = phase < half ? phase : LED_EFFECT_PULSE_PERIOD_MS - phase;
    return (uint8_t)((rising * 255) / half);
  }
  return 255;
}

uint8_t ledEffectTargetLevel(int step, int channel, uint8_t level) {
  uint16_t scale = ((uint16_t)ledEffectBrightness * level) / 255;
  return (uint8_t)(((uint16_t)ledEffectStepChannels[step][channel] * scale) / 255);
}

// An SK6812 RGBW LED draws roughly 15 mA per channel at full level, so 8 LEDs
// with every channel at 255 pull about half an amp from 5 V, enough to brown
// out a board sharing its supply with the servos. A frame whose channel
// levels add up past LED_POWER_BUDGET (two channels at full on every LED) is
// dimmed evenly to fit, keeping each color's ratios. ledFrame keeps the
// undimmed levels, so fades still start from what was asked for.
#define LED_POWER_BUDGET (2UL * 255 * LED_COUNT)

void ledsPushFrame() {
  unsigned long total = 0;
  for (int pixel = 0; pixel < LED_COUNT; pixel++) {
    for (int channel = 0; channel < LED_CHANNEL_COUNT; channel++) total += ledFrame[pixel][channel];
  }
  for (int pixel = 0; pixel < LED_COUNT; pixel++) {
    uint8_t out[LED_CHANNEL_COUNT];
    for (int channel = 0; channel < LED_CHANNEL_COUNT; channel++) {
      unsigned long level = ledFrame[pixel][channel];
      out[channel] = total > LED_POWER_BUDGET ? (uint8_t)(level * LED_POWER_BUDGET / total)
                                              : (uint8_t)level;
    }
    ledPixels.setPixelColor(pixel, out[0], out[1], out[2], out[3]);
  }
  ledPixels.show();
}

void ledsShowEffectFrame(unsigned long elapsed) {
  int step = ledEffectStepIndex;
  uint8_t mode = ledEffectStepMode[step];
  uint8_t level = ledEffectLevel(mode, elapsed);
  unsigned long duration = ledEffectStepDurationMs[step];
  unsigned long progress = elapsed < duration ? elapsed : duration;
  for (int pixel = 0; pixel < LED_COUNT; pixel++) {
    bool inStep = (ledEffectStepMask[step] >> pixel) & 1;
    for (int channel = 0; channel < LED_CHANNEL_COUNT; channel++) {
      if (!inStep) {
        ledFrame[pixel][channel] = ledBaseLevel(pixel, channel);
      } else if (mode == LED_EFFECT_FADE) {
        long from = ledFadeFrom[pixel][channel];
        long to = ledEffectTargetLevel(step, channel, 255);
        ledFrame[pixel][channel] = (uint8_t)(from + ((to - from) * (long)progress) / (long)duration);
      } else {
        ledFrame[pixel][channel] = ledEffectTargetLevel(step, channel, level);
      }
    }
  }
  ledsPushFrame();
}

void ledsBeginEffectStep(unsigned long startedAt) {
  memcpy(ledFadeFrom, ledFrame, sizeof(ledFrame));
  ledEffectStepStartedAt = startedAt;
}

void ledsShow() {
  if (ledEffectActive) {
    ledsShowEffectFrame(millis() - ledEffectStepStartedAt);
    return;
  }
  for (int pixel = 0; pixel < LED_COUNT; pixel++) {
    for (int channel = 0; channel < LED_CHANNEL_COUNT; channel++) {
      ledFrame[pixel][channel] = ledBaseLevel(pixel, channel);
    }
  }
  ledsPushFrame();
}

void ledsTick() {
  if (!ledEffectActive) return;
  unsigned long now = millis();
  while (now - ledEffectStepStartedAt >= ledEffectStepDurationMs[ledEffectStepIndex]) {
    unsigned long stepEndedAt = ledEffectStepStartedAt + ledEffectStepDurationMs[ledEffectStepIndex];
    ledEffectStepIndex++;
    if (ledEffectStepIndex >= ledEffectStepCount) {
      ledEffectActive = false;
      ledsShow();
      return;
    }
    ledsBeginEffectStep(stepEndedAt);
  }
  if (now - ledEffectLastFrameAt < LED_EFFECT_FRAME_MS) return;
  ledEffectLastFrameAt = now;
  ledsShowEffectFrame(now - ledEffectStepStartedAt);
}

int hexNibble(char c) {
  if (c >= '0' && c <= '9') return c - '0';
  if (c >= 'a' && c <= 'f') return c - 'a' + 10;
  if (c >= 'A' && c <= 'F') return c - 'A' + 10;
  return -1;
}

long hexValue(const char* text, int length) {
  long value = 0;
  for (int i = 0; i < length; i++) {
    int nibble = hexNibble(text[i]);
    if (nibble < 0) return -1;
    value = (value << 4) | nibble;
  }
  return value;
}

// {"ledEffect": {"brightness": 200, "steps": "ffff1ff00000005dc..."}}
// steps is up to 8 steps of 17 hex digits each, back to back:
// 4 LED mask (bit 0 = LED 1, bit 7 = LED 8), 1 effect
// (0 solid, 1 blink, 2 pulse, 3 fade), 8 red/green/blue/white levels and
// 4 duration in ms (1 to 10000). The steps run in order for at most
// 30000 ms in total. Empty steps ends a running effect.
void handleLedEffect(JsonObject request, Print& reply) {
  const char* steps = request["steps"] | "";
  size_t length = strlen(steps);
  if (length % LED_EFFECT_STEP_HEX_LENGTH != 0 ||
      length / LED_EFFECT_STEP_HEX_LENGTH > LED_EFFECT_MAX_STEPS) {
    reply.println(F("{\"error\":\"steps must be up to 8 steps of 17 hex digits\"}"));
    return;
  }
  int brightness = request["brightness"] | LED_DEFAULT_BRIGHTNESS;
  if (brightness < 0 || brightness > 255) {
    reply.println(F("{\"error\":\"brightness must be 0 to 255\"}"));
    return;
  }
  int count = length / LED_EFFECT_STEP_HEX_LENGTH;
  uint16_t masks[LED_EFFECT_MAX_STEPS];
  uint8_t modes[LED_EFFECT_MAX_STEPS];
  uint8_t channels[LED_EFFECT_MAX_STEPS][LED_CHANNEL_COUNT];
  uint16_t durations[LED_EFFECT_MAX_STEPS];
  unsigned long totalMs = 0;
  for (int step = 0; step < count; step++) {
    const char* text = steps + step * LED_EFFECT_STEP_HEX_LENGTH;
    long mask = hexValue(text, 4);
    long mode = hexValue(text + 4, 1);
    long duration = hexValue(text + 13, 4);
    if (mask <= 0 || mask >= (1L << LED_COUNT) || mode < 0 || mode > LED_EFFECT_FADE ||
        duration < 1 || duration > 10000) {
      reply.println(F("{\"error\":\"invalid step\"}"));
      return;
    }
    for (int channel = 0; channel < LED_CHANNEL_COUNT; channel++) {
      long value = hexValue(text + 5 + channel * 2, 2);
      if (value < 0) {
        reply.println(F("{\"error\":\"invalid step\"}"));
        return;
      }
      channels[step][channel] = (uint8_t)value;
    }
    masks[step] = (uint16_t)mask;
    modes[step] = (uint8_t)mode;
    durations[step] = (uint16_t)duration;
    totalMs += duration;
  }
  if (totalMs > LED_EFFECT_MAX_DURATION_MS) {
    reply.println(F("{\"error\":\"steps must add up to 30000 ms or less\"}"));
    return;
  }
  for (int step = 0; step < count; step++) {
    ledEffectStepMask[step] = masks[step];
    ledEffectStepMode[step] = modes[step];
    for (int channel = 0; channel < LED_CHANNEL_COUNT; channel++) {
      ledEffectStepChannels[step][channel] = channels[step][channel];
    }
    ledEffectStepDurationMs[step] = durations[step];
  }
  ledEffectStepCount = (uint8_t)count;
  ledEffectStepIndex = 0;
  ledEffectBrightness = (uint8_t)brightness;
  ledEffectActive = count > 0;
  if (ledEffectActive) {
    ledsBeginEffectStep(millis());
    ledEffectLastFrameAt = ledEffectStepStartedAt;
  }
  ledsShow();
  reply.println(F("{\"status\":\"ok\"}"));
}

void ledsInit() {
  for (int pixel = 0; pixel < LED_COUNT; pixel++) {
    ledOn[pixel] = false;
    for (int channel = 0; channel < LED_CHANNEL_COUNT; channel++) {
      ledChannels[pixel][channel] = 0;
    }
    ledChannels[pixel][3] = LED_DEFAULT_WHITE;
    ledBrightness[pixel] = LED_DEFAULT_BRIGHTNESS;
  }
  ledPixels.begin();
  ledsShow();
}

void printLeds(Print& reply) {
  reply.print(F("{\"ledStrips\":"));
  reply.print(LED_STRIP_COUNT);
  reply.print(F(",\"ledsPerStrip\":"));
  reply.print(LEDS_PER_STRIP);
  reply.print(F(",\"leds\":["));
  for (int pixel = 0; pixel < LED_COUNT; pixel++) {
    if (pixel > 0) reply.write(',');
    reply.write('[');
    reply.print(ledOn[pixel] ? 1 : 0);
    for (int channel = 0; channel < LED_CHANNEL_COUNT; channel++) {
      reply.write(',');
      reply.print(ledChannels[pixel][channel]);
    }
    reply.write(',');
    reply.print(ledBrightness[pixel]);
    reply.write(']');
  }
  reply.println(F("]}"));
}

// {"setLed": {"strip": 1, "led": 3, "on": true, "red": 255, "green": 0,
//             "blue": 0, "white": 0, "brightness": 128}}
// strip is 1, led is 1-8 and optional (omitted = every LED on the strip).
// on and every level (0-255) are optional; only the ones given change.
// {"getLeds": true} reports every LED. Returns true when it handled the line.
bool handleLedCommand(JsonDocument& doc, Print& reply) {
  if (isTrue(doc["getLeds"])) {
    printLeds(reply);
    return true;
  }
  if (doc["ledEffect"].is<JsonObject>()) {
    handleLedEffect(doc["ledEffect"].as<JsonObject>(), reply);
    return true;
  }
  if (!doc["setLed"].is<JsonObject>()) return false;

  JsonObject request = doc["setLed"].as<JsonObject>();
  int strip = request["strip"] | 0;
  if (strip < 1 || strip > LED_STRIP_COUNT) {
    reply.println(F("{\"error\":\"strip must be 1\"}"));
    return true;
  }
  int firstLed = 1;
  int lastLed = LEDS_PER_STRIP;
  if (!request["led"].isNull()) {
    int led = request["led"] | 0;
    if (led < 1 || led > LEDS_PER_STRIP) {
      reply.println(F("{\"error\":\"led must be 1 to 8\"}"));
      return true;
    }
    firstLed = led;
    lastLed = led;
  }

  bool hasChannel[LED_CHANNEL_COUNT];
  int channelValue[LED_CHANNEL_COUNT];
  for (int channel = 0; channel < LED_CHANNEL_COUNT; channel++) {
    hasChannel[channel] = !request[LED_CHANNEL_KEYS[channel]].isNull();
    channelValue[channel] = request[LED_CHANNEL_KEYS[channel]] | 0;
    if (hasChannel[channel] && (channelValue[channel] < 0 || channelValue[channel] > 255)) {
      reply.print(F("{\"error\":\""));
      reply.print(LED_CHANNEL_KEYS[channel]);
      reply.println(F(" must be 0 to 255\"}"));
      return true;
    }
  }
  bool hasBrightness = !request["brightness"].isNull();
  int brightness = request["brightness"] | 0;
  if (hasBrightness && (brightness < 0 || brightness > 255)) {
    reply.println(F("{\"error\":\"brightness must be 0 to 255\"}"));
    return true;
  }
  bool hasOn = !request["on"].isNull();
  bool on = isTrue(request["on"]);

  for (int led = firstLed; led <= lastLed; led++) {
    int pixel = (strip - 1) * LEDS_PER_STRIP + (led - 1);
    if (hasOn) ledOn[pixel] = on;
    for (int channel = 0; channel < LED_CHANNEL_COUNT; channel++) {
      if (hasChannel[channel]) ledChannels[pixel][channel] = (uint8_t)channelValue[channel];
    }
    if (hasBrightness) ledBrightness[pixel] = (uint8_t)brightness;
  }
  ledsShow();
  reply.println(F("{\"status\":\"ok\"}"));
  return true;
}
