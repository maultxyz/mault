import { PrivateLockIcon } from "@/components/private-lock-icon";
import { PrivateName } from "@/components/private-name";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { SetCompletionCollectionSelectProps } from "@/lib/interfaces/set-completion";
import { setCompletionScopePicker, type SetCompletionScopeOption } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function SetCompletionCollectionSelect({ options, selected, onSelect }: SetCompletionCollectionSelectProps) {
  const { t } = useTranslation("collections");
  const labelOf = ({ collection, includesAllCollections }: SetCompletionScopeOption) =>
    includesAllCollections ? t("setCompletion.allCollections", { game: collection.game?.name }) : collection.name;
  const { games, selectedGame, scopes } = setCompletionScopePicker(options, selected);
  const collectionSelect = (
    <Select
      value={selected.value}
      onValueChange={(scope) => {
        if (scope) onSelect(scope);
      }}
    >
      <SelectTrigger className="min-w-0 max-md:flex-1 md:w-56" aria-label={`${labelOf(selected)}, ${t("setCompletion.collection")}`}>
        <SelectValue>
          <PrivateName
            name={labelOf(selected)}
            isPrivate={!selected.includesAllCollections && selected.collection.isPrivate}
          />
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {scopes.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {labelOf(option)}
            <PrivateLockIcon isPrivate={!option.includesAllCollections && option.collection.isPrivate} />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
  return (
    <div className="flex items-center gap-2 md:gap-1.5">
      {selectedGame && games.length > 1 && (
        <Select
          value={selectedGame.value}
          onValueChange={(scope) => {
            if (scope) onSelect(scope);
          }}
        >
          <SelectTrigger
            className="min-w-0 max-md:flex-1 md:w-44"
            aria-label={`${selectedGame.collection.game?.name}, ${t("setCompletion.game")}`}
          >
            <SelectValue>{selectedGame.collection.game?.name}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {games.map(({ value, collection }) => (
              <SelectItem key={value} value={value}>
                {collection.game?.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {collectionSelect}
    </div>
  );
}
