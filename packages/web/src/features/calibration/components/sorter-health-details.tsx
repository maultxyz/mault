import { Callout } from "@/components/callout";
import type { SorterHealthDetailsProps } from "@/lib/interfaces/sorter-status-details";
import { useTranslation } from "react-i18next";

export function SorterHealthDetails({ diagnostics }: SorterHealthDetailsProps) {
  const { t } = useTranslation("calibration");
  const tiles = [
    { label: t("firmware.health.servoRetries"), value: diagnostics.servoWriteFailures },
    { label: t("firmware.health.servoDropped"), value: diagnostics.servoWritesDropped },
    { label: t("firmware.health.abnormalResets"), value: diagnostics.abnormalResets },
    ...(diagnostics.cloudRepliesDropped === null
      ? []
      : [{ label: t("firmware.health.cloudDropped"), value: diagnostics.cloudRepliesDropped }]),
    ...(diagnostics.freeHeap === null
      ? []
      : [
          {
            label: t("firmware.health.freeMemory"),
            value: t("firmware.health.kilobytes", {
              value: Math.round(diagnostics.freeHeap / 1024),
            }),
          },
        ]),
  ];
  return (
    <section aria-label={t("firmware.health.title")} className="flex flex-col gap-2">
      <h3 className="text-sm font-medium">{t("firmware.health.title")}</h3>
      {diagnostics.safeBoot && (
        <Callout variant="warning">{t("firmware.health.safeBootWarning")}</Callout>
      )}
      {diagnostics.servoWritesDropped > 0 && (
        <Callout variant="warning">{t("firmware.health.servoWarning")}</Callout>
      )}
      {(diagnostics.cloudRepliesDropped ?? 0) > 0 && (
        <Callout variant="warning">{t("firmware.health.cloudWarning")}</Callout>
      )}
      <dl className="grid grid-cols-2 gap-2">
        {tiles.map((tile) => (
          <div
            key={tile.label}
            className="flex flex-col gap-1 rounded-lg bg-foreground/6 px-3 py-2"
          >
            <dt className="text-xs text-foreground/70">{tile.label}</dt>
            <dd className="text-sm font-medium">{tile.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
