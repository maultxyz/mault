import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { useLedSequencePlayback } from "@/features/led-rules/api/use-led-sequence-playback";
import { LedRuleSwatch } from "@/features/led-rules/components/led-color-picker";
import { LedStepEditor } from "@/features/led-rules/components/led-step-editor";
import { LedStripPreview } from "@/features/led-rules/components/led-strip-preview";
import { ledDurationSeconds, ledStepDescription } from "@/features/led-rules/lib/led-steps";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import type { LedLightShowEditorProps } from "@/lib/interfaces/led-rules";
import {
  FIRMWARE_FEATURE_MIN_VERSIONS,
  LED_RULE_DURATION_MS_MIN,
  LED_RULE_STEPS_MAX,
  LED_RULE_TOTAL_DURATION_MS_MAX,
  defaultLedRuleStep,
  ledRuleTotalDurationMs,
  ledSequenceFrameAt,
  ledStepStartMs,
} from "@magic-vault/shared";
import { IconBulb, IconPlayerPlay, IconPlayerStop, IconPlus } from "@tabler/icons-react";
import { useFieldArray, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function LedLightShowEditor({
  control,
  errors,
  selectedStep,
  onSelectStep,
  canPlayOnSorter,
  showFirmwareNote,
  onPlayOnSorter,
}: LedLightShowEditorProps) {
  const { t, i18n } = useTranslation("led-rules");
  const prefersReducedMotion = usePrefersReducedMotion();
  const { fields, append, remove, move } = useFieldArray({ control, name: "steps" });
  const steps = useWatch({ control, name: "steps" }) ?? [];
  const playback = useLedSequencePlayback(steps);
  const totalMs = ledRuleTotalDurationMs(steps);
  const selected = Math.min(selectedStep, Math.max(fields.length - 1, 0));
  const canAddStep =
    fields.length < LED_RULE_STEPS_MAX &&
    totalMs + LED_RULE_DURATION_MS_MIN <= LED_RULE_TOTAL_DURATION_MS_MAX;
  const seconds = (durationMs: number) =>
    t("ruleDialog.seconds", { value: ledDurationSeconds(durationMs, i18n.language) });

  const frame = playback.isPlaying
    ? ledSequenceFrameAt(steps, playback.elapsedMs ?? 0, !prefersReducedMotion)
    : ledSequenceFrameAt(steps, ledStepStartMs(steps, selected), false);
  const shownIndex = frame.stepIndex ?? selected;
  const shownStep = steps[shownIndex];
  const previewLabel = shownStep
    ? steps.length > 1
      ? t("preview.stepLabel", {
          number: shownIndex + 1,
          count: steps.length,
          description: ledStepDescription(shownStep, t, i18n.language),
        })
      : ledStepDescription(shownStep, t, i18n.language)
    : t("preview.empty");

  const addStep = () => {
    const previous = steps[steps.length - 1];
    const step = defaultLedRuleStep(previous?.leds);
    const roomMs = LED_RULE_TOTAL_DURATION_MS_MAX - totalMs;
    append({ ...step, durationMs: Math.min(step.durationMs, roomMs) });
    onSelectStep(fields.length);
  };

  const moveStep = (offset: number) => {
    move(selected, selected + offset);
    onSelectStep(selected + offset);
  };

  const removeStep = () => {
    remove(selected);
    onSelectStep(Math.max(0, selected - 1));
  };

  const stepsError = errors?.root?.message ?? errors?.message;

  return (
    <div className="flex flex-col gap-3 md:gap-2">
      <LedStripPreview pixels={frame.pixels} label={previewLabel} />
      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          onClick={playback.isPlaying ? playback.stop : playback.play}
        >
          {playback.isPlaying ? <IconPlayerStop /> : <IconPlayerPlay />}
          {playback.isPlaying ? t("preview.stop") : t("preview.play")}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!canPlayOnSorter}
          onClick={() => onPlayOnSorter(steps)}
        >
          <IconBulb />
          {t("preview.playOnSorter")}
        </Button>
      </div>
      {showFirmwareNote && (
        <Callout>
          {t("ruleDialog.firmwareRequired", { version: FIRMWARE_FEATURE_MIN_VERSIONS.ledEffects })}
        </Callout>
      )}

      {fields.length > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ul aria-label={t("steps.heading")} className="flex flex-wrap items-center gap-1.5">
            {fields.map((field, index) => {
              const step = steps[index];
              const isSelected = index === selected;
              return (
                <li key={field.id}>
                  <Button
                    type="button"
                    variant={isSelected ? "outline-selected" : "outline"}
                    aria-pressed={isSelected}
                    aria-label={
                      step
                        ? t("steps.tab", {
                            number: index + 1,
                            description: ledStepDescription(step, t, i18n.language),
                          })
                        : undefined
                    }
                    onClick={() => onSelectStep(index)}
                  >
                    <span className="tabular-nums">{index + 1}</span>
                    {step && <LedRuleSwatch color={step.color} />}
                    {step && <span className="tabular-nums">{seconds(step.durationMs)}</span>}
                  </Button>
                </li>
              );
            })}
            <li>
              <Button
                type="button"
                size="icon"
                variant="outline"
                disabled={!canAddStep}
                aria-label={t("steps.add")}
                title={t("steps.add")}
                onClick={addStep}
              >
                <IconPlus />
              </Button>
            </li>
          </ul>
          <p className="text-xs text-foreground/70 tabular-nums" aria-live="polite">
            {t("steps.total", {
              total: seconds(totalMs),
              max: seconds(LED_RULE_TOTAL_DURATION_MS_MAX),
            })}
          </p>
        </div>
      )}

      {fields[selected] && (
        <div
          className={
            fields.length > 1 ? "rounded-lg p-3 ring-1 ring-border md:p-2.5" : undefined
          }
        >
          <LedStepEditor
            key={fields[selected].id}
            control={control}
            index={selected}
            stepCount={fields.length}
            errors={errors}
            onMove={moveStep}
            onRemove={removeStep}
          />
        </div>
      )}
      {stepsError && <FieldError errors={[{ message: stepsError }]} />}

      {fields.length === 1 && (
        <div className="flex flex-col items-start gap-1">
          <Button type="button" variant="ghost" disabled={!canAddStep} onClick={addStep}>
            <IconPlus />
            {t("steps.add")}
          </Button>
          <p className="text-xs text-foreground/70">{t("steps.addHint")}</p>
        </div>
      )}
    </div>
  );
}
