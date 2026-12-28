import { HotkeyHint } from "@/components/hotkey-hint";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useBusinessWorkflowEnabled } from "@/features/business/api/use-business-stages";
import { useSellingToolsEnabled } from "@/features/business/api/use-selling-tools-enabled";
import { BusinessDetailHeader } from "@/features/business/components/business-detail-header";
import { IntakeStatusBadge } from "@/features/business/components/intake-status-badge";
import { formatDay } from "@/features/business/lib/format";
import { AddCardButtonGroup } from "@/features/cards/components/add-card-button-group";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { intakeReceiptPath } from "@/lib/constants/business";
import { collectionViewPath } from "@/lib/constants/collections";
import { priceLabelsPath } from "@/lib/constants/price-labels";
import type { IntakeLotHeaderProps } from "@/lib/interfaces/business";
import { bulkJobLabel, bulkJobPercent, intakeReference } from "@magic-vault/shared";
import {
  IconArrowsTransferUp,
  IconBolt,
  IconCheck,
  IconDots,
  IconListCheck,
  IconPlus,
  IconPrinter,
  IconScan,
  IconTag,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";

export function IntakeLotHeader({
  lot,
  isAccepting,
  onReview,
  onScan,
  onAddCard,
  onQuickAdd,
  onChangeCollection,
  onFinish,
  onCancel,
  onDelete,
}: IntakeLotHeaderProps) {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const { access } = useBusinessAccess();
  const hasMobileShopTools = useFeatureFlag("mobileShopTools");
  const hasSellingTools = useSellingToolsEnabled();
  const hasMobileQuickAdd = useFeatureFlag("mobileScanTools");
  const isWorkflowEnabled = useBusinessWorkflowEnabled();
  const isOpen = lot.status === "open";
  const canAccept = access?.canAcceptIntake ?? false;
  const canScan = isOpen && !isAccepting && !lot.collectionDeleted;
  const canFinish = isOpen && !isAccepting && canAccept && lot.cardCount > 0;
  const canReview = !canScan && lot.cardCount > 0;
  const canPrintLabels = !access?.isLocked && (!isMobile || hasMobileShopTools);
  const openReceipt = () => window.open(intakeReceiptPath(lot.guid), "_blank");
  const receiptLabel = t(lot.status === "accepted" ? "intake.printReceipt" : "intake.printOffer");
  const showsReceiptButton = !isMobile && lot.status === "accepted";
  const showsReceiptItem = hasSellingTools && !showsReceiptButton && lot.cardCount > 0;
  const showsReviewItem = isMobile && canReview;
  const showsAddCardItem = isMobile && canScan && lot.cardCount > 0;
  const showsChangeCollectionItem = isWorkflowEnabled && isOpen && !isAccepting && canAccept;
  const showsClosingItem = (access?.canCancelIntakes ?? false) && !isAccepting;
  const hasMenuItemsAboveClosing =
    showsReviewItem ||
    showsAddCardItem ||
    showsReceiptItem ||
    canPrintLabels ||
    showsChangeCollectionItem;

  return (
    <BusinessDetailHeader
      title={lot.customerName}
      badges={
        lot.bulkJob?.hasFailed ? (
          <Badge variant="destructive">{t("common:bulkJobs.stopped")}</Badge>
        ) : lot.bulkJob ? (
          <Badge variant="info">
            {t(`common:bulkJobs.status.${bulkJobLabel(lot.bulkJob)}`, {
              percent: bulkJobPercent(lot.bulkJob),
            })}
          </Badge>
        ) : (
          <IntakeStatusBadge status={lot.status} />
        )
      }
      meta={
        <>
          {t(`intake.sourceTypes.${lot.sourceType}`)}
          {!access?.canViewCosts && ` · ${t("intake.cardCount", { count: lot.cardCount })}`}
          {!isMobile && lot.collectionGameName && ` · ${lot.collectionGameName}`}
          {" · "}
          {lot.collectionDeleted ? (
            lot.collectionName
          ) : (
            <Link
              to={collectionViewPath(lot.collectionGuid)}
              className="rounded-sm underline underline-offset-2 hover:text-foreground"
            >
              {lot.collectionName}
            </Link>
          )}
          {lot.destinationLocationName && `, ${lot.destinationLocationName}`}
          {" · "}
          {t(`intake.meta.${lot.status}`, {
            date: formatDay(isOpen ? lot.createdAt : (lot.closedAt ?? lot.acceptedAt ?? lot.createdAt)),
          })}
          {" · "}
          <span className="select-all whitespace-nowrap">
            {t("receipt.reference", { reference: intakeReference(lot.guid) })}
          </span>
        </>
      }
      actions={
        <>
          {!isMobile && canReview && (
            <Button variant="outline" title={t("intake.review.startTitle")} onClick={onReview}>
              <IconListCheck />
              {t("intake.review.start")}
              <HotkeyHint id="reviewStart" />
            </Button>
          )}
          {showsReceiptButton && (
            <Button variant="outline" onClick={openReceipt}>
              <IconPrinter />
              {receiptLabel}
            </Button>
          )}
          {!isMobile && canScan && lot.cardCount > 0 && (
            <AddCardButtonGroup
              onAddCard={onAddCard}
              onQuickAdd={onQuickAdd}
              isAddCardDisabled={access?.isLocked}
            />
          )}
          {!isMobile && canScan && canFinish && (
            <Button variant="outline" onClick={onScan}>
              <IconScan />
              {t("intake.scanCards")}
              <HotkeyHint id="intakeOpenScanner" />
            </Button>
          )}
          {(hasMenuItemsAboveClosing || showsClosingItem) && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={t("intake.moreActions")}
                    title={t("intake.moreActions")}
                  />
                }
              >
                <IconDots />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {showsReviewItem && (
                  <DropdownMenuItem onClick={onReview}>
                    <IconListCheck />
                    {t("intake.review.start")}
                  </DropdownMenuItem>
                )}
                {showsAddCardItem && (
                  <DropdownMenuItem disabled={access?.isLocked} onClick={onAddCard}>
                    <IconPlus />
                    {t("intake.addCard")}
                  </DropdownMenuItem>
                )}
                {showsAddCardItem && hasMobileQuickAdd && (
                  <DropdownMenuItem disabled={access?.isLocked} onClick={onQuickAdd}>
                    <IconBolt />
                    {t("cards:quickAdd.button")}
                  </DropdownMenuItem>
                )}
                {showsReceiptItem && (
                  <DropdownMenuItem onClick={openReceipt}>
                    <IconPrinter />
                    {receiptLabel}
                  </DropdownMenuItem>
                )}
                {canPrintLabels && (
                  <DropdownMenuItem onClick={() => navigate(priceLabelsPath("lot", lot.guid))}>
                    <IconTag />
                    {t("priceLabels.printForLot")}
                  </DropdownMenuItem>
                )}
                {showsChangeCollectionItem && (
                  <DropdownMenuItem disabled={access?.isLocked} onClick={onChangeCollection}>
                    <IconArrowsTransferUp />
                    {t("transfer.change.button")}
                  </DropdownMenuItem>
                )}
                {showsClosingItem && (
                  <>
                    {hasMenuItemsAboveClosing && <DropdownMenuSeparator />}
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={isOpen ? onCancel : onDelete}
                    >
                      {isOpen ? <IconX /> : <IconTrash />}
                      {t(isOpen ? "intake.cancelLot" : "actions.delete")}
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {!isMobile && canFinish ? (
            <Button data-tour="intake-finish" onClick={onFinish}>
              <IconCheck />
              {t("intake.accept")}
            </Button>
          ) : (
            !isMobile &&
            canScan && (
              <Button onClick={onScan}>
                <IconScan />
                {t("intake.scanCards")}
                <HotkeyHint id="intakeOpenScanner" />
              </Button>
            )
          )}
        </>
      }
    />
  );
}
