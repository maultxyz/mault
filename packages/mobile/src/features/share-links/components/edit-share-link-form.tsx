import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import { shortLinkDomainUseOf } from "@magic-vault/shared";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { updateShareLink } from "@/features/share-links/api/share-links";
import { ShareLinkLabelField } from "@/features/share-links/components/share-link-label-field";
import { ShareLinkOptionSwitches } from "@/features/share-links/components/share-link-option-switches";
import { ShortLinkDomainField } from "@/features/share-links/components/short-link-domain-field";
import { SHARE_LINKS_QUERY_KEY } from "@/lib/constants/share-links";
import type { EditShareLinkFormProps, ShareLinkEditableOptions } from "@/lib/interfaces/share-links";

export function EditShareLinkForm({ link, onClose }: EditShareLinkFormProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [options, setOptions] = useState<ShareLinkEditableOptions>({
    label: link.label ?? "",
    showsPrices: link.showsPrices,
    showsScans: link.showsScans,
    showsStats: link.showsStats !== false,
    requiresGuestContact: link.requiresGuestContact !== false,
    requiresGuestAccount: link.requiresGuestAccount === true,
    shortDomain: link.shortDomain ?? null,
  });
  const changeOptions = (change: Partial<ShareLinkEditableOptions>) =>
    setOptions((current) => ({ ...current, ...change }));

  const save = useMutation({
    mutationFn: () =>
      updateShareLink(link.guid, {
        label: options.label,
        showPrices: options.showsPrices,
        showsScans: options.showsScans,
        showsStats: options.showsStats,
        requireGuestContact: options.requiresGuestContact,
        requireGuestAccount: options.requiresGuestAccount,
        shortDomain: options.shortDomain,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: [SHARE_LINKS_QUERY_KEY], refetchType: "all" });
      AccessibilityInfo.announceForAccessibility(t("shareLinks.updated"));
      onClose();
    },
    onError: () => AccessibilityInfo.announceForAccessibility(t("shareLinks.updateFailed")),
  });

  return (
    <PinnedActionsLayout
      actionsDirection="row"
      actions={
        <>
          <Button variant="secondary" icon="arrowLeft" label={t("common.back")} style={{ flex: 1 }} onPress={onClose} />
          <Button icon="check" label={t("shareLinks.save")} style={{ flex: 1 }} loading={save.isPending} onPress={() => save.mutate()} />
        </>
      }
    >
      {save.isError ? <Callout tone="destructive" title={t("shareLinks.updateFailed")} error={save.error} /> : null}
      <ShareLinkLabelField value={options.label} onChange={(label) => changeOptions({ label })} />
      <ShortLinkDomainField
        use={shortLinkDomainUseOf(link.purpose)}
        value={options.shortDomain}
        onChange={(shortDomain) => changeOptions({ shortDomain })}
      />
      <ShareLinkOptionSwitches kind={link.kind} purpose={link.purpose} options={options} onChange={changeOptions} />
    </PinnedActionsLayout>
  );
}
