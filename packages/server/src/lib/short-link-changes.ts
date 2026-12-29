import type { ShortenerLink } from "@magic-vault/shared";
import type { Transaction } from "../db";
import { afterTransactionCommit } from "../db/after-commit";
import { SHORT_LINK_CHANGE_RETRY_DELAYS_MS } from "./constants/short-links";
import { deleteShortLinks, registerShortLinks } from "./shortener-client";

const lastChangeByCode = new Map<string, Promise<void>>();

async function sendWithRetries(send: () => Promise<void>, codeCount: number): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await send();
    } catch (error) {
      const retryDelayMs = SHORT_LINK_CHANGE_RETRY_DELAYS_MS[attempt];
      if (retryDelayMs === undefined) {
        console.error(`[short-links] Giving up on a change to ${codeCount} short link(s)`, error);
        return;
      }
      await new Promise<void>((resolve) => setTimeout(resolve, retryDelayMs).unref());
    }
  }
}

function sendAfterEarlierChanges(codes: string[], send: () => Promise<void>): void {
  if (codes.length === 0) return;
  const earlierChanges = codes.flatMap((code) => lastChangeByCode.get(code) ?? []);
  const change = Promise.all(earlierChanges)
    .then(() => sendWithRetries(send, codes.length))
    .finally(() => {
      for (const code of codes) {
        if (lastChangeByCode.get(code) === change) lastChangeByCode.delete(code);
      }
    });
  for (const code of codes) lastChangeByCode.set(code, change);
}

export function registerShortLinksAfterCommit(tx: Transaction, links: ShortenerLink[]): void {
  afterTransactionCommit(tx, () =>
    sendAfterEarlierChanges(links.map((link) => link.code), () => registerShortLinks(links)),
  );
}

export function deleteShortLinksAfterCommit(tx: Transaction, codes: string[]): void {
  afterTransactionCommit(tx, () => sendAfterEarlierChanges(codes, () => deleteShortLinks(codes)));
}

export async function waitForShortLinkChanges(): Promise<void> {
  await Promise.all(lastChangeByCode.values());
}
