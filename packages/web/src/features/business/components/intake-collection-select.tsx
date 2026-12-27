import { PrivateLockIcon } from "@/components/private-lock-icon";
import { PrivateName } from "@/components/private-name";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { IntakeCollectionSelectProps } from "@/lib/interfaces/business";
import { IconPlus } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function IntakeCollectionSelect({
  id,
  collections,
  value,
  onChange,
  onAddCollection,
  isInvalid,
}: IntakeCollectionSelectProps) {
  const { t } = useTranslation("business");
  const selectedCollection = collections.find((collection) => collection.guid === value);
  return (
    <div className="flex items-center gap-1.5">
      <Select value={value} onValueChange={(guid) => onChange(guid ?? "")}>
        <SelectTrigger
          id={id}
          className="min-w-0 flex-1"
          aria-invalid={isInvalid}
          disabled={collections.length === 0}
        >
          <SelectValue>
            <PrivateName
              name={selectedCollection?.name ?? t("intake.chooseCollection")}
              isPrivate={selectedCollection?.isPrivate}
            />
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {collections.map((collection) => (
            <SelectItem key={collection.guid} value={collection.guid}>
              {collection.name}
              <PrivateLockIcon isPrivate={collection.isPrivate} />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {onAddCollection && (
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={t("intake.addCollection")}
          title={t("intake.addCollection")}
          onClick={onAddCollection}
        >
          <IconPlus />
        </Button>
      )}
    </div>
  );
}
