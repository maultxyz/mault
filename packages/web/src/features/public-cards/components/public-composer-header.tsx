import { Button } from "@/components/ui/button";
import { PAGE_TITLE_CLASS } from "@/lib/constants/nav";
import type { PublicComposerHeaderProps } from "@/lib/interfaces/public-cards";
import { cn } from "@/lib/utils";
import { IconArrowLeft, IconTrash } from "@tabler/icons-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

export function PublicComposerHeader({
  title,
  description,
  isVisible,
  onBack,
  emptyLabel,
  onEmpty,
}: PublicComposerHeaderProps) {
  const { t } = useTranslation("cards");
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (isVisible) headingRef.current?.focus();
  }, [isVisible]);
  return (
    <div className="flex items-start gap-2">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="-ml-1.5 max-md:-mt-1.5"
        aria-label={t("publicBrowse.backToCards")}
        title={t("publicBrowse.backToCards")}
        onClick={onBack}
      >
        <IconArrowLeft />
      </Button>
      <div className="flex min-w-0 flex-1 flex-col">
        <h2 ref={headingRef} tabIndex={-1} className={cn(PAGE_TITLE_CLASS, "outline-none")}>
          {title}
        </h2>
        <p className="text-sm text-foreground/70">{description}</p>
      </div>
      {onEmpty && (
        <Button
          type="button"
          variant="outline"
          className="shrink-0"
          onClick={() => {
            onEmpty();
            headingRef.current?.focus();
          }}
        >
          <IconTrash />
          {emptyLabel}
        </Button>
      )}
    </div>
  );
}
