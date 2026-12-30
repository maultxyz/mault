import { useOrg } from "@/features/companies/api/use-organization";
import { releaseCanvases } from "@/features/scanner/lib/scan-canvas";
import { useIdentifyVideoCard } from "@/features/storage/api/use-identify-video-card";
import type { CardScanQueue, CardScanQueueInput, QueuedCardScan } from "@/lib/interfaces/storage";
import { HAND_SCAN_MAX_QUEUED_CARDS } from "@magic-vault/shared";
import { useEffect, useRef, useState } from "react";

export function useCardScanQueue<Context>({
  collectionGuid,
  scopeKey = collectionGuid,
  captureContext,
  onIdentified,
  onFailed,
}: CardScanQueueInput<Context>): CardScanQueue {
  const { activeOrg } = useOrg();
  const queuedCards = useRef<QueuedCardScan<Context>[]>([]);
  const [queuedCardCount, setQueuedCardCount] = useState(0);
  const isIdentifying = useRef(false);
  const identified = useRef<Pick<QueuedCardScan<Context>, "expectsDifferentCard" | "context"> | null>(null);
  const lastCardId = useRef<string | null>(null);

  useEffect(() => {
    setQueuedCardCount(0);
    return () => {
      releaseCanvases(queuedCards.current.map(({ settled }) => settled.frame));
      queuedCards.current = [];
    };
  }, [activeOrg?.id, scopeKey]);

  const { isScanning, scanVideoFrame, identifySettledCard } = useIdentifyVideoCard({
    collectionGuid,
    scopeKey,
    onFailed,
    onIdentified: (outcome, isCurrent) => {
      if (!identified.current) return;
      const { expectsDifferentCard, context } = identified.current;
      const cardId = outcome.card?.id ?? null;
      const isGlareOnLastCard = expectsDifferentCard && cardId !== null && cardId === lastCardId.current;
      if (isGlareOnLastCard) return;
      lastCardId.current = cardId;
      return onIdentified(outcome, isCurrent, context);
    },
  });
  const latestIdentifySettledCard = useRef(identifySettledCard);
  latestIdentifySettledCard.current = identifySettledCard;

  const identifyQueuedCards = async () => {
    if (isIdentifying.current) return;
    isIdentifying.current = true;
    try {
      let queued = queuedCards.current.shift();
      while (queued) {
        setQueuedCardCount(queuedCards.current.length);
        identified.current = queued;
        await latestIdentifySettledCard.current(queued.settled);
        releaseCanvases([queued.settled.frame]);
        queued = queuedCards.current.shift();
      }
    } finally {
      isIdentifying.current = false;
    }
  };

  return {
    isScanning,
    canQueueCard: !!collectionGuid && queuedCardCount < HAND_SCAN_MAX_QUEUED_CARDS,
    scanVideoFrame: async (video, canvas) => {
      if (isIdentifying.current) return;
      isIdentifying.current = true;
      identified.current = { expectsDifferentCard: false, context: captureContext() };
      try {
        await scanVideoFrame(video, canvas);
      } finally {
        isIdentifying.current = false;
      }
      void identifyQueuedCards();
    },
    scanSettledCard: (card) => {
      queuedCards.current.push({ ...card, context: captureContext() });
      setQueuedCardCount(queuedCards.current.length);
      void identifyQueuedCards();
    },
  };
}
