import "../src/lib/console-timestamps";
import { pool } from "../src/db";
import { refreshCardPrices } from "../src/lib/card-price-refresh";
import { cardPriceRefreshScope } from "../src/lib/card-price-refresh-scope";
import type { PriceSourceChanges } from "../src/lib/interfaces/card-price-refresh-scope";
import { adapterEntriesForGameKeys } from "../src/lib/card-search/resolve";
import { syncCardKingdomPrices } from "../src/lib/cardkingdom-price-sync";
import { syncCardmarketPrices } from "../src/lib/cardmarket-price-sync";
import { syncManapoolPrices } from "../src/lib/manapool-price-sync";
import {
  buildPriceSyncEmbed,
  postDiscordWebhook,
  sendPlatformDiscordNotification,
} from "../src/lib/discord";
import type { PriceSyncSummary } from "../src/lib/interfaces/discord";
import {
  CHECK_PRICES_SYNCED_SERVER_ARGUMENT,
  PRICES_SYNCED_ARGUMENT,
  PRICE_SYNC_FOLLOW_UP_IN_SCRIPT,
  PRICE_SYNC_FOLLOW_UP_SCRIPT_POLL_MS,
} from "../src/lib/constants/price-sync-follow-up";
import type { PriceSyncFollowUpWait } from "../src/lib/interfaces/price-sync-follow-up";
import { refreshPlanConfig } from "../src/lib/plan-config";
import { createPriceSyncFollowUps } from "../src/lib/price-sync-follow-up";
import {
  loadPricesSyncedStatus,
  reportPricesSynced,
  waitForPriceSyncFollowUps,
} from "../src/lib/prices-synced-report";
import { syncTcgplayerPrices } from "../src/lib/tcgplayer-price-sync";
import { syncGameFoilTypesFromTcgplayer } from "../src/lib/tcgplayer-foil-types";
import { syncTcgplayerSkus } from "../src/lib/tcgplayer-sku-sync";

const log = (msg: string) => console.log(`[sync-prices] ${msg}`);
const warnPartialFailure = (msg: string) =>
  console.log(`::warning::[sync-prices] ${msg}`);
const force = process.argv.includes("--force");
const refreshOnly = process.argv.includes("--refresh-only");
const followsUpOnServer = process.argv.includes(PRICES_SYNCED_ARGUMENT);
const onlyChecksServer = process.argv.includes(CHECK_PRICES_SYNCED_SERVER_ARGUMENT);
const priceServer = { apiUrl: process.env.MAULT_API_URL, apiKey: process.env.MAULT_SYNC_API_KEY };
const gameKeys = process.argv
  .find((arg) => arg.startsWith("--games="))
  ?.slice("--games=".length)
  .split(",")
  .map((gameKey) => gameKey.trim())
  .filter(Boolean);
const syncCardKingdom = adapterEntriesForGameKeys(gameKeys).some(
  ([, adapter]) => !!adapter.cardkingdom,
);
const syncManapool = adapterEntriesForGameKeys(gameKeys).some(
  ([, adapter]) => !!adapter.manapool,
);

