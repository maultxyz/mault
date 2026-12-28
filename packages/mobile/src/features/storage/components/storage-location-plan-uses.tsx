import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { PillButton } from "@/components/ui/pill-button";
import { Sheet } from "@/components/ui/sheet";
import { useStoragePlanUses } from "@/features/storage/api/use-storage-plan-uses";
import type { StorageLocationPlanUsesProps } from "@/lib/interfaces/storage";

export function StorageLocationPlanUses({ locationGuid }: StorageLocationPlanUsesProps) {
  const { t } = useTranslation();
  const { usesOf } = useStoragePlanUses();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const uses = usesOf(locationGuid);
  if (uses.length === 0) return null;
  return (
    <>
      <PillButton icon="rules" label={t("storage.inPlans", { count: uses.length })} onPress={() => setIsSheetOpen(true)} />
      <Sheet visible={isSheetOpen} onClose={() => setIsSheetOpen(false)} title={t("storage.planUses.title")}>
        <ListGroup>
          {uses.map((use) => (
            <ListRow
              key={use.presetGuid}
              icon="rules"
              title={use.presetName}
              subtitle={[
                ...(use.gameName ? [use.gameName] : []),
                t("storage.planUses.position", { position: use.planPosition, total: use.planLength }),
                ...(use.fillingBinNumbers.length > 0
                  ? [
                      t("storage.planUses.filling", {
                        count: use.fillingBinNumbers.length,
                        bins: use.fillingBinNumbers.join(", "),
                      }),
                    ]
                  : []),
              ].join(" · ")}
              value={use.isActive ? t("storage.planUses.active") : undefined}
            />
          ))}
        </ListGroup>
      </Sheet>
    </>
  );
}
