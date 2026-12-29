import type { SellPriceConfig } from "@magic-vault/shared";
import { eq, sql } from "drizzle-orm";
import { authProvider } from "../../auth";
import { db, type Transaction } from "../../db";
import {
  collectionCards,
  organizationMembershipGrants,
  orgSettings,
  platformFeatureFlags,
  sandboxOrganizations,
  soundClips,
  unmatchedCards,
} from "../../db/schema";
import { createBulkJob } from "../bulk-jobs/jobs";
import { announceAndStartBulkJob } from "../bulk-jobs/runner";
import { SANDBOX_ORGANIZATION_NAME_PREFIX } from "../constants/sandbox-organizations";
import { refreshFeatureFlags } from "../feature-flags";
import { syncOrgShortLinksInBackground } from "../short-links";
import type {
  SandboxCopyItem,
  SandboxCopyScope,
  SandboxCreationResult,
  SandboxJobStarter,
} from "../interfaces/sandbox-organizations";
import { copyOrgRows } from "./copy-rows";
import { sandboxGuid } from "./identifiers";
import { sandboxJobActor } from "./job-actor";
import { listSandboxOrganizationIds } from "./lookup";
import { organizationTableCopies } from "./table-copies";

export function distinctSandboxName(sourceName: string, takenNames: ReadonlySet<string>): string {
  const name = `${SANDBOX_ORGANIZATION_NAME_PREFIX}${sourceName}`;
  let candidate = name;
  for (let number = 2; takenNames.has(candidate); number++) candidate = `${name} (${number})`;
  return candidate;
}

async function loadFileKeys(tx: Transaction, orgId: string): Promise<string[]> {
  const settings = await tx
    .select({
      photo: orgSettings.shopPhotoKey,
      lightLogo: orgSettings.shopLogoLightKey,
      darkLogo: orgSettings.shopLogoDarkKey,
    })
    .from(orgSettings)
    .where(eq(orgSettings.orgId, orgId));
  const clips = await tx
    .select({ key: soundClips.storageKey })
    .from(soundClips)
    .where(eq(soundClips.orgId, orgId));
  return [
    ...settings.flatMap((row) => [row.photo, row.lightLogo, row.darkLogo]),
    ...clips.map((clip) => clip.key),
  ].filter((key): key is string => !!key);
}

async function loadCopyItems(
  tx: Transaction,
  orgId: string,
  fileKeys: string[],
): Promise<SandboxCopyItem[]> {
  const unmatched = await tx
    .select({ id: unmatchedCards.id })
    .from(unmatchedCards)
    .where(eq(unmatchedCards.orgId, orgId))
    .orderBy(unmatchedCards.id);
  const cards = await tx
    .select({ id: collectionCards.id })
    .from(collectionCards)
    .where(eq(collectionCards.orgId, orgId))
    .orderBy(collectionCards.id);
  return [
    ...fileKeys.map((key): SandboxCopyItem => ["file", key]),
    ...unmatched.map(({ id }): SandboxCopyItem => ["unmatchedCard", id]),
    ...cards.map(({ id }): SandboxCopyItem => ["card", id]),
  ];
}

async function pointSettingsAtSandbox(tx: Transaction, { sandboxOrgId }: SandboxCopyScope): Promise<void> {
  const [settings] = await tx
    .select({ sellConfig: orgSettings.sellConfig, employeeTitles: orgSettings.employeeTitles })
    .from(orgSettings)
    .where(eq(orgSettings.orgId, sandboxOrgId));
  if (!settings) return;
  const sellConfig = settings.sellConfig as Partial<SellPriceConfig> | null;
  const employeeTitles = settings.employeeTitles as Record<string, unknown> | null;
  await tx
    .update(orgSettings)
    .set({
      sellConfig: sellConfig?.rules
        ? {
            ...sellConfig,
            rules: sellConfig.rules.map((rule) => ({
              ...rule,
              match: {
                ...rule.match,
                ...(rule.match?.collectionGuids
                  ? {
                      collectionGuids: rule.match.collectionGuids.map((guid) =>
                        sandboxGuid(sandboxOrgId, guid),
                      ),
                    }
                  : {}),
              },
            })),
          }
        : sellConfig,
      employeeTitles: employeeTitles ? { ...employeeTitles, titleGuidByUserId: {} } : null,
    })
    .where(eq(orgSettings.orgId, sandboxOrgId));
}

export async function copyOrganizationWithoutCards(
  tx: Transaction,
  scope: SandboxCopyScope,
): Promise<SandboxCopyItem[]> {
  const fileKeys = await loadFileKeys(tx, scope.sourceOrgId);
  const items = await loadCopyItems(tx, scope.sourceOrgId, fileKeys);
  for (const copy of organizationTableCopies(scope, fileKeys)) await copyOrgRows(tx, scope, copy);
  await pointSettingsAtSandbox(tx, scope);
  await tx
    .update(platformFeatureFlags)
    .set({ organizationIds: sql`array_append(${platformFeatureFlags.organizationIds}, ${scope.sandboxOrgId}::text)` })
    .where(sql`${scope.sourceOrgId}::text = ANY(${platformFeatureFlags.organizationIds})`);
  return items;
}

export async function createSandboxOrganization(
  sourceOrgId: string,
  { orgId: adminOrgId, userId: createdByUserId }: SandboxJobStarter,
): Promise<SandboxCreationResult> {
  const sandboxOrgIds = await listSandboxOrganizationIds();
  if (sandboxOrgIds.includes(sourceOrgId)) return { status: "isSandbox" };
  const names = await authProvider.getOrganisationNames([sourceOrgId, ...sandboxOrgIds]);
  const sourceName = names.get(sourceOrgId);
  if (!sourceName) return { status: "notFound" };
  const name = distinctSandboxName(sourceName, new Set(names.values()));

  const { sandboxOrgId, job } = await db.transaction(async (tx) => {
    const sandboxOrgId = await authProvider.createOrganisation(tx, { name, ownerUserId: createdByUserId });
    await tx.insert(sandboxOrganizations).values({ orgId: sandboxOrgId, sourceOrgId, createdByUserId });
    await tx
      .insert(organizationMembershipGrants)
      .values({ userId: createdByUserId, orgId: sandboxOrgId })
      .onConflictDoNothing();
    const items = await copyOrganizationWithoutCards(tx, { sourceOrgId, sandboxOrgId });
    const job = await createBulkJob(tx, {
      orgId: adminOrgId,
      subjectGuid: sandboxOrgId,
      subjectName: sourceName,
      plan: { kind: "sandboxCopy", sourceOrgId, sandboxOrgId, items },
      actor: sandboxJobActor({ orgId: adminOrgId, userId: createdByUserId }),
    });
    return { sandboxOrgId, job };
  });
  await refreshFeatureFlags();
  syncOrgShortLinksInBackground(sandboxOrgId);
  announceAndStartBulkJob(job);
  return { status: "created", organization: { id: sandboxOrgId, name } };
}
