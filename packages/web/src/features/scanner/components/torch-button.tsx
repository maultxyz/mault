import { Button } from "@/components/ui/button";
import type { TorchButtonProps } from "@/lib/interfaces/scanner";
import { IconBulb, IconBulbFilled } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function TorchButton({ torch, size, variant = "outline", className }: TorchButtonProps) {
  const { t } = useTranslation("scanner");
  if (!torch.isSupported) return null;
  return (
    <Button variant={variant} size={size} className={className} aria-pressed={torch.isOn} onClick={torch.toggle}>
      {torch.isOn ? <IconBulbFilled /> : <IconBulb />}
      {t("mobileScan.feedback.torch")}
    </Button>
  );
}
