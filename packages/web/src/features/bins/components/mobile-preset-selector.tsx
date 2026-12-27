import { MobileIconBadge } from "@/components/mobile-icon-badge";
import { MobileListRow } from "@/components/mobile-list-row";
import { Badge } from "@/components/ui/badge";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { Skeleton } from "@/components/ui/skeleton";
import { binsQueryOptions } from "@/features/bins/api/sort-bins";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { MobilePresetList } from "@/features/bins/components/mobile-preset-list";
import { PresetActionDialogs } from "@/features/bins/components/preset-action-dialogs";
import { useOrg } from "@/features/companies/api/use-organization";
import { useDataSectionOn } from "@/features/data-sections/api/use-data-section-on";
import { controlCardsPath } from "@/lib/constants/control-cards";
import { MOBILE_LIST_CLASS } from "@/lib/constants/nav";
import type { PresetDialog } from "@/lib/interfaces/bins";
import { binSetMode } from "@magic-vault/shared";
import { usePresetPicker } from "@/features/bins/api/use-preset-picker";
import {
  IconArrowsSplit2,
  IconClockHour3,
  IconLoader2,
  IconPencil,
  IconPlus,
  IconQrcode,
  IconRefresh,
  IconSelector,
  IconTrash,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

export function MobilePresetSelector() {
  const { t } = useTranslation("bins");
  const navigate = useNavigate();
  const { activeOrg } = useOrg();
  const { sets, selectedSet, isPresetMutating } = useBinConfigs();
  const showsChangeHistory = useDataSectionOn("changeHistory");
  const picker = usePresetPicker();
  const isActivating = picker.isChoosing;
  const { isLoading } = useQuery({ ...binsQueryOptions, enabled: !!activeOrg });
  const [sheetOpen, setSheetOpen] = useState(false);
  const [openDialog, setOpenDialog] = useState<PresetDialog | null>(null);

  if (isLoading) {
    return (
      <div
        role="status"
        aria-busy="true"
        className="flex min-h-14 w-full items-center gap-3 rounded-card border bg-card px-3 py-2"
      >
        <span className="sr-only">{t("a11y.loading", { ns: "common" })}</span>
        <Skeleton className="size-8 shrink-0 rounded-full" />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3.5 w-1/2" />
        </div>
        <Skeleton className="size-4 shrink-0 rounded-sm" />
      </div>
    );
  }

  const selectedMode = binSetMode(selectedSet);
  const openPresetDialog = (dialog: PresetDialog) => {
    setSheetOpen(false);
    setOpenDialog(dialog);
  };

  return (
    <>
      <button
        type="button"
        disabled={isActivating}
        onClick={() => setSheetOpen(true)}
        className="flex min-h-14 w-full items-center gap-3 rounded-card border bg-card px-3 py-2 text-left transition-colors active:bg-foreground/6 disabled:opacity-50"
      >
        <MobileIconBadge tone="primary">
          {isActivating ? (
            <IconLoader2 className="animate-spin" />
          ) : (
            <IconArrowsSplit2 />
          )}
        </MobileIconBadge>
        <span className="min-w-0 flex-1">
          <span className="block text-xs text-foreground/70">
            {t("presetSelector.sortingLogic")}
          </span>
          <span className="block truncate text-sm font-medium text-foreground">
            {picker.activeLabel ?? t("presetSelector.selectSetPlaceholder")}
          </span>
        </span>
        {selectedMode !== "rules" && (
          <Badge variant="outline" className="shrink-0">
            {t(`presetSelector.modeBadges.${selectedMode}`)}
          </Badge>
        )}
        <IconSelector className="size-4 shrink-0 text-foreground/70" />
      </button>
      <Drawer open={sheetOpen} onOpenChange={setSheetOpen}>
        <DrawerContent className="data-[vaul-drawer-direction=bottom]:max-h-[85dvh]">
          <div className="flex min-h-0 flex-col gap-3 overflow-y-auto px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <DrawerTitle className="font-heading text-base font-semibold text-foreground">
              {t("presetSelector.sortingLogic")}
            </DrawerTitle>
            <MobilePresetList onPresetChosen={() => setSheetOpen(false)} />
            <div className={MOBILE_LIST_CLASS}>
              <MobileListRow
                icon={<IconPlus />}
                label={t("presetSelector.newSetTitle")}
                disabled={isPresetMutating}
                onClick={() => openPresetDialog("create")}
              />
              <MobileListRow
                icon={<IconPencil />}
                label={t("presetSelector.renameSetTitle")}
                disabled={!selectedSet || isPresetMutating}
                onClick={() => openPresetDialog("rename")}
              />
              {showsChangeHistory && (
                <MobileListRow
                  icon={<IconClockHour3 />}
                  label={t("presetSelector.viewHistory")}
                  disabled={!selectedSet}
                  onClick={() => openPresetDialog("history")}
                />
              )}
              <MobileListRow
                icon={<IconQrcode />}
                label={t("presetSelector.printControlCard")}
                disabled={!selectedSet}
                onClick={() => {
                  setSheetOpen(false);
                  navigate(controlCardsPath({ presetGuid: selectedSet?.guid }));
                }}
              />
              {!!selectedSet?.autoAssignField && (
                <MobileListRow
                  icon={<IconRefresh />}
                  label={t("presetSelector.resetAutoAssign")}
                  disabled={isPresetMutating}
                  onClick={() => openPresetDialog("resetAutoAssign")}
                />
              )}
              <MobileListRow
                icon={<IconTrash />}
                label={t("presetSelector.deleteSetTitle")}
                destructive
                disabled={!selectedSet || isPresetMutating || sets.length <= 1}
                onClick={() => openPresetDialog("delete")}
              />
            </div>
          </div>
        </DrawerContent>
      </Drawer>
      <PresetActionDialogs
        openDialog={openDialog}
        onOpenDialogChange={setOpenDialog}
      />
    </>
  );
}
