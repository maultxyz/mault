import { Callout } from "@/components/callout";
import { SaveBar } from "@/components/save-bar";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import {
  gameSortBinAssignments,
  gameSortBinsFormValues,
  gameSortCatchAllBinNumber,
} from "@/features/bins/lib/game-sort-bins";
import { gamesQueryOptions } from "@/features/games/api/games";
import { useStationToast } from "@/features/scanner/api/use-station-toast";
import {
  GAME_SORT_BINS_FORM_ID,
  GAME_SORT_UNUSED_BIN_VALUE,
} from "@/lib/constants/bins";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import type { GameSortBinsFormValues } from "@/lib/interfaces/bins";
import { gameSortBinsFormSchema } from "@/schemas/game-sort-bins.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconInfoCircle } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function GameSortBinsPanel() {
  const { t } = useTranslation("bins");
  const toast = useStationToast();
  const { configs, saveGameSortBins } = useBinConfigs();
  const { data: games = [] } = useQuery(gamesQueryOptions);
  const activeGames = games.filter((game) => game.isActive);
  const catchAllBinNumber = gameSortCatchAllBinNumber(configs);
  const savedValues = useMemo(() => gameSortBinsFormValues(configs), [configs]);
  const [isSaving, setIsSaving] = useState(false);
  const form = useForm<GameSortBinsFormValues>({
    resolver: zodResolver(gameSortBinsFormSchema),
    values: savedValues,
    resetOptions: { keepDirtyValues: true },
  });
  const { fields } = useFieldArray({ control: form.control, name: "bins" });
  const discard = () => form.reset(savedValues, DISCARD_RESET_OPTIONS);
  const gameName = (gameValue: string) =>
    gameValue === GAME_SORT_UNUSED_BIN_VALUE
      ? t("gameBins.notUsed")
      : (games.find((game) => game.key === gameValue)?.name ?? gameValue);

  const save = form.handleSubmit(async (values) => {
    setIsSaving(true);
    try {
      const isSaved = await saveGameSortBins(gameSortBinAssignments(values));
      if (isSaved) form.reset(values);
      else toast.error(t("gameBins.saveFailed"));
    } finally {
      setIsSaving(false);
    }
  });

  return (
    <section className="flex flex-col gap-3 md:gap-2">
      <div className="flex flex-col gap-1">
        <h2 className="font-heading text-sm font-semibold">{t("gameBins.heading")}</h2>
        <p className="text-sm text-foreground/70">{t("gameBins.description")}</p>
      </div>
      {activeGames.length === 0 && (
        <Callout icon={IconInfoCircle}>{t("gameBins.noGames")}</Callout>
      )}
      <form id={GAME_SORT_BINS_FORM_ID} onSubmit={save} className="flex flex-col gap-3 md:gap-2">
        {fields.map((field, index) => {
          const selectId = `game-sort-bin-${field.binNumber}`;
          return (
            <Controller
              key={field.id}
              name={`bins.${index}.gameValue`}
              control={form.control}
              render={({ field: gameField }) => (
                <Field className="rounded-card border bg-card p-3 md:p-2">
                  <FieldLabel htmlFor={selectId}>
                    {t("gameBins.gameLabel", { number: field.binNumber })}
                  </FieldLabel>
                  <Select
                    value={gameField.value}
                    onValueChange={(value) => {
                      if (value) gameField.onChange(value);
                    }}
                  >
                    <SelectTrigger id={selectId} className="w-full">
                      <SelectValue>{gameName(gameField.value)}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={GAME_SORT_UNUSED_BIN_VALUE}>
                        {t("gameBins.notUsed")}
                      </SelectItem>
                      {activeGames.map((game) => (
                        <SelectItem key={game.key} value={game.key}>
                          {game.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
          );
        })}
        {catchAllBinNumber != null && (
          <div className="flex flex-col gap-0.5 rounded-card border bg-card p-3 md:p-2">
            <p className="text-sm font-medium">
              {t("binLabel", { number: catchAllBinNumber })} · {t("catchAll")}
            </p>
            <p className="text-sm text-foreground/70">{t("gameBins.catchAllDescription")}</p>
          </div>
        )}
      </form>
      <SaveBar
        show={form.formState.isDirty}
        formId={GAME_SORT_BINS_FORM_ID}
        isSaving={isSaving}
        onDiscard={discard}
      />
      <UnsavedChangesGuard isDirty={form.formState.isDirty} onDiscard={discard} />
    </section>
  );
}
