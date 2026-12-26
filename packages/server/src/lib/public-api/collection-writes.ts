import { normalizeMatchLanguages, type apiCreateCollectionBodySchema } from "@magic-vault/shared";
import type { z } from "zod";
import type { Transaction } from "../../db";
import { collections } from "../../db/schema";
import { collectionNameTaken } from "../../routes/collections/shared";
import { collectionCreationLimitMessage, countLiveCollections } from "../collection-limit";
import type { AuditRecorder } from "../interfaces/audit";
import type {
  PublicApiCollectionCreateResult,
  PublicApiNewCollection,
} from "../interfaces/public-api";
import { collectionLimitMessage } from "../plan-limit-messages";
import { PublicApiInputError } from "./pagination";

export function resolvePublicApiCollectionLanguages(
  body: z.infer<typeof apiCreateCollectionBodySchema>,
  gameLanguages: readonly string[],
): Pick<PublicApiNewCollection, "lang" | "matchAllLanguages" | "matchLanguages"> {
  if (!gameLanguages.includes(body.lang)) {
    throw new PublicApiInputError(`lang: No ${body.game} cards are available in "${body.lang}".`);
  }
  const matchAllLanguages = body.match_all_languages === true;
  const requestedLanguages = body.match_languages ?? [];
  if (requestedLanguages.length > 0 && !matchAllLanguages) {
    throw new PublicApiInputError("match_languages: Needs match_all_languages to be true.");
  }
  const matchLanguages = normalizeMatchLanguages(requestedLanguages);
  const unknownLanguage = requestedLanguages.find(
    (language) => !gameLanguages.includes(language) || !matchLanguages.includes(language),
  );
  if (unknownLanguage !== undefined) {
    throw new PublicApiInputError(
      `match_languages: No ${body.game} cards are available in "${unknownLanguage}".`,
    );
  }
  return { lang: body.lang, matchAllLanguages, matchLanguages };
}

export async function createPublicApiCollection(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  planCollectionLimit: number | null,
  { name, gameId, gameKey, lang, matchAllLanguages, matchLanguages }: PublicApiNewCollection,
): Promise<PublicApiCollectionCreateResult> {
  const creationLimitMessage = await collectionCreationLimitMessage(tx, orgId);
  if (await collectionNameTaken(tx, orgId, name)) return { status: "name_taken" };
  if (
    planCollectionLimit !== null &&
    (await countLiveCollections(tx, orgId)) >= planCollectionLimit
  ) {
    return { status: "limit_reached", message: collectionLimitMessage(planCollectionLimit) };
  }
  if (creationLimitMessage) return { status: "limit_reached", message: creationLimitMessage };
  const [created] = await tx
    .insert(collections)
    .values({ name, orgId, gameId, lang, matchAllLanguages, matchLanguages, isActive: false })
    .returning({ id: collections.id, guid: collections.guid });
  await audit.record({
    entityType: "collection",
    entityId: created.id,
    action: "collection.created",
    after: { name, game: gameKey, lang, matchAllLanguages, matchLanguages },
    summary: name,
  });
  return {
    status: "ok",
    collection: {
      object: "collection",
      id: created.guid!,
      name,
      game: gameKey,
      lang,
      card_count: 0,
    },
  };
}
