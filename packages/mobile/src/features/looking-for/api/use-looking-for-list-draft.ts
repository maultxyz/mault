import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import {
  lookingForListFormSchema,
  type LookingForListFormValues,
  type LookingForListSettings,
} from "@magic-vault/shared";
import { useToast } from "@/components/ui/toast-provider";
import { lookingForListQueryOptions, saveLookingForList } from "@/features/looking-for/api/looking-for-list";
import {
  readLookingForPick,
  startLookingForPick,
  subscribeToLookingForPick,
} from "@/features/looking-for/lib/looking-for-pick";
import { useActiveOrgId } from "@/hooks/use-org";
import { LOOKING_FOR_CARD_PICKER_PATH } from "@/lib/constants/looking-for";
import type { LookingForListDraft } from "@/lib/interfaces/looking-for";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";

export function useLookingForListDraft(): LookingForListDraft {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const options = lookingForListQueryOptions(useActiveOrgId());
  const { data, isError, isFetching, refetch } = useQuery(options);
  const isLoadError = isError && !data;
  const values = useMemo<LookingForListFormValues>(() => ({ cards: data?.cards ?? [] }), [data]);
  const [saveError, setSaveError] = useState(false);
  const form = useForm<LookingForListFormValues>({
    resolver: zodResolver(lookingForListFormSchema),
    values,
    resetOptions: { keepDirtyValues: true },
  });

  useEffect(
    () =>
      subscribeToLookingForPick(() => {
        form.setValue("cards", readLookingForPick().cards, { shouldDirty: true });
      }),
    [form],
  );

  const submit = async ({ cards }: LookingForListFormValues) => {
    setSaveError(false);
    const previous = queryClient.getQueryData<LookingForListSettings>(options.queryKey);
    queryClient.setQueryData(options.queryKey, (current: LookingForListSettings | undefined) =>
      current ? { ...current, cards } : current,
    );
    const rollBack = () => queryClient.setQueryData(options.queryKey, previous);
    try {
      const result = await saveLookingForList(cards);
      if (!result.success || !result.data) {
        rollBack();
        showToast({
          tone: "destructive",
          message: t(`lookingFor.saveErrors.${result.errorCode ?? "invalid"}`),
        });
        return;
      }
      queryClient.setQueryData(options.queryKey, result.data);
      form.reset({ cards: result.data.cards });
      AccessibilityInfo.announceForAccessibility(t("common.changesSaved"));
    } catch {
      rollBack();
      setSaveError(true);
    }
  };

  const showInvalidList = () =>
    showToast({ tone: "destructive", message: t("lookingFor.saveErrors.invalid") });

  return {
    control: form.control,
    canEdit: !!data?.canEdit,
    openCardPicker: () => {
      startLookingForPick(form.getValues("cards"));
      router.push(LOOKING_FOR_CARD_PICKER_PATH);
    },
    isLoading: !data && !isLoadError,
    isLoadError,
    isRetryingLoad: isLoadError && isFetching,
    retryLoad: () => void refetch(),
    refresh: () => queryClient.invalidateQueries({ queryKey: options.queryKey }),
    isDirty: !!data && form.formState.isDirty,
    isSaving: form.formState.isSubmitting,
    saveError,
    save: () => {
      if (data?.canEdit) void form.handleSubmit(submit, showInvalidList)();
    },
    discard: () => form.reset(values, DISCARD_RESET_OPTIONS),
  };
}
