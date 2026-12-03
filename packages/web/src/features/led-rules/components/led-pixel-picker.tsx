import type { LedPixelPickerProps } from "@/lib/interfaces/led-rules";
import { cn } from "@/lib/utils";
import {
  LED_RULE_ALL_PIXELS,
  LED_RULE_COLOR_SWATCHES,
} from "@magic-vault/shared";
import { IconCheck } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function LedPixelPicker({ value, onChange, color, labelId }: LedPixelPickerProps) {
  const { t } = useTranslation("led-rules");
  const selected = new Set(value);
  const toggle = (pixel: number) =>
    onChange(
      (selected.has(pixel) ? value.filter((p) => p !== pixel) : [...value, pixel]).sort(
        (a, b) => a - b,
      ),
    );

  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col">
          <div className="flex items-center justify-between gap-1">
            {LED_RULE_ALL_PIXELS.map((pixel) => {
              const isOn = selected.has(pixel);
              return (
                <button
                  key={pixel}
                  type="button"
                  aria-pressed={isOn}
                  aria-label={t("lights.led", { led: pixel + 1 })}
                  onClick={() => toggle(pixel)}
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full ring-1 ring-border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isOn ? "ring-2 ring-foreground" : "bg-foreground/6 hover:bg-foreground/10",
                  )}
                  style={isOn ? { backgroundColor: LED_RULE_COLOR_SWATCHES[color] } : undefined}
                >
                  {isOn && (
                    <span className="flex size-4 items-center justify-center rounded-full bg-background text-foreground">
                      <IconCheck className="size-3" aria-hidden />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
    </div>
  );
}
