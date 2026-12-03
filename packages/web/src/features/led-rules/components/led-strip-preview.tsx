import type { LedStripPreviewProps } from "@/lib/interfaces/led-rules";
import {
  LED_RULE_LIT_DOT_MIN_OPACITY,
  LED_RULE_UNLIT_DOT_OPACITY,
} from "@/lib/constants/led-rules";
import { LED_RULE_ALL_PIXELS } from "@magic-vault/shared";

export function LedStripPreview({ pixels, label }: LedStripPreviewProps) {
  return (
    <div
      role="img"
      aria-label={label}
      className="rounded-lg bg-foreground/6 p-3"
    >
          <div className="flex items-center justify-between gap-1" aria-hidden>
            {LED_RULE_ALL_PIXELS.map((pixel) => {
              const light = pixels[pixel];
              return (
                <span
                  key={pixel}
                  className="size-4 rounded-full transition-[background-color,box-shadow,opacity] duration-75 motion-reduce:transition-none md:size-5"
                  style={
                    light
                      ? {
                          backgroundColor: light.color,
                          opacity:
                            LED_RULE_LIT_DOT_MIN_OPACITY +
                            (1 - LED_RULE_LIT_DOT_MIN_OPACITY) * light.intensity,
                          boxShadow: `0 0 ${4 + 8 * light.intensity}px ${light.color}`,
                        }
                      : {
                          backgroundColor: "var(--foreground)",
                          opacity: LED_RULE_UNLIT_DOT_OPACITY,
                        }
                  }
                />
              );
            })}
          </div>
    </div>
  );
}
