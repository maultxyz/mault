import { useShareLinkLengths } from "@/features/share-links/api/use-share-link-lengths";
import { useUpdateShareLink } from "@/features/share-links/api/use-share-links";
import {
  editedShareLinkFormValues,
  shareLinkUpdateRequest,
} from "@/features/share-links/lib/share-link-form-values";
import type { ShareLinkEditor } from "@/lib/interfaces/share-links";
import { monitorLinkSchema, type MonitorLinkFormValues } from "@/schemas/monitor-link.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import type { OrgShareLink } from "@magic-vault/shared";
import { useForm } from "react-hook-form";

export function useShareLinkEditor(link: OrgShareLink | null, onSaved: () => void): ShareLinkEditor {
  const { defaultExpiryDays } = useShareLinkLengths();
  const update = useUpdateShareLink();
  const form = useForm<MonitorLinkFormValues>({ resolver: zodResolver(monitorLinkSchema) });

  return {
    form,
    load: (editedLink) => form.reset(editedShareLinkFormValues(editedLink, defaultExpiryDays)),
    save: async (values) => {
      if (!link) return;
      const isSaved = await update
        .mutateAsync({ guid: link.guid, settings: shareLinkUpdateRequest(values) })
        .then(() => true)
        .catch(() => false);
      if (isSaved) onSaved();
    },
  };
}
