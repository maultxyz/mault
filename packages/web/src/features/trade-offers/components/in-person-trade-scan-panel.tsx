import { Callout } from "@/components/callout";
import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { Button } from "@/components/ui/button";
import { orgSettingsQueryOptions } from "@/features/companies/api/org-settings";
import { useOrg } from "@/features/companies/api/use-organization";
import { useCardScanQueue } from "@/features/storage/api/use-card-scan-queue";
import { CardScanCamera } from "@/features/storage/components/card-scan-camera";
import { findInPersonTradeGivenCopies } from "@/features/trade-offers/api/in-person-trades";
import { IN_PERSON_TRADE_SCAN_NOTICE_VARIANTS } from "@/lib/constants/trade-offers";
import type { InPersonTradeScanNotice, InPersonTradeScanPanelProps } from "@/lib/interfaces/trade-offers";
import {
  DEFAULT_CARD_CONDITION,
  IN_PERSON_TRADE_RECEIVED_CARDS_MAX,
  chooseInPersonTradeGivenCopy,
  inPersonTradeGivenCopySubtitle,
  isScannedTradeCardFoil,
  toTradeOfferCardOption,
  type InPersonTradeGivenCopy,
  type InPersonTradeSide,
} from "@magic-vault/shared";
import { IconX } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export function InPersonTradeScanPanel({
  collection,
  givenScanIds,
  receivedCount,
  onAddGiven,
  onUndoGiven,
  onAddReceived,
  onUndoReceived,
  onClose,
}: InPersonTradeScanPanelProps) {
  const { t } = useTranslation("common");
  const { t: tCards } = useTranslation("cards");
  const headingId = useId();
  const copiesHeadingId = useId();
  const { activeOrg } = useOrg();
  const { data: orgSettings } = useQuery(orgSettingsQueryOptions(activeOrg?.id));
  const [side, setSide] = useState<InPersonTradeSide>("give");
  const [notice, setNotice] = useState<InPersonTradeScanNotice | null>(null);
  const [copyChoices, setCopyChoices] = useState<InPersonTradeGivenCopy[]>([]);
  const finishCopyChoice = useRef<(() => void) | null>(null);
  const noticeId = useRef(0);
  const latestGivenScanIds = useRef(givenScanIds);
  latestGivenScanIds.current = givenScanIds;
  const gameKey = collection.game?.key ?? "";

  const showNotice = (next: Omit<InPersonTradeScanNotice, "noticeId">) => {
    noticeId.current += 1;
    setNotice({ ...next, noticeId: noticeId.current });
  };

  const waitForCopyChoice = (copies: InPersonTradeGivenCopy[]) =>
    new Promise<void>((resolve) => {
      finishCopyChoice.current = resolve;
      setNotice(null);
      setCopyChoices(copies);
    });
  const closeCopyChoice = () => {
    setCopyChoices([]);
    finishCopyChoice.current?.();
    finishCopyChoice.current = null;
  };
  useEffect(() => () => finishCopyChoice.current?.(), []);
  useEffect(() => closeCopyChoice(), [collection.guid]);

  const giveCopy = (copy: InPersonTradeGivenCopy, isUnsureMatch: boolean) => {
    const isAdded = onAddGiven({
      scanId: copy.scanId,
      name: copy.cardName,
      subtitle: inPersonTradeGivenCopySubtitle(copy, tCards("foil")),
      imageUrl: copy.imageUrl,
    });
    showNotice(
      isAdded
        ? { kind: "added-given", cardName: copy.cardName, isUnsureMatch, undo: () => onUndoGiven(copy.scanId) }
        : { kind: "limit-reached" },
    );
  };

  const { isScanning, canQueueCard, scanVideoFrame, scanSettledCard } = useCardScanQueue<InPersonTradeSide>({
    collectionGuid: gameKey ? collection.guid : null,
    captureContext: () => side,
    onFailed: () => showNotice({ kind: "failed" }),
    onIdentified: async ({ card, matched }, isCurrent, scannedSide) => {
      if (!card) {
        showNotice({ kind: "no-match" });
        return;
      }
      const isUnsureMatch = matched?.lowConfidenceMatch === true;
      if (scannedSide === "give") {
        const choice = chooseInPersonTradeGivenCopy(
          await findInPersonTradeGivenCopies({
            gameKey,
            cardId: card.id,
            cardName: card.name,
            excludedScanIds: latestGivenScanIds.current,
          }),
        );
        if (!isCurrent()) return;
        if (choice.kind === "not-owned") showNotice({ kind: "not-owned", cardName: card.name });
        else if (choice.kind === "add") giveCopy(choice.copy, isUnsureMatch);
        else await waitForCopyChoice(choice.copies);
        return;
      }
      const received = {
        option: toTradeOfferCardOption({ ...card, lang: card.lang ?? collection.lang }, gameKey),
        quantity: 1,
        condition: DEFAULT_CARD_CONDITION,
        isFoil: isScannedTradeCardFoil(card, matched, {
          gameKey,
          fallbackFoilTypes: collection.game?.foilTypes ?? [],
          isFoilStarDetectionEnabled: orgSettings?.foilStarDetectionEnabled ?? false,
        }),
        ...(card.lang ? { scannedLang: card.lang } : {}),
      };
      showNotice(
        onAddReceived(received)
          ? { kind: "added-received", cardName: card.name, isUnsureMatch, undo: () => onUndoReceived(received) }
          : { kind: "limit-reached" },
      );
    },
  });

  const noticeTitle = (current: InPersonTradeScanNotice) => {
    const name = current.cardName ?? "";
    switch (current.kind) {
      case "added-given":
        return t("tradeOffers.inPerson.scanAddedGiven", { name });
      case "added-received":
        return t("tradeOffers.inPerson.scanAdded", { name });
      case "not-owned":
        return t("tradeOffers.inPerson.scanNotOwned", { name });
      case "limit-reached":
        return t("tradeOffers.inPerson.cardLimitReached", { count: IN_PERSON_TRADE_RECEIVED_CARDS_MAX });
      case "no-match":
        return t("tradeOffers.inPerson.scanNoMatch");
      case "failed":
        return t("tradeOffers.inPerson.scanFailed");
    }
  };

  return (
    <section
      aria-labelledby={headingId}
      className="grid gap-3 rounded-card border bg-card p-4 animate-in fade-in motion-reduce:animate-none md:grid-cols-[18rem_minmax(0,1fr)] md:gap-2.5 md:p-2.5"
    >
      <div className="flex flex-col gap-3 md:gap-2">
        <CardScanCamera
          canScan={!!gameKey}
          isScanning={isScanning}
          scanLabel={t("tradeOffers.inPerson.scanButton")}
          cameraFailedMessage={t("tradeOffers.inPerson.cameraFailed")}
          videoClassName="aspect-[4/3]"
          onScan={(video, canvas) => void scanVideoFrame(video, canvas)}
          automatic={{
            canCapture: canQueueCard,
            offersScanAgain: notice?.kind === "no-match" || notice?.kind === "failed",
            scanAgainLabel: t("tradeOffers.inPerson.scanAgain"),
            onCapture: scanSettledCard,
          }}
        />
      </div>
      <div className="flex min-w-0 flex-col gap-3 md:gap-2">
        <div className="flex items-center justify-between gap-2">
          <h3 id={headingId} className="font-heading text-sm font-semibold">
            {t("tradeOffers.inPerson.scanCards")}
          </h3>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t("tradeOffers.inPerson.closeScanner")}
            onClick={onClose}
          >
            <IconX />
          </Button>
        </div>
        <ResponsiveSegmented<InPersonTradeSide>
          label={t("tradeOffers.inPerson.scanSide")}
          value={side}
          onChange={(next) => {
            setSide(next);
            setNotice(null);
            closeCopyChoice();
          }}
          items={[
            { key: "give", label: t("tradeOffers.inPerson.giveTitle", { count: givenScanIds.length }) },
            { key: "get", label: t("tradeOffers.inPerson.getTitle", { count: receivedCount }) },
          ]}
        />
        <div role="status">
          {notice ? (
            <Callout
              key={notice.noticeId}
              variant={notice.isUnsureMatch ? "warning" : IN_PERSON_TRADE_SCAN_NOTICE_VARIANTS[notice.kind]}
              className="animate-in fade-in motion-reduce:animate-none"
            >
              {noticeTitle(notice)}
              {notice.isUnsureMatch ? ` ${t("tradeOffers.inPerson.scanUnsure")}` : null}
            </Callout>
          ) : copyChoices.length > 0 ? (
            <p id={copiesHeadingId} className="text-control font-medium">
              {t("tradeOffers.inPerson.chooseCopyTitle")}{" "}
              <span className="font-normal text-foreground/70">
                {t("tradeOffers.inPerson.chooseCopyDescription")}
              </span>
            </p>
          ) : (
            <p className="text-xs text-foreground/70">
              {t(side === "give" ? "tradeOffers.inPerson.scanGiveHint" : "tradeOffers.inPerson.scanGetHint")}
            </p>
          )}
        </div>
        {notice?.undo && (
          <Button
            type="button"
            variant="outline"
            className="self-start"
            onClick={() => {
              notice.undo?.();
              setNotice(null);
            }}
          >
            {t("tradeOffers.inPerson.scanUndo")}
          </Button>
        )}
        {copyChoices.length > 0 && (
          <>
            <ul aria-labelledby={copiesHeadingId} className="flex max-h-56 flex-col gap-1.5 overflow-y-auto">
              {copyChoices.map((copy) => (
                <li key={copy.scanId}>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 rounded-lg bg-foreground/6 p-2 text-left outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                    onClick={() => {
                      giveCopy(copy, false);
                      closeCopyChoice();
                    }}
                  >
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-control font-medium">{copy.cardName}</span>
                      <span className="text-xs text-foreground/70">
                        {inPersonTradeGivenCopySubtitle(copy, tCards("foil"))}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs text-foreground/70 tabular-nums">
                      {t("tradeOffers.inPerson.copiesOwned", { count: copy.copyCount })}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <Button type="button" variant="outline" className="self-start" onClick={closeCopyChoice}>
              {t("actions.cancel")}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
