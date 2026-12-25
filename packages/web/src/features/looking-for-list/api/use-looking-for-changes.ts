import { useOrg } from "@/features/companies/api/use-organization";
import {
  addLookingForCards,
  lookingForListKeys,
  removeLookingForCards,
  saveMostWantedCards,
} from "@/features/looking-for-list/api/looking-for-list";
import { LOOKING_FOR_CHANGE_MUTATION_KEY } from "@/lib/constants/looking-for-list";
import type { LookingForChange } from "@/lib/interfaces/looking-for-list";
import { toast } from "@/lib/toast";
import {
  LOOKING_FOR_MOST_WANTED_MAX,
  mostWantedCardsAfterToggle,
  toLookingForCardAddition,
  toLookingForCardRef,
  withoutLookingForCards,
  type LookingForCard,
  type LookingForManagedCard,
  type LookingForOverview,
  type PagedList,
} from "@magic-vault/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function useLookingForChanges() {
  const { t } = useTranslation("cards");
  const queryClient = useQueryClient();
  const { activeOrg } = useOrg();
  const orgId = activeOrg?.id;
  const rootKey = lookingForListKeys.root(orgId);
  const mutationKey = [LOOKING_FOR_CHANGE_MUTATION_KEY, orgId];

  const change = useMutation({
    mutationKey,
    scope: { id: `${LOOKING_FOR_CHANGE_MUTATION_KEY}-${orgId}` },
    mutationFn: async ({ send }: LookingForChange) => {
      const result = await send();
      if (!result.success) throw new Error(result.errorCode);
    },
    onMutate: async ({ updateCaches }) => {
      await queryClient.cancelQueries({ queryKey: rootKey });
      const previous = queryClient.getQueriesData({ queryKey: rootKey });
      updateCaches();
      return { previous };
    },
    onError: (error, _change, context) => {
      for (const [key, data] of context?.previous ?? []) queryClient.setQueryData(key, data);
      toast.error(
        error.message === "forbidden"
          ? t("lookingFor.manage.errors.forbidden")
          : t("lookingFor.manage.errors.saveFailed"),
      );
    },
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey }) === 1) {
        return queryClient.invalidateQueries({ queryKey: rootKey });
      }
    },
  });

  const updateOverview = (update: (current: LookingForOverview) => LookingForOverview) =>
    queryClient.setQueryData<LookingForOverview>(
      lookingForListKeys.overview(orgId),
      (current) => current && update(current),
    );

  const hideFromPages = (cards: LookingForManagedCard[]) =>
    queryClient.setQueriesData<PagedList<LookingForManagedCard>>(
      { queryKey: lookingForListKeys.pages(orgId) },
      (current) => {
        if (!current) return current;
        const items = withoutLookingForCards(current.items, cards);
        return {
          ...current,
          items,
          total: Math.max(current.total - (current.items.length - items.length), 0),
        };
      },
    );

  const run = (updateCaches: () => void, send: LookingForChange["send"]): Promise<boolean> =>
    change.mutateAsync({ updateCaches, send }).then(
      () => true,
      () => false,
    );

  const add = (card: LookingForCard) =>
    run(() => {}, () => addLookingForCards([toLookingForCardRef(card)]));

  const remove = async (cards: LookingForManagedCard[]) => {
    const isRemoved = await run(
      () => {
        updateOverview((current) => ({
          ...current,
          mostWanted: withoutLookingForCards(current.mostWanted, cards),
        }));
        hideFromPages(cards);
      },
      () => removeLookingForCards(cards),
    );
    if (!isRemoved) return;
    toast.success(t("lookingFor.manage.removed", { count: cards.length, name: cards[0]?.name }), {
      action: {
        label: t("lookingFor.manage.undo"),
        onClick: () =>
          void run(() => {}, () => addLookingForCards(cards.map(toLookingForCardAddition))),
      },
    });
  };

  const changeMostWanted = (cards: LookingForManagedCard[]) => {
    if (cards.length > LOOKING_FOR_MOST_WANTED_MAX) {
      toast.warning(t("lookingFor.manage.mostWantedFull", { max: LOOKING_FOR_MOST_WANTED_MAX }));
      return;
    }
    void run(
      () => {
        updateOverview((current) => ({ ...current, mostWanted: cards }));
        hideFromPages(cards);
      },
      () => saveMostWantedCards(cards),
    );
  };

  const toggleMostWanted = (card: LookingForCard, mostWanted: LookingForManagedCard[]) =>
    changeMostWanted(mostWantedCardsAfterToggle(mostWanted, card));

  return {
    add,
    remove: (cards: LookingForManagedCard[]) => void remove(cards),
    changeMostWanted,
    toggleMostWanted,
  };
}
