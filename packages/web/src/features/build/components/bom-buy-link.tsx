import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { BOM_BUY_LINK_CLASS } from "@/lib/constants/build";
import type { BomBuyLinkProps } from "@/lib/interfaces/build";
import { IconExternalLink } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function BomBuyLink({ url, partName, confirmation }: BomBuyLinkProps) {
  const { t } = useTranslation("build");
  const [isConfirming, setIsConfirming] = useState(false);
  const label = t("bom.buyAriaLabel", { part: partName });

  if (!confirmation) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" aria-label={label} className={BOM_BUY_LINK_CLASS}>
        <IconExternalLink size={14} />
      </a>
    );
  }

  return (
    <>
      <button type="button" aria-label={label} className={BOM_BUY_LINK_CLASS} onClick={() => setIsConfirming(true)}>
        <IconExternalLink size={14} />
      </button>
      <Dialog open={isConfirming} onOpenChange={setIsConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("bom.buyConfirm.title", { part: partName })}</DialogTitle>
            <DialogDescription>{confirmation}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>{t("bom.buyConfirm.cancel")}</DialogClose>
            <Button
              render={<a href={url} target="_blank" rel="noopener noreferrer" />}
              nativeButton={false}
              onClick={() => setIsConfirming(false)}
            >
              {t("bom.buyConfirm.continue")}
              <IconExternalLink />
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
