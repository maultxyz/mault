import { useOrg } from "@/features/companies/api/use-organization";
import {
  lookingForListKeys,
  lookingForListQueryOptions,
  saveLookingForList,
} from "@/features/looking-for-list/api/looking-for-list";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import { toast } from "@/lib/toast";
import {
  lookingForListFormSchema,
  type LookingForListFormValues,
  type LookingForListSettings,
} from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function useLookingForListDraft() {
  const { t } = useTranslation("org-profile");
  const queryClient = useQueryClient();
  const { activeOrg } = useOrg();
  const orgId = activeOrg?.id;
  const settingsQuery = useQuery(lookingForListQueryOptions(orgId));
  const settings = settingsQuery.data;
  const values = useMemo<LookingForListFormValues>(
    () => ({ cards: settings?.cards ?? [] }),
    [settings],
  );

  const form = useForm<LookingForListFormValues>({
    resolver: zodResolver(lookingForListFormSchema),
    values,
    resetOptions: { keepDirtyValues: true },
  });

  const save = async (input: LookingForListFormValues) => {
    const previous = queryClient.getQueryData<LookingForListSettings>(
      lookingForListKeys.settings(orgId),
    );
    queryClient.setQueryData<LookingForListSettings>(
      lookingForListKeys.settings(orgId),
      (current) => (current ? { ...current, cards: input.cards } : current),
    );
    const rollBack = () =>
      queryClient.setQueryData(lookingForListKeys.settings(orgId), previous);
    try {
      const result = await saveLookingForList(input.cards);
      if (!result.success || !result.data) {
        rollBack();
        toast.error(
          result.errorCode === "forbidden"
            ? t("lookingFor.errors.forbidden")
            : t("lookingFor.errors.saveFailed"),
        );
        return;
      }
      const saved = result.data;
      queryClient.setQueryData<LookingForListSettings>(lookingForListKeys.settings(orgId), saved);
      form.reset({ cards: saved.cards });
      toast.success(t("lookingFor.saved"));
    } catch {
      rollBack();
      toast.error(t("lookingFor.errors.saveFailed"));
    }
  };

  return {
    control: form.control,
    settings,
    canEdit: settings?.canEdit ?? false,
    isLoading: settingsQuery.isPending,
    isError: settingsQuery.isError,
    refetch: settingsQuery.refetch,
    isDirty: form.formState.isDirty,
    isSaving: form.formState.isSubmitting,
    save: () => void form.handleSubmit(save)(),
    discard: () => form.reset(values, DISCARD_RESET_OPTIONS),
  };
}
