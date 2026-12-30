import { Button } from "@/components/ui/button";
import { useMarkReadyToList } from "@/features/business/api/use-mark-ready-to-list";
import type { MarkReadyToListButtonProps } from "@/lib/interfaces/business";
import { IconChecks, IconLoader2 } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function MarkReadyToListButton({ scope, scopeName, variant = "outline" }: MarkReadyToListButtonProps) {
  const { t } = useTranslation("business");
  const { canMarkAll, isMarking, markAll } = useMarkReadyToList();
  if (!canMarkAll) return null;
  return (
    <Button
      variant={variant}
      disabled={isMarking}
      aria-label={scopeName ? t("readyToList.markAllIn", { name: scopeName }) : undefined}
      onClick={() => markAll(scope)}
    >
      {isMarking ? <IconLoader2 className="animate-spin motion-reduce:animate-none" /> : <IconChecks />}
      {t("readyToList.markAll")}
    </Button>
  );
}
