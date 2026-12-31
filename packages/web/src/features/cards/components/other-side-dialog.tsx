import { OtherSidePicker } from "@/features/cards/components/other-side-picker";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { OtherSideDialogProps } from "@/lib/interfaces/cards";
import { useTranslation } from "react-i18next";

export function OtherSideDialog({
  open,
  onOpenChange,
  sides,
  selectedSide,
  onChange,
}: OtherSideDialogProps) {
  const { t } = useTranslation("cards");
  const choose = (side: string | null) => {
    onChange(side);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("tokenBack.title")}</DialogTitle>
          <DialogDescription>{t("tokenBack.description")}</DialogDescription>
        </DialogHeader>
        <OtherSidePicker
          sides={sides}
          selectedSide={selectedSide}
          onChoose={choose}
          onChooseNone={() => choose(null)}
        />
      </DialogContent>
    </Dialog>
  );
}
