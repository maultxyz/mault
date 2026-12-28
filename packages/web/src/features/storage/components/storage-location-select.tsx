import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useStorageLocations } from "@/features/storage/api/use-storage-locations";
import {
  EMPTY_BIN_NEW_LOCATION,
  EMPTY_BIN_NO_LOCATION,
} from "@/lib/constants/storage";
import type { StorageLocationSelectProps } from "@/lib/interfaces/storage";
import { useTranslation } from "react-i18next";
import { PrivateName } from "@/components/private-name";
import { PrivateLockIcon } from "@/components/private-lock-icon";

export function StorageLocationSelect({
  value,
  onChange,
  id,
  invalid,
}: StorageLocationSelectProps) {
  const { t } = useTranslation("storage");
  const { locations } = useStorageLocations();

  const optionLabel = (option: string) => {
    if (option === EMPTY_BIN_NEW_LOCATION) return t("emptyDialog.newLocation");
    if (option === EMPTY_BIN_NO_LOCATION) return t("emptyDialog.noLocation");
    const location = locations.find((l) => l.guid === option);
    return <PrivateName name={location?.name ?? ""} isPrivate={location?.isPrivate} />;
  };

  return (
    <Select
      value={value || null}
      onValueChange={(next) => onChange(next ?? "")}
    >
      <SelectTrigger id={id} className="w-full" aria-invalid={invalid}>
        <SelectValue placeholder={t("emptyDialog.placeholder")}>
          {value ? optionLabel(value) : undefined}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {locations.map((location) => (
          <SelectItem key={location.guid} value={location.guid}>
            {location.name}
            <PrivateLockIcon isPrivate={location.isPrivate} />
          </SelectItem>
        ))}
        <SelectItem value={EMPTY_BIN_NEW_LOCATION}>
          {t("emptyDialog.newLocation")}
        </SelectItem>
        <SelectItem value={EMPTY_BIN_NO_LOCATION}>
          {t("emptyDialog.noLocation")}
        </SelectItem>
      </SelectContent>
    </Select>
  );
}
