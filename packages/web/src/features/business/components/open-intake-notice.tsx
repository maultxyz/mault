import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useOpenBuy } from "@/features/business/api/use-open-buy";
import { IntakeCancelDialog } from "@/features/business/components/intake-cancel-dialog";
import { intakeLotPath } from "@/lib/constants/business";
import type { OpenIntakeNoticeProps } from "@/lib/interfaces/business";
import { IconInfoCircle } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function OpenIntakeNotice({ collectionGuid }: OpenIntakeNoticeProps) {
  const { t } = useTranslation("business");
  const { access } = useBusinessAccess();
  const { openBuy } = useOpenBuy(collectionGuid);
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  if (!openBuy) return null;

  return (
    <div className="px-4 pt-4">
      <Callout
        variant="info"
        icon={IconInfoCircle}
        title={t("banner.title", { name: openBuy.customerName })}
      >
        <p>{t("banner.description", { collection: openBuy.collectionName })}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button
            variant="outline"
            nativeButton={false}
            role="link"
            render={<Link to={intakeLotPath(openBuy.guid)} />}
          >
            {t("banner.open")}
          </Button>
          {access?.canCancelIntakes && (
            <Button variant="destructive" onClick={() => setIsCancelOpen(true)}>
              {t("intake.cancelLot")}
            </Button>
          )}
        </div>
      </Callout>
      <IntakeCancelDialog lot={openBuy} open={isCancelOpen} onOpenChange={setIsCancelOpen} />
    </div>
  );
}
