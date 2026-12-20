# Foil detection by LED color shift

How the sorter's LED check tells foil cards from plain ones, and how to set it up.

**In short:** the check photographs the card under single LEDs and marks it foil when its colors change from one LED to the next. It needs calibrating on each sorter and hasn't been measured on real cards yet.

## Setup at a glance

The color shift check is the only sorter foil check. The earlier LED check, the nudge and the older color shift check were removed in December 2026. The Magic printed foil star still works alongside it, on every device.

| | Color shift |
|---|---|
| Idea | Lights one LED at a time and compares the card's colors between the photos |
| Setup | Calibration on each sorter, locked camera exposure |
| Runs on | Desktop web and Electron |
| Firmware | 2.14.0+ |
| Feature flags | `foilLightingDetection` and `foilLightingCalibration` |
| Setting | **Settings > Scanning > Foil detection** |

It only runs when the finish is in doubt. A card that only exists as foil is saved as foil without a check. Phones and Raspberry Pi hosts don't run it.

## How it works

Plain cards scatter light, so their colors stay much the same whichever LED is on. Foil splits light into colors depending on the angle it arrives from, so moving the light changes the colors it shows.

1. **Photograph.** With the card still, the sorter takes one photo with every LED off, then one for each chosen LED lit alone.
2. **Compare colors.** For each pair of lit photos it takes, for every card pixel, the color of the light the LED added (its red and green share, after subtracting the unlit photo). Each pixel counts in proportion to how much light the LED added to it, and fades out as it nears blowing out, so dim and blown-out pixels barely matter. No pixel is dropped at a brightness level. It takes the weighted average color difference over the card.
3. **Decide.** It averages that over every pair of LEDs and divides by the sorter's threshold. At 1.0 or above, the card is foil.

The check never counts bright pixels or looks at how bright the card gets: only the average color change decides. Keep it that way.

The check starts as soon as the card's outline is found, so it runs while the card is being identified. Without a result, for example because the camera exposure is on auto or the sorter isn't calibrated, the card is saved without a foil check. There is no other check to fall back to.

The code is in `packages/shared/src/`: `scan-foil-lighting.ts` takes the photos, `foil-color-shift.ts` measures and decides, and `foil-lighting-calibration.ts` picks the settings.

## Calibration

Calibration is required: an uncalibrated sorter doesn't run the check.

1. On the **Camera** calibration page, lock the exposure and open **Foil detection calibration**.
2. Choose the exposures to measure. Fewer is faster.
3. Run a stack of foils, then a stack of plain cards.
4. Press **Use recommended settings**, then **Save**.

Each measured card stores its color shift for every pair of the strip's LEDs at each exposure, so any set of LEDs can be scored without measuring again. Calibration tries every combination of two or more LEDs at every exposure all kept cards were measured at. The same card reads a little differently each time, so it picks the threshold expected to make the fewest mistakes given that variation, not the one that only just separates these cards.

Measured cards are kept for each sorter, so misread cards can be added later without starting again. The strictness slider moves only the threshold.

**Recalibrate after any lighting change**, such as adding or removing a shroud.

Settings and measured cards from before the weighted measurement were cleared by migration 0297, so sorters calibrated before then need calibrating again.

## Limits

- **Not yet measured.** It needs testing on real foil and plain stacks before it is turned on for everyone. A lower exposure probably helps, since nearly blown-out pixels count for little. The reading spread used to pick thresholds (`FOIL_COLOR_SHIFT_CALIBRATION_READING_SPREAD`) is a guess until then.
- **No result means plain.** A card whose check gives no result is saved as plain and isn't flagged for review.
- **No Pi host support.** A Raspberry Pi sorter has no look-based foil check, only the printed star on Magic cards.
- **Single-game collections only.** Collections that sort by game skip the check.
