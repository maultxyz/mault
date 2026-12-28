import { latestSessionInit } from "@/lib/session-init-registry";
import { useCollectionStream } from "@/lib/app-stream";
import type {
  ConnectionStatus,
  SessionError,
  SessionMonitorState,
} from "@/lib/interfaces/scanner";
import type { SessionViewer } from "@/lib/interfaces/collections";
import {
  type CardCondition,
  type CardmarketCondition,
  type CardsReviewedEvent,
  type CardTagsChangedEvent,
  withCardTags,
  type Collection,
  type ScannedCard,
  type UnmatchedCard,
  RECENT_SCANNED_CARDS_COUNT,
  UNMATCHED_PREVIEW_COUNT,
} from "@magic-vault/shared";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";


export function useSessionMonitor(
  collectionGuid: string | undefined,
): SessionMonitorState {
  const eventSource = useCollectionStream(collectionGuid);
  return useSessionEvents(collectionGuid, eventSource);
}

export function useSessionEvents(
  collectionGuid: string | undefined,
  eventSource: EventSource | null,
): SessionMonitorState {
  const { t } = useTranslation("scanner");
  const [collection, setCollection] = useState<Collection | null>(null);
  const [recentCards, setRecentCards] = useState<ScannedCard[]>([]);
  const [cardsVersion, setCardsVersion] = useState(0);
  const [scannedCardsVersion, setScannedCardsVersion] = useState(0);
  const [unmatchedVersion, setUnmatchedVersion] = useState(0);
  const [unmatchedScanVersion, setUnmatchedScanVersion] = useState(0);
  const initializedRef = useRef(false);
  const [unmatchedCards, setUnmatchedCards] = useState<UnmatchedCard[]>([]);
  const [unmatchedCount, setUnmatchedCount] = useState(0);
  const [viewers, setViewers] = useState<SessionViewer[]>([]);
  const [errors, setErrors] = useState<SessionError[]>([]);
  const [status, setStatus] = useState<ConnectionStatus>("connecting");

  const pushError = (message: string) =>
    setErrors((prev) => [
      { id: `${Date.now()}-${Math.random()}`, message, timestamp: Date.now() },
      ...prev,
    ]);

  useEffect(() => {
    if (!collectionGuid) return;
    setStatus("connecting");
    initializedRef.current = false;
    setRecentCards([]);
    setUnmatchedCards([]);
    setUnmatchedCount(0);
    setCollection(null);
    setViewers([]);
    setErrors([]);
  }, [collectionGuid]);

  useEffect(() => {
    if (!collectionGuid || !eventSource) return;

    const guid = collectionGuid;
    const es = eventSource;
    const scoped = (name: string) => `session:${guid}:${name}`;
    const listeners: Array<[string, (e: Event) => void]> = [];
    const on = (name: string, handler: (e: Event) => void) => {
      es.addEventListener(name, handler);
      listeners.push([name, handler]);
    };
    const cardsChanged = () => setCardsVersion((v) => v + 1);

    const applySessionInit = (data: string) => {
      const {
        collection,
        recentCards: initRecent,
        unmatchedCards: initUnmatched,
        unmatchedCount: initUnmatchedCount,
        viewers: initViewers,
      } = JSON.parse(data) as {
        collection: Collection;
        recentCards?: ScannedCard[];
        unmatchedCards?: UnmatchedCard[];
        unmatchedCount?: number;
        viewers?: SessionViewer[];
      };
      setCollection(collection);
      setRecentCards(initRecent ?? []);
      if (initializedRef.current) cardsChanged();
      initializedRef.current = true;
      setUnmatchedCards(initUnmatched ?? []);
      setUnmatchedCount(initUnmatchedCount ?? initUnmatched?.length ?? 0);
      if (initViewers) setViewers(initViewers);
      setStatus("connected");
    };
    on(scoped("session_init"), (e) =>
      applySessionInit((e as MessageEvent).data),
    );

    on(scoped("viewers_updated"), (e) => {
      const { viewers: updated } = JSON.parse((e as MessageEvent).data) as {
        viewers: SessionViewer[];
      };
      setViewers(updated);
    });

    on(scoped("card_added"), (e) => {
      const card = JSON.parse((e as MessageEvent).data) as ScannedCard;
      setRecentCards((prev) =>
        [card, ...prev].slice(0, RECENT_SCANNED_CARDS_COUNT),
      );
      setScannedCardsVersion((version) => version + 1);
    });

    on(scoped("card_updated"), (e) => {
      const updated = JSON.parse((e as MessageEvent).data) as ScannedCard;
      setRecentCards((prev) =>
        prev.map((c) => (c.scanId === updated.scanId ? updated : c)),
      );
      cardsChanged();
    });

    on(scoped("card_removed"), (e) => {
      const { scanId } = JSON.parse((e as MessageEvent).data) as {
        scanId: string;
      };
      setRecentCards((prev) => prev.filter((c) => c.scanId !== scanId));
      cardsChanged();
    });

    on(scoped("cards_removed"), (e) => {
      const { scanIds } = JSON.parse((e as MessageEvent).data) as {
        scanIds: string[];
      };
      const ids = new Set(scanIds);
      setRecentCards((prev) => prev.filter((c) => !ids.has(c.scanId)));
      cardsChanged();
    });

    on(scoped("cards_downloaded"), (e) => {
      const { scanIds } = JSON.parse((e as MessageEvent).data) as {
        scanIds: string[];
      };
      const ids = new Set(scanIds);
      setRecentCards((prev) =>
        prev.map((c) => (ids.has(c.scanId) ? { ...c, isDownloaded: true } : c)),
      );
      cardsChanged();
    });

    on(scoped("cards_tags_changed"), (e) => {
      const { scanIds, tags, enabled } = JSON.parse(
        (e as MessageEvent).data,
      ) as CardTagsChangedEvent;
      const ids = new Set(scanIds);
      setRecentCards((prev) =>
        prev.map((c) =>
          ids.has(c.scanId) ? withCardTags(c, tags, enabled) : c,
        ),
      );
      cardsChanged();
    });

    on(scoped("cards_condition_changed"), (e) => {
      const { scanIds, condition, cardmarketCondition } = JSON.parse(
        (e as MessageEvent).data,
      ) as { scanIds: string[]; condition?: CardCondition; cardmarketCondition?: CardmarketCondition | null };
      const ids = new Set(scanIds);
      setRecentCards((prev) =>
        prev.map((c) =>
          ids.has(c.scanId)
            ? {
                ...c,
                condition: condition ?? c.condition,
                cardmarketCondition:
                  cardmarketCondition !== undefined
                    ? (cardmarketCondition ?? undefined)
                    : c.condition === condition
                      ? c.cardmarketCondition
                      : undefined,
              }
            : c,
        ),
      );
      cardsChanged();
    });

    on(scoped("cards_reviewed"), (e) => {
      const { confirmedScanIds, reviewedScanIds } = JSON.parse(
        (e as MessageEvent).data,
      ) as CardsReviewedEvent;
      const confirmedIds = new Set(confirmedScanIds);
      const acceptedIds = new Set([...confirmedScanIds, ...reviewedScanIds]);
      setRecentCards((prev) =>
        prev.map((c) =>
          acceptedIds.has(c.scanId)
            ? {
                ...c,
                reviewed: true,
                lowConfidenceMatch: false,
                corrected: confirmedIds.has(c.scanId) || c.corrected,
              }
            : c,
        ),
      );
      cardsChanged();
    });

    on(scoped("cards_foil_changed"), (e) => {
      const { scanIds, isFoil, foilType } = JSON.parse(
        (e as MessageEvent).data,
      ) as { scanIds: string[]; isFoil: boolean; foilType: string | null };
      const ids = new Set(scanIds);
      setRecentCards((prev) =>
        prev.map((c) =>
          ids.has(c.scanId)
            ? { ...c, isFoil, foilType: foilType ?? undefined }
            : c,
        ),
      );
      cardsChanged();
    });

    on(scoped("cards_cleared"), () => {
      setRecentCards([]);
      cardsChanged();
    });

    on(scoped("unmatched_added"), (e) => {
      const card = JSON.parse((e as MessageEvent).data) as UnmatchedCard;
      setUnmatchedCards((prev) =>
        [card, ...prev].slice(0, UNMATCHED_PREVIEW_COUNT),
      );
      setUnmatchedCount((count) => count + 1);
      setUnmatchedScanVersion((version) => version + 1);
    });

    on(scoped("unmatched_removed"), (e) => {
      const { scanId } = JSON.parse((e as MessageEvent).data) as {
        scanId: string;
      };
      setUnmatchedCards((prev) => prev.filter((c) => c.scanId !== scanId));
      setUnmatchedCount((count) => Math.max(0, count - 1));
      setUnmatchedVersion((version) => version + 1);
    });

    on(scoped("unmatched_cleared"), () => {
      setUnmatchedCards([]);
      setUnmatchedCount(0);
      setUnmatchedVersion((version) => version + 1);
    });

    on(scoped("scan_error"), (e) => {
      const { message } = JSON.parse((e as MessageEvent).data) as {
        message: string;
      };
      pushError(message);
    });

    on("error", () => {
      setStatus("error");
      pushError(t("sessionMonitor.connectionLost"));
    });

    on("open", () => {
      setStatus("connected");
    });
    if (es.readyState === EventSource.OPEN) setStatus("connected");
    const missedInit = latestSessionInit(es, guid);
    if (missedInit) applySessionInit(missedInit);

    return () => {
      for (const [name, handler] of listeners)
        es.removeEventListener(name, handler);
      setStatus("closed");
    };
  }, [eventSource, collectionGuid, t]);

  return {
    collection,
    recentCards,
    cardsVersion,
    scannedCardsVersion,
    unmatchedVersion,
    unmatchedScanVersion,
    unmatchedCards,
    unmatchedCount,
    viewers,
    errors,
    status,
  };
}
