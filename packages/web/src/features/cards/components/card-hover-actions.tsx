import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { CARD_CONDITIONS, cardTagsFor, toCardCondition } from "@magic-vault/shared";
import {
  IconBox,
  IconCheck,
  IconRosette,
  IconShare,
  IconSparkles,
  IconTag,
  IconTrash,
} from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useCopyCardShareLink } from "@/features/cards/api/use-copy-card-share-link";
import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { cardHoverActionsPlacement } from "@/features/cards/lib/card-hover-actions-position";
import {
  CARD_HOVER_ACTIONS_NON_FOIL_VALUE,
  CARD_HOVER_ACTIONS_TOOLBAR_CLASS,
} from "@/lib/constants/card-hover-actions";
import type {
  CardHoverActionButtonProps,
  CardHoverActionsProps,
} from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";

function CardHoverActionButton({
  label,
  onClick,
  disabled,
  isDestructive,
  children,
}: CardHoverActionButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            size="icon"
            variant="ghost"
            className={cn(isDestructive && "text-destructive")}
            onClick={onClick}
            disabled={disabled}
            aria-label={label}
          >
            {children}
          </Button>
        }
      />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export function CardHoverActions({
  entry,
  actions,
  anchorRef,
  isHovered,
  onPointerEnter,
  onPointerLeave,
  onRequestMove,
  onRequestRemove,
}: CardHoverActionsProps) {
  const { t } = useTranslation("cards");
  const { copyCardShareLink, isCopying } = useCopyCardShareLink();
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const [openMenuCount, setOpenMenuCount] = useState(0);
  const trackMenu = (open: boolean) =>
    setOpenMenuCount((count) => Math.max(0, count + (open ? 1 : -1)));
  const currentFoil = actions.currentFoil ?? CARD_HOVER_ACTIONS_NON_FOIL_VALUE;
  const toolbarRef = useRef<HTMLDivElement>(null);
  const isVisible = isHovered || openMenuCount > 0;

  useLayoutEffect(() => {
    if (!isVisible) return;
    const place = () => {
      const anchor = anchorRef.current;
      const toolbar = toolbarRef.current;
      if (!anchor || !toolbar) return;
      const rect = anchor.getBoundingClientRect();
      const { top, left } = cardHoverActionsPlacement({
        anchor: { bottom: rect.bottom, left: rect.left, right: rect.right },
        toolbar: { width: toolbar.offsetWidth, height: toolbar.offsetHeight },
        viewport: { width: window.innerWidth, height: window.innerHeight },
      });
      toolbar.style.top = `${top}px`;
      toolbar.style.left = `${left}px`;
    };
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [isVisible, anchorRef]);

  if (!isVisible) return null;

  return createPortal(
    <div
      ref={toolbarRef}
      role="group"
      aria-label={t("cardHoverActions.label", { name: entry.card.name })}
      className={CARD_HOVER_ACTIONS_TOOLBAR_CLASS}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      {actions.canConfirm && (
        <CardHoverActionButton
          label={t("cardContextMenu.markCorrect")}
          onClick={actions.confirm}
        >
          <IconCheck />
        </CardHoverActionButton>
      )}
      <DropdownMenu onOpenChange={trackMenu}>
        <Tooltip>
          <TooltipTrigger
            render={
              <DropdownMenuTrigger
                render={
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={t("condition.label")}
                  />
                }
              />
            }
          >
            <IconRosette />
          </TooltipTrigger>
          <TooltipContent>{t("condition.label")}</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            <DropdownMenuLabel>{t("condition.label")}</DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuRadioGroup
            value={actions.currentCondition}
            onValueChange={(value) => actions.setCondition(toCardCondition(value))}
          >
            {CARD_CONDITIONS.map((option) => (
              <DropdownMenuRadioItem key={option} value={option}>
                {t(`condition.names.${option}`)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu onOpenChange={trackMenu}>
        <Tooltip>
          <TooltipTrigger
            render={
              <DropdownMenuTrigger
                render={
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={t("cardContextMenu.foil")}
                  />
                }
              />
            }
          >
            <IconSparkles />
          </TooltipTrigger>
          <TooltipContent>{t("cardContextMenu.foil")}</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            <DropdownMenuLabel>{t("cardContextMenu.foil")}</DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuRadioGroup
            value={currentFoil}
            onValueChange={(value) =>
              actions.setFoil(
                value === CARD_HOVER_ACTIONS_NON_FOIL_VALUE ? null : String(value),
              )
            }
          >
            <DropdownMenuRadioItem value={CARD_HOVER_ACTIONS_NON_FOIL_VALUE}>
              {t("cardContextMenu.nonFoil")}
            </DropdownMenuRadioItem>
            {actions.foilOptions.map((option) => (
              <DropdownMenuRadioItem key={option} value={option}>
                {option}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu onOpenChange={trackMenu}>
        <Tooltip>
          <TooltipTrigger
            render={
              <DropdownMenuTrigger
                render={
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={t("cardTags.title")}
                  />
                }
              />
            }
          >
            <IconTag />
          </TooltipTrigger>
          <TooltipContent>{t("cardTags.title")}</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            <DropdownMenuLabel>{t("cardTags.title")}</DropdownMenuLabel>
          </DropdownMenuGroup>
          {cardTagsFor(canListOnMarketplaces).map((tag) => (
            <DropdownMenuCheckboxItem
              key={tag}
              checked={actions.tagsSet.includes(tag)}
              onSelect={(event) => event.preventDefault()}
              onClick={() => actions.toggleTag(tag)}
            >
              {t(`cardTags.names.${tag}`)}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <CardHoverActionButton
        label={t("shareCardLink.action")}
        onClick={() => void copyCardShareLink(entry.scanId)}
        disabled={isCopying}
      >
        <IconShare />
      </CardHoverActionButton>
      {actions.canMove && (
        <CardHoverActionButton
          label={t("cardContextMenu.moveToLocation")}
          onClick={onRequestMove}
          disabled={actions.isMovingToLocation}
        >
          <IconBox />
        </CardHoverActionButton>
      )}
      <CardHoverActionButton
        label={t("cardContextMenu.remove", { count: entry.scanIds.length })}
        onClick={onRequestRemove}
        isDestructive
      >
        <IconTrash />
      </CardHoverActionButton>
    </div>,
    document.body,
  );
}
