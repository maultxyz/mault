import { PrivateLockIcon } from "@/components/private-lock-icon";
import { PrivateName } from "@/components/private-name";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BinSettingRow } from "@/features/bins/components/bin-setting-row";
import { useCollections } from "@/features/collections/api/use-collections";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { BIN_EMPTY_INTO_COLLECTION_FLAG, NO_EMPTY_INTO_COLLECTION_VALUE } from "@/lib/constants/bins";
import type { BinEmptyIntoCollectionRowProps } from "@/lib/interfaces/bins";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function BinEmptyIntoCollectionRow({ control, gameGuid }: BinEmptyIntoCollectionRowProps) {
  const { t } = useTranslation("bins");
  const isEnabled = useFeatureFlag(BIN_EMPTY_INTO_COLLECTION_FLAG);
  const { collections } = useCollections();
  if (!isEnabled || !gameGuid) return null;
  const options = collections.filter(
    (collection) => !collection.sortsByGame && collection.game?.guid === gameGuid,
  );

  return (
    <Controller
      name="emptyIntoCollectionGuid"
      control={control}
      render={({ field }) => {
        const selected = options.find((collection) => collection.guid === field.value);
        return (
          <BinSettingRow
            id="bin-empty-into-collection"
            label={t("binConfigPanel.emptyIntoCollectionLabel")}
            description={t("binConfigPanel.emptyIntoCollectionDescription")}
            control={
              <Select
                value={field.value ?? NO_EMPTY_INTO_COLLECTION_VALUE}
                onValueChange={(value) =>
                  field.onChange(!value || value === NO_EMPTY_INTO_COLLECTION_VALUE ? null : value)
                }
              >
                <SelectTrigger
                  id="bin-empty-into-collection"
                  className="w-48"
                  aria-label={t("binConfigPanel.emptyIntoCollectionLabel")}
                >
                  <SelectValue>
                    {selected ? (
                      <PrivateName name={selected.name} isPrivate={selected.isPrivate} />
                    ) : (
                      t("binConfigPanel.emptyIntoCollectionNone")
                    )}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent align="end">
                  <SelectGroup>
                    <SelectItem value={NO_EMPTY_INTO_COLLECTION_VALUE}>
                      {t("binConfigPanel.emptyIntoCollectionNone")}
                    </SelectItem>
                    {options.map((collection) => (
                      <SelectItem key={collection.guid} value={collection.guid}>
                        {collection.name}
                        <PrivateLockIcon isPrivate={collection.isPrivate} />
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            }
          />
        );
      }}
    />
  );
}
