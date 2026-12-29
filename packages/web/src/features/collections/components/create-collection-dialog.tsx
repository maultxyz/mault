import {
  CARD_SEARCH_ALL_LANGUAGES,
  collectionLanguageForMatching,
  defaultCatalogLangOf,
  LANGUAGE_LABELS,
  newCollectionFormSchema,
  type NewCollectionFormValues,
} from "@magic-vault/shared";
import { PlanNotice } from "@/components/plan-notice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { billingQueryOptions } from "@/features/billing/api/billing";
import { checkCollectionName } from "@/features/collections/api/collections";
import { useCollections } from "@/features/collections/api/use-collections";
import { MatchLanguagesField } from "@/features/collections/components/match-languages-field";
import { useOrg } from "@/features/companies/api/use-organization";
import {
  gameLanguagesQueryOptions,
  gamesQueryOptions,
} from "@/features/games/api/games";
import { EMPTY_LANGUAGES } from "@/lib/constants/languages";
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconLoader2 } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import type { CreateCollectionDialogProps } from "@/lib/interfaces/collections";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { ALL_GAMES_COLLECTION_OPTION_VALUE } from "@/lib/constants/collections";
import { PrivateInventorySwitch } from "@/components/private-inventory-switch";
import { usePrivateInventoryEnabled } from "@/features/business/api/use-private-inventory-enabled";

