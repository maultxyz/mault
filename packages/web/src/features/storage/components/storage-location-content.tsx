import { SubViewSwitch } from "@/components/sub-view-switch";
import { BulkJobCallouts } from "@/features/bulk-jobs/components/bulk-job-callout";
import { StorageLocationCards } from "@/features/storage/components/storage-location-cards";
import { StorageLocationPresetUses } from "@/features/storage/components/storage-location-preset-uses";
import { StorageLocationVerify } from "@/features/storage/components/storage-location-verify";
import { useStorageLocationView } from "@/features/storage/api/use-storage-location-view";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { STORAGE_LOCATION_VIEWS } from "@/lib/constants/storage";
import type {
  StorageLocationCardsProps,
  StorageLocationView,
} from "@/lib/interfaces/storage";
import { useTranslation } from "react-i18next";

export function StorageLocationContent(props: StorageLocationCardsProps) {
  const { t } = useTranslation("storage");
  const isMobile = useIsMobile();
  const { view, changeView } = useStorageLocationView();

  return (
    <div className="flex flex-col gap-4 md:gap-2">
      {(!isMobile || view === "cards") && (
        <StorageLocationPresetUses locationGuid={props.location.guid} />
      )}
      <BulkJobCallouts subjectGuid={props.location.guid} />
      {!isMobile && (
        <SubViewSwitch<StorageLocationView>
          label={t("verify.tabs.label")}
          items={STORAGE_LOCATION_VIEWS.map((key) => ({
            key,
            label: t(`verify.tabs.${key}`),
          }))}
          value={view}
          onChange={changeView}
        />
      )}
      {view === "verify" ? (
        <StorageLocationVerify
          key={props.location.guid}
          location={props.location}
        />
      ) : (
        <StorageLocationCards key={props.location.guid} {...props} />
      )}
    </div>
  );
}
