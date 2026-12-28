import { Badge } from "@/components/ui/badge";
import { useStorageLocationPresetUses } from "@/features/storage/api/use-storage-plan-uses";
import { STORAGE_PRESET_USES_HEADING_ID } from "@/lib/constants/storage";
import { sortingRulesPresetStoragePath } from "@/lib/constants/bins";
import type { StorageLocationPresetUsesProps } from "@/lib/interfaces/storage";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { useTranslation } from "react-i18next";
import { IconChevronDown } from "@tabler/icons-react";
import { Link } from "react-router-dom";

export function StorageLocationPresetUses({
  locationGuid,
}: StorageLocationPresetUsesProps) {
  const { t } = useTranslation("storage");
  const isMobile = useIsMobile();
  const { uses, isPending } = useStorageLocationPresetUses(locationGuid);

  if (isPending) return null;
  if (uses.length === 0) {
    return isMobile ? null : (
      <p className="text-xs text-foreground/70">{t("planUses.none")}</p>
    );
  }

  const usesList = (
    <ul className="flex flex-col divide-y divide-border">
      {uses.map((use) => (
        <li
          key={use.presetGuid}
          className="flex flex-col gap-0.5 py-1.5 first:pt-0 last:pb-0"
        >
          <div className="flex min-w-0 items-center gap-1.5">
            <Link
              to={sortingRulesPresetStoragePath(use.presetGuid)}
              className="truncate text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              {use.presetName}
            </Link>
            {use.isActive && (
              <Badge variant="success">{t("planUses.active")}</Badge>
            )}
          </div>
          <p className="text-xs tabular-nums text-foreground/70">
            {[
              use.gameName,
              t("planUses.position", {
                position: use.planPosition,
                total: use.planLength,
              }),
              use.fillingBinNumbers.length > 0
                ? t("planUses.filling", {
                    count: use.fillingBinNumbers.length,
                    bins: use.fillingBinNumbers.join(", "),
                  })
                : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </li>
      ))}
    </ul>
  );

  if (isMobile) {
    return (
      <details className="group rounded-card border bg-card px-3">
        <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
          {t("planUses.rowBadge", { count: uses.length })}
          <IconChevronDown
            aria-hidden="true"
            className="size-4 text-foreground/70 transition-transform group-open:rotate-180 motion-reduce:transition-none"
          />
        </summary>
        <div className="border-t py-2">{usesList}</div>
      </details>
    );
  }

  return (
    <section
      aria-labelledby={STORAGE_PRESET_USES_HEADING_ID}
      className="flex flex-col gap-1.5 rounded-card border bg-card p-3 md:gap-1 md:p-2.5"
    >
      <h2
        id={STORAGE_PRESET_USES_HEADING_ID}
        className="text-sm font-medium"
      >
        {t("planUses.heading")}
      </h2>
      {usesList}
    </section>
  );
}
