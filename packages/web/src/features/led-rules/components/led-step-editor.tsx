import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { SliderField } from "@/components/slider-field";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldError } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { LedColorPicker } from "@/features/led-rules/components/led-color-picker";
import { LedPixelPicker } from "@/features/led-rules/components/led-pixel-picker";
import { ledDurationSeconds } from "@/features/led-rules/lib/led-steps";
import type { LedStepEditorProps } from "@/lib/interfaces/led-rules";
import {
  LED_RULE_DEFAULT_COLOR,
  LED_RULE_DURATION_MS_MAX,
  LED_RULE_DURATION_MS_MIN,
  LED_RULE_DURATION_MS_STEP,
  LED_RULE_EFFECTS,
  LED_RULE_PIXEL_PRESETS,
  ledPixelPresetOf,
  ledPixelsForPreset,
} from "@magic-vault/shared";
import { IconArrowDown, IconArrowUp, IconDots, IconTrash } from "@tabler/icons-react";
import { useId, useState } from "react";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function LedStepEditor({
  control,
  index,
  stepCount,
  errors,
  onMove,
  onRemove,
}: LedStepEditorProps) {
  const { t, i18n } = useTranslation("led-rules");
  const idPrefix = useId();
  const [isCustomRequested, setIsCustomRequested] = useState(false);
  const color = useWatch({ control, name: `steps.${index}.color` }) ?? LED_RULE_DEFAULT_COLOR;
  const effect = useWatch({ control, name: `steps.${index}.effect` });
  const stepNumber = index + 1;
  const lightsLabelId = `${idPrefix}-lights`;
  const pickerLabelId = `${idPrefix}-picker`;
  const colorLabelId = `${idPrefix}-color`;

  return (
    <div className="flex flex-col gap-4 md:gap-3">
      {stepCount > 1 && (
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-medium">
            {t("steps.stepOf", { number: stepNumber, count: stepCount })}
          </h4>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={t("steps.options", { number: stepNumber })}
                  title={t("steps.options", { number: stepNumber })}
                />
              }
            >
              <IconDots />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem disabled={index === 0} onClick={() => onMove(-1)}>
                <IconArrowUp />
                {t("steps.moveEarlier")}
              </DropdownMenuItem>
              <DropdownMenuItem disabled={index === stepCount - 1} onClick={() => onMove(1)}>
                <IconArrowDown />
                {t("steps.moveLater")}
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onClick={onRemove}>
                <IconTrash />
                {t("steps.remove")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}

      <Controller
        control={control}
        name={`steps.${index}.leds`}
        render={({ field }) => {
          const preset = ledPixelPresetOf(field.value);
          const shownPreset = isCustomRequested ? "custom" : preset;
          return (
            <Field data-invalid={!!errors?.[index]?.leds}>
              <Label id={lightsLabelId}>{t("lights.label")}</Label>
              <ResponsiveSegmented
                label={t("lights.label")}
                value={shownPreset}
                onChange={(next) => {
                  setIsCustomRequested(next === "custom");
                  if (next !== "custom") field.onChange(ledPixelsForPreset(next));
                }}
                items={LED_RULE_PIXEL_PRESETS.map((option) => ({
                  key: option,
                  label: t(`lights.presets.${option}`),
                }))}
              />
              {shownPreset === "custom" && (
                <>
                  <span id={pickerLabelId} className="text-xs text-foreground/70">
                    {t("lights.pickHint")}
                  </span>
                  <LedPixelPicker
                    value={field.value}
                    onChange={field.onChange}
                    color={color}
                    labelId={pickerLabelId}
                  />
                </>
              )}
              <FieldError errors={[errors?.[index]?.leds]} />
            </Field>
          );
        }}
      />

      <Field>
        <Label id={colorLabelId}>{t("ruleDialog.color")}</Label>
        <Controller
          control={control}
          name={`steps.${index}.color`}
          render={({ field }) => (
            <LedColorPicker value={field.value} onChange={field.onChange} labelId={colorLabelId} />
          )}
        />
      </Field>

      <Field>
        <Label>{t("ruleDialog.effect")}</Label>
        <Controller
          control={control}
          name={`steps.${index}.effect`}
          render={({ field }) => (
            <ResponsiveSegmented
              label={t("ruleDialog.effect")}
              value={field.value}
              onChange={field.onChange}
              items={LED_RULE_EFFECTS.map((option) => ({
                key: option,
                label: t(`effects.${option}.label`),
              }))}
            />
          )}
        />
        {effect && (
          <p className="text-xs text-foreground/70">{t(`effects.${effect}.description`)}</p>
        )}
      </Field>

      <Controller
        control={control}
        name={`steps.${index}.durationMs`}
        render={({ field }) => (
          <SliderField
            label={t("ruleDialog.duration")}
            valueLabel={t("ruleDialog.seconds", {
              value: ledDurationSeconds(field.value, i18n.language),
            })}
            min={LED_RULE_DURATION_MS_MIN}
            max={LED_RULE_DURATION_MS_MAX}
            step={LED_RULE_DURATION_MS_STEP}
            value={field.value}
            onValueChange={field.onChange}
          />
        )}
      />
    </div>
  );
}