async function notifyDiscord(summary: PriceSyncSummary): Promise<void> {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  if (webhookUrl) {
    try {
      await postDiscordWebhook(webhookUrl, {
        allowed_mentions: { parse: [] },
        embeds: [buildPriceSyncEmbed(summary)],
      });
      log("Posted price update to Discord.");
    } catch (err) {
      console.log(
        `::warning::Discord price update failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
    return;
  }
  try {
    const outcome = await sendPlatformDiscordNotification(
      "pricing",
      buildPriceSyncEmbed(summary),
    );
    if (outcome === "sent") log("Posted price update to Discord.");
    else if (outcome === "failed") log("Discord price update post failed.");
  } catch (err) {
    console.error("[sync-prices] Discord notification failed:", err);
  }
}

async function followUpOnServer(): Promise<PriceSyncFollowUpWait> {
  await reportPricesSynced({ ...priceServer, syncedAt: new Date() });
  log("Told the server about the new prices. Waiting for repricing and price warnings.");
  return { loadStatus: () => loadPricesSyncedStatus(priceServer) };
}

async function followUpHere(): Promise<PriceSyncFollowUpWait> {
  const followUps = createPriceSyncFollowUps(PRICE_SYNC_FOLLOW_UP_IN_SCRIPT);
  const queuedOrgCount = await followUps.queue(new Date());
  log(`Following up on the prices for ${queuedOrgCount} orgs.`);
  return {
    loadStatus: async () => {
      await followUps.whenIdle();
      return followUps.status();
    },
    pollMs: PRICE_SYNC_FOLLOW_UP_SCRIPT_POLL_MS,
  };
}

async function followUpOnPrices(): Promise<boolean> {
  try {
    const { isFinished, status } = await waitForPriceSyncFollowUps(
      await (followsUpOnServer ? followUpOnServer() : followUpHere()),
    );
    if (status) {
      log(
        `Follow-up: ${status.completedOrgCount} orgs done, ${status.waitingOrgCount} waiting, ${status.failedOrgCount} failed, ${status.repricedCardCount} cards repriced.`,
      );
    }
    if (!isFinished) {
      warnPartialFailure(
        followsUpOnServer
          ? "The server is still following up on the prices. It carries on by itself."
          : "Some orgs are unfinished. The next price sync tries them again.",
      );
    }
    if (!status?.failedOrgCount) return true;
    console.log(`::error::[sync-prices] Repricing or value snapshots failed for ${status.failedOrgCount} orgs.`);
    return false;
  } catch (err) {
    console.log(
      `::error::[sync-prices] The price follow-up didn't start: ${err instanceof Error ? err.message : String(err)}`,
    );
    return false;
  }
}

async function checkServer(): Promise<boolean> {
  try {
    const status = await loadPricesSyncedStatus(priceServer);
    log(`The server accepts the key. Last price sync: ${JSON.stringify(status)}`);
    return true;
  } catch (err) {
    console.log(
      `::error::[sync-prices] The server check failed: ${err instanceof Error ? err.message : String(err)}`,
    );
    return false;
  }
}

async function refresh(): Promise<boolean> {
  log("Refresh only: rebuilding card prices from stored source prices.");
  try {
    await refreshCardPrices({ log, onlyMissing: false, gameKeys });
    return true;
  } catch (err) {
    console.error("[sync-prices] Card price refresh failed:", err);
    return false;
  }
}

async function run(): Promise<boolean> {
  if (gameKeys) log(`Only syncing games: ${gameKeys.join(", ")}.`);
  let ok = true;
  let pulled = force;
  const sources: PriceSyncSummary["sources"] = {};
  const changes: PriceSourceChanges = {
    tcgplayerCategoryIds: [],
    cardmarketGameIds: [],
    hasCardKingdomChanges: false,
    hasManapoolChanges: false,
  };
  try {
    log("TCGplayer: starting.");
    const tcgplayer = await syncTcgplayerPrices({ force, gameKeys, log });
    if (tcgplayer.failedSets > 0) {
      warnPartialFailure(`TCGplayer: ${tcgplayer.failedSets} sets failed.`);
    }
    pulled ||= tcgplayer.prices > 0 || tcgplayer.products > 0;
    changes.tcgplayerCategoryIds.push(...tcgplayer.changedCategoryIds);
    sources.TCGplayer =
      tcgplayer.prices > 0 || tcgplayer.products > 0
        ? {
            status: "updated",
            prices: tcgplayer.prices,
            products: tcgplayer.products,
            failures: tcgplayer.failedSets,
          }
        : tcgplayer.failedSets > 0
          ? { status: "failed" }
          : { status: "unchanged" };
  } catch (err) {
    console.error("[sync-prices] TCGplayer sync failed:", err);
    ok = false;
    sources.TCGplayer = { status: "failed" };
  }
  try {
    log("TCGplayer SKUs: starting.");
    const skus = await syncTcgplayerSkus({ force, gameKeys, log });
    if (skus.failedSets > 0) {
      warnPartialFailure(`TCGplayer SKUs: ${skus.failedSets} sets failed.`);
    }
    pulled ||= skus.sets > 0;
    changes.tcgplayerCategoryIds.push(...skus.changedCategoryIds);
    log(
      skus.skipped
        ? "TCGplayer SKUs: unchanged."
        : `TCGplayer SKUs: ${skus.sets} sets, ${skus.skuRows} rows, ${skus.failedSets} failed.`,
    );
    await syncGameFoilTypesFromTcgplayer({ gameKeys, log });
  } catch (err) {
    console.error("[sync-prices] TCGplayer SKU sync failed:", err);
    ok = false;
  }
  try {
    log("Cardmarket: starting.");
    const cardmarket = await syncCardmarketPrices({ force, gameKeys, log });
    if (cardmarket.failedGames > 0) {
      warnPartialFailure(`Cardmarket: ${cardmarket.failedGames} games failed.`);
    }
    pulled ||= cardmarket.prices > 0 || cardmarket.products > 0;
    changes.cardmarketGameIds.push(...cardmarket.changedGameIds);
    sources.Cardmarket =
      cardmarket.prices > 0 || cardmarket.products > 0
        ? {
            status: "updated",
            prices: cardmarket.prices,
            products: cardmarket.products,
            failures: cardmarket.failedGames,
          }
        : cardmarket.failedGames > 0
          ? { status: "failed" }
          : { status: "unchanged" };
  } catch (err) {
    console.error("[sync-prices] Cardmarket sync failed:", err);
    ok = false;
    sources.Cardmarket = { status: "failed" };
  }
  if (syncCardKingdom) {
    try {
      log("Card Kingdom: starting.");
      const cardKingdom = await syncCardKingdomPrices({ force, log });
      pulled ||= cardKingdom.prices > 0;
      changes.hasCardKingdomChanges = cardKingdom.prices > 0 || cardKingdom.removed > 0;
      sources["Card Kingdom"] =
        cardKingdom.prices > 0
          ? { status: "updated", prices: cardKingdom.prices }
          : { status: "unchanged" };
    } catch (err) {
      console.error("[sync-prices] Card Kingdom sync failed:", err);
      ok = false;
      sources["Card Kingdom"] = { status: "failed" };
    }
  }
  if (syncManapool) {
    try {
      log("Mana Pool: starting.");
      const manapool = await syncManapoolPrices({ force, log });
      pulled ||= manapool.prices > 0;
      changes.hasManapoolChanges = manapool.prices > 0 || manapool.removed > 0;
      sources["Mana Pool"] =
        manapool.prices > 0
          ? { status: "updated", prices: manapool.prices }
          : { status: "unchanged" };
    } catch (err) {
      console.error("[sync-prices] Mana Pool sync failed:", err);
      ok = false;
      sources["Mana Pool"] = { status: "failed" };
    }
  }
  let refreshedCards: number | null = null;
  try {
    const scope = force
      ? {
          gameKeysWithNewPrices: adapterEntriesForGameKeys(gameKeys).map(([gameKey]) => gameKey),
          gameKeysWithoutNewPrices: [],
        }
      : cardPriceRefreshScope(adapterEntriesForGameKeys(gameKeys), changes);
    log(
      scope.gameKeysWithNewPrices.length > 0
        ? `New prices for ${scope.gameKeysWithNewPrices.join(", ")}; other games only price cards that have no price row.`
        : "No new prices pulled; only pricing cards that have no price row.",
    );
    refreshedCards = 0;
    if (scope.gameKeysWithNewPrices.length > 0) {
      refreshedCards += await refreshCardPrices({
        log,
        onlyMissing: false,
        gameKeys: scope.gameKeysWithNewPrices,
      });
    }
    if (scope.gameKeysWithoutNewPrices.length > 0) {
      refreshedCards += await refreshCardPrices({
        log,
        onlyMissing: true,
        gameKeys: scope.gameKeysWithoutNewPrices,
      });
    }
  } catch (err) {
    console.error("[sync-prices] Card price refresh failed:", err);
    ok = false;
  }
  ok = (await followUpOnPrices()) && ok;
  if (pulled) {
    await notifyDiscord({
      forced: force,
      sources,
      refreshedCards,
    });
  }
  return ok;
}

(onlyChecksServer ? checkServer() : refreshPlanConfig().then(() => (refreshOnly ? refresh() : run())))
  .then((ok) => {
    process.exitCode = ok ? 0 : 1;
  })
  .catch((err) => {
    console.error("[sync-prices] Fatal:", err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
