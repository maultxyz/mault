import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { gamesQueryOptions } from "@/features/games/api/games";
import {
  FOIL_LIGHTING_ALL_GAMES,
  GAME_KEYS_WITHOUT_FOIL_LIGHTING_CHECK,
} from "@/lib/constants/calibration";
import type { FoilLightingGameSelectProps } from "@/lib/interfaces/calibration";
import { useQuery } from "@tanstack/react-query";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function FoilLightingGameSelect({
  draft,
  disabled,
  onGameKeyChange,
}: FoilLightingGameSelectProps) {
  const { t } = useTranslation("calibration");
  const selectId = useId();
  const { data: games = [] } = useQuery(gamesQueryOptions);
  const { gameKey, gameKeysWithOwnSettings } = draft;
  const selectableGames = games.filter(
    ({ key, isActive }) =>
      key === gameKey ||
      gameKeysWithOwnSettings.includes(key) ||
      (isActive && !GAME_KEYS_WITHOUT_FOIL_LIGHTING_CHECK.includes(key)),
  );
  const gameName = games.find(({ key }) => key === gameKey)?.name ?? gameKey;
  const status =
    gameKey === null
      ? "generic"
      : draft.settings
        ? "own"
        : draft.settingsInUse
          ? "fallback"
          : "none";

  return (
    <Field>
      <FieldLabel htmlFor={selectId}>
        {t("foilLightingCalibration.byGame.label")}
      </FieldLabel>
      <Select
        value={gameKey ?? FOIL_LIGHTING_ALL_GAMES}
        disabled={disabled}
        onValueChange={(next) =>
          onGameKeyChange(
            next === FOIL_LIGHTING_ALL_GAMES ? null : (next as string),
          )
        }
      >
        <SelectTrigger id={selectId} className="w-full sm:w-72">
          <SelectValue>
            {gameName ?? t("foilLightingCalibration.byGame.generic")}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={FOIL_LIGHTING_ALL_GAMES}>
            {t("foilLightingCalibration.byGame.generic")}
          </SelectItem>
          {selectableGames.map(({ key, name }) => (
            <SelectItem key={key} value={key}>
              {gameKeysWithOwnSettings.includes(key)
                ? t("foilLightingCalibration.byGame.withOwnSettings", {
                    game: name,
                  })
                : name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldDescription role="status">
        {t(`foilLightingCalibration.byGame.status.${status}`, {
          game: gameName,
        })}
      </FieldDescription>
    </Field>
  );
}
