import { useMutation, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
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
import { useToast } from "@/components/ui/toast-provider";
import {
  addLookingForCards,
  lookingForListKeys,
  removeLookingForCards,
  saveMostWantedCards,
} from "@/features/looking-for/api/looking-for-list";
import { useActiveOrgId } from "@/hooks/use-org";
import { LOOKING_FOR_CHANGE_MUTATION_KEY } from "@/lib/constants/looking-for";
import type { LookingForChange } from "@/lib/interfaces/looking-for";

export function useLookingForChanges() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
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
      showToast({
        tone: "destructive",
        message:
          error.message === "forbidden" ? t("lookingFor.managersOnly") : t("lookingFor.trade.updateFailed"),
      });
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
    queryClient.setQueriesData<InfiniteData<PagedList<LookingForManagedCard>>>(
      { queryKey: lookingForListKeys.pages(orgId) },
      (current) =>
        current && {
          ...current,
          pages: current.pages.map((page) => ({ ...page, items: withoutLookingForCards(page.items, cards) })),
        },
    );

  const run = (updateCaches: () => void, send: LookingForChange["send"]): Promise<boolean> =>
    change.mutateAsync({ updateCaches, send }).then(
      () => true,
      () => false,
    );

  const add = (card: LookingForCard) => run(() => {}, () => addLookingForCards([toLookingForCardRef(card)]));

  const remove = async (card: LookingForManagedCard) => {
    const isRemoved = await run(
      () => {
        updateOverview((current) => ({
          ...current,
          mostWanted: withoutLookingForCards(current.mostWanted, [card]),
        }));
        hideFromPages([card]);
      },
      () => removeLookingForCards([card]),
    );
    if (!isRemoved) return;
    const message = t("lookingFor.picker.removed", { name: card.name });
    AccessibilityInfo.announceForAccessibility(message);
    showToast({
      tone: "success",
      message,
      action: {
        label: t("recovery.undo"),
        onPress: () => void run(() => {}, () => addLookingForCards([toLookingForCardAddition(card)])),
      },
    });
  };

  const changeMostWanted = (cards: LookingForManagedCard[]) => {
    if (cards.length > LOOKING_FOR_MOST_WANTED_MAX) {
      const message = t("lookingFor.manage.mostWantedFull", { max: LOOKING_FOR_MOST_WANTED_MAX });
      AccessibilityInfo.announceForAccessibility(message);
      showToast({ message });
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

  return {
    add,
    remove: (card: LookingForManagedCard) => void remove(card),
    changeMostWanted,
    toggleMostWanted: (card: LookingForCard, mostWanted: LookingForManagedCard[]) =>
      changeMostWanted(mostWantedCardsAfterToggle(mostWanted, card)),
  };
}
