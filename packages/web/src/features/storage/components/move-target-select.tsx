import { PrivateLockIcon } from "@/components/private-lock-icon";
import { PrivateName } from "@/components/private-name";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EMPTY_BIN_NEW_LOCATION } from "@/lib/constants/storage";
import type { MoveTargetSelectProps } from "@/lib/interfaces/storage";
import {
  BULK_MOVE_STAY_TARGET,
  collectionGuidFromMoveTarget,
  collectionMoveTarget,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function MoveTargetSelect({
  id,
  value,
  onValueChange,
  locations,
  showLocations = true,
  collections = [],
  offersNewLocation = false,
  offersStay = false,
}: MoveTargetSelectProps) {
  const { t } = useTranslation("storage");
  const hasCollections = collections.length > 0;
  const showsLocationGroup =
    showLocations && (offersNewLocation || locations.length > 0);

  const optionLabel = (option: string) => {
    if (option === EMPTY_BIN_NEW_LOCATION) return t("emptyDialog.newLocation");
    if (option === BULK_MOVE_STAY_TARGET) return t("moveRules.stay");
    const collectionGuid = collectionGuidFromMoveTarget(option);
    const target = collectionGuid
      ? collections.find((collection) => collection.guid === collectionGuid)
      : locations.find((location) => location.guid === option);
    return <PrivateName name={target?.name ?? ""} isPrivate={target?.isPrivate} />;
  };

  return (
    <Select
      value={value || null}
      onValueChange={(next) => onValueChange(next ?? "")}
    >
      <SelectTrigger id={id} className="w-full">
        <SelectValue placeholder={t("emptyDialog.placeholder")}>
          {value ? optionLabel(value) : undefined}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {offersStay && (
          <SelectGroup>
            <SelectItem value={BULK_MOVE_STAY_TARGET}>
              {t("moveRules.stay")}
            </SelectItem>
          </SelectGroup>
        )}
        {offersStay && (showsLocationGroup || hasCollections) && (
          <SelectSeparator />
        )}
        {showsLocationGroup && (
          <SelectGroup>
            {hasCollections && (
              <SelectLabel>{t("moveDialog.locationsGroup")}</SelectLabel>
            )}
            {locations.map((location) => (
              <SelectItem key={location.guid} value={location.guid}>
                {location.name}
                <PrivateLockIcon isPrivate={location.isPrivate} />
              </SelectItem>
            ))}
            {offersNewLocation && (
              <SelectItem value={EMPTY_BIN_NEW_LOCATION}>
                {t("emptyDialog.newLocation")}
              </SelectItem>
            )}
          </SelectGroup>
        )}
        {showsLocationGroup && hasCollections && <SelectSeparator />}
        {hasCollections && (
          <SelectGroup>
            <SelectLabel>{t("moveDialog.collectionsGroup")}</SelectLabel>
            {collections.map((collection) => (
              <SelectItem
                key={collection.guid}
                value={collectionMoveTarget(collection.guid)}
              >
                {collection.name}
                <PrivateLockIcon isPrivate={collection.isPrivate} />
              </SelectItem>
            ))}
          </SelectGroup>
        )}
      </SelectContent>
    </Select>
  );
}
