import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import {
  AUTO_FEEDER_PRESETS,
  CUSTOM_AUTO_FEEDER_PRESET_KEY,
} from "@/lib/constants/build";
import { ScannerPlatformDiagram } from "@/features/build/components/scanner-platform-diagram";
import { ScannerPlatformPartsTable } from "@/features/build/components/scanner-platform-parts-table";
import {
  layoutScannerDeck,
  layoutScannerPlatform,
  planScannerPlatform,
} from "@/features/build/lib/scanner-platform";
import type {
  ScannerPlatformCalculatorProps,
  ScannerPlatformFormValues,
} from "@/lib/interfaces/build";
import { scannerPlatformSchema } from "@/schemas/scanner-platform.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function ScannerPlatformCalculator({
  boardPanels,
}: ScannerPlatformCalculatorProps) {
  const { t, i18n } = useTranslation("build");
  const form = useForm<ScannerPlatformFormValues>({
    resolver: zodResolver(scannerPlatformSchema),
    mode: "onChange",
    defaultValues: {
      scannerModel: CUSTOM_AUTO_FEEDER_PRESET_KEY,
      boardPosition: boardPanels[0].position,
    },
  });
  const switchToCustomModel = () =>
    form.setValue("scannerModel", CUSTOM_AUTO_FEEDER_PRESET_KEY);
  const applyScannerModel = (modelKey: string) => {
    const preset = AUTO_FEEDER_PRESETS.find((model) => model.key === modelKey);
    if (!preset) return;
    form.setValue("widthMm", preset.widthMm, { shouldValidate: true });
    form.setValue("lengthMm", preset.lengthMm, { shouldValidate: true });
  };
  const [widthMm, lengthMm, boardPosition] = useWatch({
    control: form.control,
    name: ["widthMm", "lengthMm", "boardPosition"],
  });
  const boardPanel =
    boardPanels.find((panel) => panel.position === boardPosition) ??
    boardPanels[0];
  const hasMeasurements =
    Number.isFinite(widthMm) &&
    Number.isFinite(lengthMm) &&
    widthMm > 0 &&
    lengthMm > 0;
  const plan = hasMeasurements
    ? planScannerPlatform(widthMm, lengthMm, boardPanel)
    : null;
  const millimeters = new Intl.NumberFormat(i18n.language, {
    maximumFractionDigits: 1,
  });

  return (
    <div className="flex max-w-2xl flex-col gap-3 rounded-lg bg-foreground/6 p-3">
      <Field>
        <FieldLabel htmlFor="scanner-platform-model">
          {t("scannerPlatform.modelLabel")}
        </FieldLabel>
        <NativeSelect
          id="scanner-platform-model"
          {...form.register("scannerModel", {
            onChange: (event) => applyScannerModel(event.target.value),
          })}
        >
          <option value={CUSTOM_AUTO_FEEDER_PRESET_KEY}>
            {t("scannerPlatform.customModel")}
          </option>
          {AUTO_FEEDER_PRESETS.map((model) => (
            <option key={model.key} value={model.key}>
              {t("scannerPlatform.modelOption", {
                name: model.name,
                width: model.widthMm,
                length: model.lengthMm,
              })}
            </option>
          ))}
        </NativeSelect>
        <FieldDescription>{t("scannerPlatform.modelHint")}</FieldDescription>
      </Field>
      <div className="grid gap-3 sm:grid-cols-3 md:gap-2">
        <Field data-invalid={!!form.formState.errors.widthMm}>
          <FieldLabel htmlFor="scanner-platform-width">
            {t("scannerPlatform.widthLabel")}
          </FieldLabel>
          <Input
            id="scanner-platform-width"
            type="number"
            inputMode="decimal"
            min={1}
            step="any"
            {...form.register("widthMm", {
              valueAsNumber: true,
              onChange: switchToCustomModel,
            })}
          />
          <FieldError errors={[form.formState.errors.widthMm]} />
        </Field>
        <Field data-invalid={!!form.formState.errors.lengthMm}>
          <FieldLabel htmlFor="scanner-platform-length">
            {t("scannerPlatform.lengthLabel")}
          </FieldLabel>
          <Input
            id="scanner-platform-length"
            type="number"
            inputMode="decimal"
            min={1}
            step="any"
            {...form.register("lengthMm", {
              valueAsNumber: true,
              onChange: switchToCustomModel,
            })}
          />
          <FieldError errors={[form.formState.errors.lengthMm]} />
        </Field>
        <Field>
          <FieldLabel htmlFor="scanner-platform-board-position">
            {t("scannerPlatform.boardPositionLabel")}
          </FieldLabel>
          <NativeSelect
            id="scanner-platform-board-position"
            {...form.register("boardPosition")}
          >
            {boardPanels.map((panel) => (
              <option key={panel.position} value={panel.position}>
                {t(`scannerPlatform.boardPositions.${panel.position}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>

      <div role="status" className="flex flex-col gap-2">
        {plan ? (
          <>
            <p className="text-sm/relaxed">
              {t("scannerPlatform.summary", {
                along: plan.panelsAlongLength,
                across: plan.panelsAcrossWidth,
                total: plan.totalPanels,
                length: millimeters.format(plan.maxFeederLengthMm),
                width: millimeters.format(plan.maxFeederWidthMm),
              })}
            </p>
            {plan.grewForBoardPanel && (
              <p className="text-sm/relaxed text-foreground/70">
                {t("scannerPlatform.grewForBoardPanel")}
              </p>
            )}
            {[
              {
                layerKey: "base",
                layout: layoutScannerPlatform(plan, boardPanel),
                parts: plan.baseParts,
              },
              { layerKey: "frame", layout: null, parts: plan.frameParts },
              {
                layerKey: "shelf",
                layout: layoutScannerDeck(plan),
                parts: plan.shelfParts,
              },
            ].map(({ layerKey, layout, parts }) => (
              <section key={layerKey} className="flex flex-col gap-2 pt-2">
                <p className="text-sm font-medium">
                  {t(`scannerPlatform.layers.${layerKey}`)}
                </p>
                {layout && (
                  <ScannerPlatformDiagram
                    title={t(`scannerPlatform.layers.${layerKey}`)}
                    layout={layout}
                  />
                )}
                <ScannerPlatformPartsTable parts={parts} />
              </section>
            ))}
          </>
        ) : (
          <p className="text-sm/relaxed text-foreground/70">
            {t("scannerPlatform.enterMeasurements")}
          </p>
        )}
      </div>
    </div>
  );
}
