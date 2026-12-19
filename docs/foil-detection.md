# Foil detection by LED glints

How the glint check tells foil cards from plain ones, how to set it up, and why it replaced the nudge and color shift checks.

**In short:** on one sorter, over 252 cards measured with both checks, calibrated glint got about 3% of held-back cards wrong and color shift about 33%. Sorting 80 new cards with glint then gave 1 mistake in 78 checks. Glint needs calibrating on each sorter, and it hasn't been tested on a second one.

## Setup at a glance

The glint check is the only sorter foil check. The nudge and color shift checks were removed on December 19, 2026; the comparison below is why. The Magic printed foil star still works alongside it, on every device.

| | Glint |
|---|---|
| Idea | Lights one LED at a time and counts bright sparkles |
| Setup | Calibration on each sorter, locked camera exposure |
| Runs on | Desktop web and Electron |
| Firmware | 2.14.0+ |
| Feature flags | `foilLightingDetection` and `foilLightingCalibration` |
| Setting | **Settings > Scanning > Foil detection** |

It only runs when the finish is in doubt. A card that only exists as foil is saved as foil without a check. Phones and Raspberry Pi hosts don't run it.

## How glint works

Plain cards scatter light, so they look much the same whichever LED is on. Foil reflects it like many small mirrors, so each LED makes some spots flash to full brightness.

1. **Photograph.** With the card still, the sorter takes one photo with every LED off, then one for each chosen LED lit alone.
2. **Count.** In each lit photo it counts glint pixels: pixels at or near full brightness that were not already bright in the unlit photo. The unlit photo is what stops white card areas from counting.
3. **Decide.** It takes the photo with the most glints and divides that count by the number of pixels on the card face. At or above the sorter's threshold, the card is foil.

The check starts as soon as the card's outline is found, so it runs while the card is being identified. Without a result, for example because the camera exposure is on auto, the card is saved without a foil check. There is no other check to fall back to.

The code is in `packages/shared/src/`: `scan-foil-glint.ts` takes the photos, `foil-glint-detection.ts` counts and decides, and `foil-glint-calibration.ts` picks the settings.

## Calibration

Calibration is required. The built-in settings missed 96 of 123 foils on the test sorter.

1. On the **Camera** calibration page, lock the exposure and open **Foil detection calibration**.
2. Choose the exposures to measure. Fewer is faster.
3. Run a stack of foils, then a stack of plain cards.
4. Press **Use recommended settings**, then **Save**.

It tries every combination of two or more LEDs, plus the exposures, pixel levels and thresholds. The same card reads a little differently each time, so it picks the settings expected to make the fewest mistakes given that variation, not the ones that only just separate these cards.

Measured cards are kept for each sorter, so misread cards can be added later without starting again. The strictness slider moves only the threshold.

**Recalibrate after any lighting change**, such as adding or removing a shroud. Settings tuned before a shroud was added got 43 of 90 cards wrong afterwards.

## Compared with color shift (removed)

### Same cards, both checks

Two runs on December 16, 2026 measured 252 cards (123 foil, 129 plain) with both checks in the same pass. The color shift scores came from its shipped scan code, including its second look at unsure cards.

| Check | Foils missed (of 123) | Plain cards marked foil (of 129) | Wrong overall |
|---|---|---|---|
| Color shift, as shipped | 22 | 70 | 37% |
| Color shift, tuned for this sorter | 19 to 21 | 61 to 65 | 32% to 33% |
| Glint, built-in settings | 96 | 0 | 38% |
| **Glint, calibrated** | **2 to 5** | **3 to 5** | **2% to 3%** |

- **Held-back cards:** the tuned and calibrated rows were set on four fifths of the cards and scored on the rest, for every fifth. The ranges cover three random splits.
- **Unsure cards:** color shift flagged 46 of the 252 as unsure. It saves those as plain, so 18 of its 22 missed foils were at least flagged for review.

A better threshold can't rescue color shift here, because its foil and plain scores overlap. Picking one foil and one plain card at random, the foil scores higher 65% of the time with color shift at the scan exposure, and over 99% of the time with calibrated glint. A coin flip would be 50%.

### Sorting with glint

**New cards.** On December 17, the sorter ran 41 plain cards and 39 foils that weren't used to calibrate, all Pokémon. It checked 78 of them and got **77 right**:

| | Checked | Right | Wrong |
|---|---|---|---|
| Plain cards | 41 | 40 | 1, a Floette that scored 1.07 |
| Foils | 37 | 37 | None |

Scores are relative to the threshold, so 1.0 and above means foil. The other two cards were foils: an energy that only exists as foil, and a Rapidash that got no result and was saved as plain.

- **Repeatable:** running the same 80 cards again also gave 77 of 78 right. The Floette read correctly the second time, and an Eevee was wrong instead, at 1.04.
- **Weakest foils:** Trick or Trade cards scored as low as 1.22, close to the highest plain card at 1.07. Most other foils scored above 8.

**Cards used to calibrate.** Earlier that day, after recalibrating with the final capture code, the sorter read 104 plain cards and 71 foils with no mistakes:

| | Lowest | Middle | Highest |
|---|---|---|---|
| Plain cards | 0.00 | 0.12 | 0.93 |
| Foils | 3.15 | 11.83 | 29.66 |

Another 18 cards only exist as foil, so they weren't checked. The plain cards were the ones used to calibrate, and at least some of the foils were too, so this only shows that calibration carries over to real sorting.

Holding back cards from that newer calibration (118 foils, 145 plain) gave 4 to 8 mistakes in 263, or 2% to 3%.

An earlier version did worse: on December 16 it marked 28 of 168 plain cards as foil. Calibration and scanning took their photos differently, and the threshold sat too close to the plain cards. They now share one capture routine, and the recommendation leaves more room.

### Time per card

In the earlier December 17 sort, cards with a glint check (five LEDs) took a median of 4.7 seconds, against 2.9 seconds for foil-only cards that skipped it. That is about **1.8 seconds more per card**. The later sort of new cards showed a similar gap, 3.9 against 2.1 seconds. Fewer LEDs should take less.

Color shift wasn't timed in a real sort. Its fixed waits alone add at least 0.8 seconds, or 1.6 seconds when it takes a second look.

## Limits

- **One sorter.** Every number here comes from one machine: an Uno R4 WiFi with a shroud, one webcam and a WS2812B RGB strip on a custom firmware build. Release firmware is built for RGBW strips. Color shift may do better on other hardware.
- **Weak foils.** Four foils in the newer calibration still read below the threshold: two Magic cards (a Plains and a Sacred Foundry), a Cyndaquil and a Froslass ex. Trick or Trade cards pass only narrowly. Dark or lightly foiled cards look like the weak spot.
- **No result means plain.** A card whose check gives no result is saved as plain and isn't flagged for review.
- **No Pi host support.** A Raspberry Pi sorter has no look-based foil check at all now, only the printed star on Magic cards.
- **Single-game collections only.** Collections that sort by game skip the check.

## Before turning it on for everyone

Calibrate and test it on a second sorter, and with games other than Pokémon.
