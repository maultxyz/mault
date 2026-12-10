import { Callout } from "@/components/callout";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { OrgProfileDnsRecords } from "@/features/org-profile/components/org-profile-dns-records";
import { OrgProfileDomainUrlRow } from "@/features/org-profile/components/org-profile-domain-url-row";
import {
  ORG_CUSTOM_DOMAIN_STATUS_BADGE_VARIANTS,
  ORG_CUSTOM_DOMAIN_STATUS_NOTE_KEYS,
  ORG_CUSTOM_DOMAIN_STATUS_TEXT_KEYS,
} from "@/lib/constants/org-domains";
import type { OrgProfileCustomDomainDetailsProps } from "@/lib/interfaces/org-profile";
import { IconLoader2, IconRefresh, IconTrash } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function OrgProfileCustomDomainDetails({
  customDomain,
  canEdit,
  onCheck,
  isChecking,
  onRemove,
  isRemoving,
}: OrgProfileCustomDomainDetailsProps) {
  const { t } = useTranslation("org-profile");
  const [isConfirmingRemove, setIsConfirmingRemove] = useState(false);
  const isActive = customDomain.status === "active";

  const confirmRemove = async () => {
    if (await onRemove(customDomain.guid)) setIsConfirmingRemove(false);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="min-w-0 break-all text-sm font-medium">{customDomain.hostname}</p>
        <Badge variant={ORG_CUSTOM_DOMAIN_STATUS_BADGE_VARIANTS[customDomain.status]}>
          {t(ORG_CUSTOM_DOMAIN_STATUS_TEXT_KEYS[customDomain.status])}
        </Badge>
      </div>
      <p role="status" className="text-sm text-foreground/70">
        {t(ORG_CUSTOM_DOMAIN_STATUS_NOTE_KEYS[customDomain.status])}
      </p>
      {isActive ? (
        <OrgProfileDomainUrlRow url={customDomain.url} showsActions />
      ) : (
        <>
          {customDomain.isRootDomain && (
            <Callout variant="info">
              {t("domains.custom.rootDomainNote", { hostname: customDomain.hostname })}
            </Callout>
          )}
          <OrgProfileDnsRecords hostname={customDomain.hostname} records={customDomain.dnsRecords} />
        </>
      )}
      {canEdit && (
        <div className="flex flex-wrap gap-1.5">
          {!isActive && (
            <Button type="button" variant="outline" disabled={isChecking} onClick={() => onCheck(customDomain.guid)}>
              {isChecking ? <IconLoader2 className="animate-spin motion-reduce:animate-none" /> : <IconRefresh />}
              {t("domains.custom.check")}
            </Button>
          )}
          <Button type="button" variant="outline" onClick={() => setIsConfirmingRemove(true)}>
            <IconTrash />
            {t("domains.custom.remove")}
          </Button>
        </div>
      )}
      <ConfirmDialog
        open={isConfirmingRemove}
        onOpenChange={setIsConfirmingRemove}
        title={t("domains.custom.removeTitle")}
        description={t("domains.custom.removeDescription", { hostname: customDomain.hostname })}
        confirmLabel={t("domains.custom.remove")}
        cancelLabel={t("domains.custom.cancel")}
        isPending={isRemoving}
        destructive
        onConfirm={() => void confirmRemove()}
      />
    </div>
  );
}
