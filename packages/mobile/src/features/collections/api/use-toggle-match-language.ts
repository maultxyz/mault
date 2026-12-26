import {
  collectionEditWithMatchLanguageToggled,
  type Collection,
  type EditCollectionFormValues,
} from "@magic-vault/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useToast } from "@/components/ui/toast-provider";
import { collectionsQueryOptions, updateCollection } from "@/features/collections/api/collections";
import { errorMessageWithReason } from "@/lib/error-reason";
import { useActiveOrgId } from "@/hooks/use-org";

export function useToggleMatchLanguage(
  collection: Collection | null | undefined,
  onSaveFailed: () => void,
): (option: string) => void {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const { queryKey } = collectionsQueryOptions(useActiveOrgId());
  const save = useMutation({
    mutationFn: ({ guid, values }: { guid: string; values: EditCollectionFormValues }) =>
      updateCollection(guid, values),
    onMutate: async ({ guid, values }) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, (current) =>
        current?.map((item) =>
          item.guid === guid
            ? { ...item, matchAllLanguages: values.matchAllLanguages, matchLanguages: values.matchLanguages }
            : item,
        ),
      );
      return { previous };
    },
    onSuccess: (collections) => queryClient.setQueryData(queryKey, collections),
    onError: (error, _variables, context) => {
      if (context) queryClient.setQueryData(queryKey, context.previous);
      onSaveFailed();
      showToast({ message: errorMessageWithReason(t("collections.editFailed"), error, t), tone: "destructive" });
    },
  });
  return (option) => {
    if (collection) {
      save.mutate({ guid: collection.guid, values: collectionEditWithMatchLanguageToggled(collection, option) });
    }
  };
}
