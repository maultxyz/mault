import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BULK_TAG_ACTIONS } from "@/lib/constants/card-tags";
import { CARD_CONDITIONS } from "@magic-vault/shared";
import type { CardBulkEditMenuProps } from "@/lib/interfaces/cards";
import { IconChevronDown, IconPencil, IconRosette, IconSparkles, IconTag } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function CardBulkEditMenu({
  foilOptions,
  tags,
  disabled,
  buttonClassName,
  onSetFoilType,
  onSetCondition,
  onSetTag,
}: CardBulkEditMenuProps) {
  const { t } = useTranslation("cards");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" disabled={disabled} className={buttonClassName} />}>
        <IconPencil />
        {t("cardGrid.bulkEdit")}
        <IconChevronDown />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="center" side="top">
        {foilOptions && (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <IconSparkles />
              {t("cardContextMenu.foil")}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem onClick={() => onSetFoilType(null)}>{t("cardContextMenu.nonFoil")}</DropdownMenuItem>
              {foilOptions.map((option) => (
                <DropdownMenuItem key={option} onClick={() => onSetFoilType(option)}>
                  {option}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )}
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <IconRosette />
            {t("condition.setSelected")}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            {CARD_CONDITIONS.map((option) => (
              <DropdownMenuItem key={option} onClick={() => onSetCondition(option)}>
                {t(`condition.names.${option}`)}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        {tags.length > 0 &&
          BULK_TAG_ACTIONS.map(({ enabled, labelKey }) => (
            <DropdownMenuSub key={labelKey}>
              <DropdownMenuSubTrigger>
                <IconTag />
                {t(labelKey)}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                {tags.map((tag) => (
                  <DropdownMenuItem key={tag} onClick={() => onSetTag(tag, enabled)}>
                    {t(`cardTags.names.${tag}`)}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