export function CreateCollectionDialog({
  trigger,
  open: controlledOpen,
  onOpenChange,
  prefill = null,
  locksPrefilledGame = false,
  offersAllGames = true,
  activatesCreated = true,
  onCreated,
}: CreateCollectionDialogProps) {
  const { t } = useTranslation("collections");
  const { isMutating, createCollection, activeCollection, activateCollection } = useCollections();
  const { activeOrg } = useOrg();
  const { data: billing } = useQuery(billingQueryOptions(activeOrg?.id));
  const collectionLimit = billing?.maxCollections ?? null;
  const atCollectionLimit =
    collectionLimit != null &&
    (billing?.collectionCount ?? 0) >= collectionLimit;
  const { data: games = [] } = useQuery(gamesQueryOptions);
  const activeGames = games.filter((g) => g.isActive);
  const isGameSortEnabled = useFeatureFlag("gameSortCollections") && offersAllGames;
  const canMarkPrivate = usePrivateInventoryEnabled();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = onOpenChange ?? setUncontrolledOpen;
  const wasOpenRef = useRef(open);

  const form = useForm<NewCollectionFormValues>({
    resolver: zodResolver(newCollectionFormSchema),
    defaultValues: {
      name: "",
      gameGuid: "",
      lang: "",
      matchAllLanguages: false,
      matchLanguages: [],
      isPrivate: false,
      sortsByGame: false,
    },
    mode: "onChange",
  });

  const canChooseMatchLanguages = useFeatureFlag("collectionMatchLanguages");

  const [nameEdited, setNameEdited] = useState(false);

  const selectedGameGuid = form.watch("gameGuid");
  const sortsByGame = form.watch("sortsByGame");
  const matchesAllLanguages = form.watch("matchAllLanguages");
  const selectedGameKey = games.find((game) => game.guid === selectedGameGuid)?.key;
  const { data: rawGameLanguages = EMPTY_LANGUAGES } = useQuery(
    gameLanguagesQueryOptions(selectedGameGuid || undefined),
  );
  const gameLanguages = useMemo(
    () => (rawGameLanguages.length > 0 ? rawGameLanguages : ["en"]),
    [rawGameLanguages],
  );

  useEffect(() => {
    if (gameLanguages.length === 1) {
      form.setValue("lang", gameLanguages[0], { shouldValidate: true });
    }
  }, [gameLanguages, form]);

  const nameValue = form.watch("name");
  const { data: nameCheck } = useQuery({
    queryKey: ["collections", "check-name", nameValue],
    queryFn: () => checkCollectionName(nameValue),
    enabled: open && !!nameValue?.trim(),
    staleTime: 0,
  });

  useEffect(() => {
    if (!open || !nameValue?.trim()) return;
    if (nameCheck?.success && nameCheck.data && !nameCheck.data.available) {
      form.setError("name", {
        type: "taken",
        message: t("createDialog.duplicateName"),
      });
    } else {
      form.clearErrors("name");
    }
  }, [open, nameValue, nameCheck, form, t]);

  const resetForNewCollection = useCallback(() => {
    const prefilledGame = prefill
      ? activeGames.find((game) => game.key === prefill.gameKey)
      : undefined;
    const firstGame = prefilledGame ?? activeGames[0];
    const matchAllLanguages =
      !!prefilledGame && prefill?.lang === CARD_SEARCH_ALL_LANGUAGES;
    form.reset({
      name: prefilledGame && prefill ? prefill.name : (firstGame?.name ?? ""),
      gameGuid: firstGame?.guid ?? "",
      lang:
        prefilledGame && prefill
          ? matchAllLanguages
            ? defaultCatalogLangOf(prefilledGame.key)
            : prefill.lang
          : "",
      matchAllLanguages,
      matchLanguages: [],
      isPrivate: false,
      sortsByGame: false,
    });
    setNameEdited(!!prefilledGame && !prefill?.nameForLanguage);
  }, [form, activeGames, prefill]);

  useEffect(() => {
    if (open && !wasOpenRef.current) resetForNewCollection();
    wasOpenRef.current = open;
  }, [open, resetForNewCollection]);

  const handleOpenChange = useCallback(
    (isOpen: boolean) => {
      setOpen(isOpen);
      if (!isOpen) form.reset();
    },
    [form, setOpen],
  );

  const suggestNameForLanguage = (lang: string) => {
    const game = activeGames.find((candidate) => candidate.guid === selectedGameGuid);
    if (nameEdited || !game || !lang || !prefill?.nameForLanguage) return;
    form.setValue("name", prefill.nameForLanguage(game.name, lang), { shouldValidate: true });
  };

  const handleCreate = useCallback(
    async (values: NewCollectionFormValues) => {
      const created = await createCollection(
        values.sortsByGame
          ? { name: values.name, sortsByGame: true, isPrivate: values.isPrivate }
          : {
              name: values.name,
              gameGuid: values.gameGuid,
              lang: collectionLanguageForMatching(values, selectedGameKey, gameLanguages),
              matchAllLanguages: values.matchAllLanguages,
              matchLanguages: values.matchLanguages,
              isPrivate: values.isPrivate,
            },
      );
      if (!created) return;
      if (!activatesCreated && activeCollection) await activateCollection(activeCollection.guid);
      onCreated?.(created);
      form.reset();
      setOpen(false);
    },
    [
      createCollection,
      activatesCreated,
      activeCollection,
      activateCollection,
      onCreated,
      form,
      gameLanguages,
      selectedGameKey,
      setOpen,
    ],
  );

  return (
    <DynamicDialog
      open={open}
      onOpenChange={handleOpenChange}
      title={t("newCollection")}
      description={t("createDialog.description")}
      trigger={trigger?.({
        disabled: isMutating || activeGames.length === 0,
        noGames: activeGames.length === 0,
      })}
      footer={
        <>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            {t("createDialog.cancel")}
          </Button>
          <Button
            type="submit"
            form="create-collection-form"
            disabled={
              !form.formState.isValid || isMutating || atCollectionLimit
            }
          >
            {isMutating && <IconLoader2 className="animate-spin" />}
            {t("createDialog.create")}
          </Button>
        </>
      }
      footerClassName="flex-col-reverse md:flex-row"
    >
      <form
        id="create-collection-form"
        onSubmit={form.handleSubmit(handleCreate)}
        className="flex flex-col gap-4"
      >
        {atCollectionLimit && (
          <PlanNotice
            message={t("createDialog.limitReached", {
              count: collectionLimit ?? 0,
            })}
            linkLabel={t("createDialog.upgrade")}
            onLinkClick={() => handleOpenChange(false)}
          />
        )}
        <Controller
          name="gameGuid"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor="collection-game">
                {t("createDialog.gameLabel")}
              </FieldLabel>
              <Select
                value={sortsByGame ? ALL_GAMES_COLLECTION_OPTION_VALUE : field.value}
                onValueChange={(value) => {
                  if (!value) return;
                  const choosesAllGames = value === ALL_GAMES_COLLECTION_OPTION_VALUE;
                  form.setValue("sortsByGame", choosesAllGames, { shouldValidate: true });
                  field.onChange(choosesAllGames ? "" : value);
                  form.setValue("lang", "", { shouldValidate: true });
                  form.setValue("matchAllLanguages", false);
                  form.setValue("matchLanguages", []);
                  if (!nameEdited) {
                    const game = activeGames.find((g) => g.guid === value);
                    form.setValue(
                      "name",
                      choosesAllGames ? t("createDialog.allGamesName") : (game?.name ?? ""),
                      { shouldValidate: true },
                    );
                  }
                }}
              >
                <SelectTrigger
                  id="collection-game"
                  autoFocus={!locksPrefilledGame}
                  disabled={locksPrefilledGame}
                >
                  <SelectValue placeholder={t("createDialog.gamePlaceholder")}>
                    {sortsByGame
                      ? t("createDialog.allGamesOption")
                      : activeGames.find((g) => g.guid === field.value)?.name}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {isGameSortEnabled && (
                    <SelectItem value={ALL_GAMES_COLLECTION_OPTION_VALUE}>
                      {t("createDialog.allGamesOption")}
                    </SelectItem>
                  )}
                  {activeGames.map((game) => (
                    <SelectItem key={game.guid} value={game.guid}>
                      {game.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {sortsByGame && (
                <p className="text-xs text-foreground/70">
                  {t("createDialog.allGamesDescription")}
                </p>
              )}
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor="collection-name">
                {t("createDialog.nameLabel")}
              </FieldLabel>
              <Input
                {...field}
                id="collection-name"
                placeholder={t("createDialog.namePlaceholder")}
                aria-invalid={fieldState.invalid}
                onChange={(e) => {
                  field.onChange(e);
                  setNameEdited(true);
                }}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        {!sortsByGame && (
          <>
            <Controller
              name="matchAllLanguages"
              control={form.control}
              render={({ field }) => (
                <div className={cn("flex flex-col gap-1", gameLanguages.length === 1 && "max-md:hidden")}>
                  <label className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-xs font-medium">
                      {t("createDialog.matchAllLanguagesLabel")}
                      <Badge variant="outline">
                        {t("createDialog.experimental")}
                      </Badge>
                    </span>
                    <Switch
                      checked={field.value}
                      onCheckedChange={(matchAllLanguages) => {
                        field.onChange(matchAllLanguages);
                        suggestNameForLanguage(
                          matchAllLanguages ? CARD_SEARCH_ALL_LANGUAGES : form.getValues("lang"),
                        );
                        if (matchAllLanguages && !form.getValues("lang")) {
                          form.setValue(
                            "lang",
                            collectionLanguageForMatching(
                              { lang: "", matchAllLanguages },
                              selectedGameKey,
                              gameLanguages,
                            ),
                            { shouldValidate: true },
                          );
                        }
                      }}
                      disabled={gameLanguages.length <= 1}
                    />
                  </label>
                  <p className="text-2xs text-foreground/70">
                    {t("createDialog.matchAllLanguagesDescription")}
                  </p>
                  {canChooseMatchLanguages && field.value && gameLanguages.length > 1 && (
                    <Controller
                      name="matchLanguages"
                      control={form.control}
                      render={({ field: languagesField }) => (
                        <MatchLanguagesField
                          languages={gameLanguages}
                          value={languagesField.value}
                          onChange={languagesField.onChange}
                        />
                      )}
                    />
                  )}
                </div>
              )}
            />
            {!matchesAllLanguages && (
              <Controller
                name="lang"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field
                    data-invalid={fieldState.invalid || undefined}
                    className={cn(gameLanguages.length === 1 && "max-md:hidden")}
                  >
                    <FieldLabel htmlFor="collection-lang">
                      {t("createDialog.langLabel")}
                    </FieldLabel>
                    <Select
                      value={field.value}
                      onValueChange={(lang) => {
                        field.onChange(lang);
                        if (lang) suggestNameForLanguage(lang);
                      }}
                    >
                      <SelectTrigger
                        id="collection-lang"
                        disabled={gameLanguages.length <= 1}
                      >
                        <SelectValue placeholder={t("createDialog.langPlaceholder")}>
                          {LANGUAGE_LABELS[field.value] ?? field.value}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {gameLanguages.map((lang) => (
                          <SelectItem key={lang} value={lang}>
                            {LANGUAGE_LABELS[lang] ?? lang}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
            )}
          </>
        )}
        {canMarkPrivate && (
          <Controller
            name="isPrivate"
            control={form.control}
            render={({ field }) => (
              <PrivateInventorySwitch
                id="collection-private"
                label={t("privateCollection.label")}
                description={t("privateCollection.description")}
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
        )}
      </form>
    </DynamicDialog>
  );
}
