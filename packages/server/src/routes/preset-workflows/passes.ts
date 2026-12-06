import {
  PRESET_PASS_SOURCES,
  SET_NAME_MAX_LENGTH,
  computeBinCount,
  orderedWorkflowSteps,
  workflowForPreset,
  type PresetPassSource,
} from "@magic-vault/shared";
import { and, eq, inArray } from "drizzle-orm";
import { Hono, type Context } from "hono";
import type { Transaction } from "../../db";
import {
  bins,
  binSets,
  presetWorkflowSteps,
  presetWorkflows,
} from "../../db/schema";
import { auditedQuery } from "../../lib/audit/audited-query";
import { binSetCreationLimitMessage } from "../../lib/bin-set-limits";
import { isFeatureEnabled } from "../../lib/feature-flags";
import {
  loadPresetWorkflows,
  presetWorkflowNameTaken,
} from "../../lib/preset-workflows";
import {
  isPlatformStaff,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import {
  binInsertValues,
  binSetNameTaken,
  emptyRules,
  getModuleCount,
  resetPickList,
} from "../bins/shared";
import { presetWorkflowsAndPresetsResult } from "./shared";

async function freeName(
  baseName: string,
  isTaken: (name: string) => Promise<boolean>,
): Promise<string> {
  for (let attempt = 1; ; attempt += 1) {
    const suffix = attempt === 1 ? "" : ` ${attempt}`;
    const name = `${baseName.slice(0, SET_NAME_MAX_LENGTH - suffix.length)}${suffix}`;
    if (!(await isTaken(name))) return name;
  }
}

async function findPassPreset(tx: Transaction, orgId: string, guid: string) {
  return tx.query.binSets.findFirst({
    where: (t, { eq, and }) =>
      and(eq(t.guid, guid), eq(t.orgId, orgId), eq(t.isDeleted, false)),
    columns: {
      id: true,
      guid: true,
      name: true,
      description: true,
      gameId: true,
      isActive: true,
    },
    with: {
      bins: { where: (bin, { eq }) => eq(bin.isDeleted, false) },
    },
  });
}

async function removePass(c: Context<AppEnv>) {
  const orgId = c.get("orgId");
  const isStaff = await isPlatformStaff(c.get("userId"));
  if (!isFeatureEnabled("sortingPasses", { orgId, isStaff })) {
    return c.json({ success: false, message: "Not found." }, 404);
  }
  const stepGuid = c.req.param("stepGuid");
  const body = await c.req
    .json<{ deletePreset?: boolean }>()
    .catch(() => ({ deletePreset: false }));
  const result = await auditedQuery(c, async (tx) => {
    const allWorkflows = await loadPresetWorkflows(tx, orgId);
    const workflow = allWorkflows.find((candidate) =>
      candidate.steps.some((step) => step.guid === stepGuid),
    );
    const removed = workflow?.steps.find((step) => step.guid === stepGuid);
    if (!workflow || !removed) {
      return { success: false as const, message: "Pass not found." };
    }
    if (workflow.isActive && workflow.activeStepGuid === stepGuid) {
      return {
        success: false as const,
        message: "Switch the sorter to another pass first.",
      };
    }
    const liveWorkflow = and(
      eq(presetWorkflows.guid, workflow.guid),
      eq(presetWorkflows.orgId, orgId),
    );
    await tx
      .update(presetWorkflowSteps)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(
        and(
          eq(presetWorkflowSteps.guid, stepGuid),
          eq(presetWorkflowSteps.orgId, orgId),
        ),
      );
    const remaining = orderedWorkflowSteps(workflow).filter(
      (step) => step.guid !== stepGuid,
    );
    if (remaining.length <= 1) {
      await tx
        .update(presetWorkflows)
        .set({
          isDeleted: true,
          isActive: false,
          activeStepGuid: null,
          updatedAt: new Date(),
        })
        .where(liveWorkflow);
    } else {
      for (const [position, step] of remaining.entries()) {
        await tx
          .update(presetWorkflowSteps)
          .set({
            position,
            isResortMode: position > 0 && step.isResortMode,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(presetWorkflowSteps.guid, step.guid),
              eq(presetWorkflowSteps.orgId, orgId),
            ),
          );
      }
    }
    const isUsedElsewhere = allWorkflows.some((candidate) =>
      candidate.steps.some(
        (step) =>
          step.guid !== stepGuid && step.presetGuid === removed.presetGuid,
      ),
    );
    if (body.deletePreset === true && !isUsedElsewhere) {
      await tx
        .update(binSets)
        .set({ isDeleted: true })
        .where(
          and(
            inArray(binSets.guid, [removed.presetGuid]),
            eq(binSets.orgId, orgId),
            eq(binSets.isActive, false),
            eq(binSets.isDeleted, false),
          ),
        );
    }
    return {
      ...(await presetWorkflowsAndPresetsResult(tx, orgId)),
      nextPresetGuid:
        remaining.find((step) => step.presetGuid !== removed.presetGuid)
          ?.presetGuid ?? null,
    };
  });
  return c.json(result);
}

export const presetWorkflowPassesRoute = new Hono<AppEnv>()
  .post(
  "/passes/:stepGuid/remove",
  requireAuth,
  requireOrg,
  removePass,
)
  .post(
  "/passes",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const isStaff = await isPlatformStaff(c.get("userId"));
    if (!isFeatureEnabled("sortingPasses", { orgId, isStaff })) {
      return c.json({ success: false, message: "Not found." }, 404);
    }
    const body = await c.req.json<{
      presetGuid: string;
      source: PresetPassSource;
      name?: string;
      existingPresetGuid?: string;
    }>();
    const passName = typeof body.name === "string" ? body.name.trim() : "";
    if (
      typeof body.presetGuid !== "string" ||
      !PRESET_PASS_SOURCES.includes(body.source) ||
      (body.source === "existing"
        ? typeof body.existingPresetGuid !== "string"
        : !passName)
    ) {
      return c.json({ success: false, message: "Invalid pass." }, 400);
    }

    const result = await auditedQuery(c, async (tx) => {
      const preset = await findPassPreset(tx, orgId, body.presetGuid);
      if (!preset) {
        return { success: false as const, message: "Preset not found." };
      }
      const gameId = preset.gameId;

      let nextPresetGuid: string;
      if (body.source === "existing") {
        const existing = await findPassPreset(
          tx,
          orgId,
          body.existingPresetGuid!,
        );
        if (!existing || existing.gameId !== gameId) {
          return { success: false as const, message: "Preset not found." };
        }
        nextPresetGuid = existing.guid!;
      } else {
        const presetLimitMessage = await binSetCreationLimitMessage(tx, orgId);
        if (presetLimitMessage) {
          return { success: false as const, message: presetLimitMessage };
        }
        const name = await freeName(passName, (candidate) =>
          binSetNameTaken(tx, orgId, gameId, candidate),
        );
        const [created] = await tx
          .insert(binSets)
          .values({
            name,
            description: body.source === "copy" ? preset.description : "",
            isActive: false,
            gameId,
            orgId,
          })
          .returning({ id: binSets.id, guid: binSets.guid });
        const newBins =
          body.source === "copy" && preset.bins.length > 0
            ? preset.bins.map((bin) => ({
                binNumber: bin.binNumber,
                rules: bin.rules,
                isCatchAll: bin.isCatchAll,
                isOverride: bin.isOverride,
                overridePriority: bin.overridePriority,
                lowMatchPercent: bin.lowMatchPercent,
                maxCopies: bin.maxCopies,
                maxCopiesBy: bin.maxCopiesBy,
                maxCards: bin.maxCards,
                overflowBin: bin.overflowBin,
                isDisabled: bin.isDisabled,
                pickList: resetPickList(bin.pickList),
                repackPriority: bin.repackPriority,
                binSet: created.id,
                orgId,
              }))
            : Array.from(
                { length: computeBinCount(await getModuleCount(tx, orgId)) },
                (_, index) =>
                  binInsertValues(
                    {
                      binNumber: index + 1,
                      rules: emptyRules(),
                      isCatchAll: false,
                      isOverride: false,
                    },
                    created.id,
                    orgId,
                  ),
              );
        await tx.insert(bins).values(newBins);
        nextPresetGuid = created.guid!;
      }

      const existingWorkflow = workflowForPreset(
        await loadPresetWorkflows(tx, orgId),
        preset.guid,
      );

      let workflowId: number;
      let nextPosition: number;
      if (existingWorkflow) {
        const [row] = await tx
          .select({ id: presetWorkflows.id })
          .from(presetWorkflows)
          .where(
            and(
              eq(presetWorkflows.guid, existingWorkflow.guid),
              eq(presetWorkflows.orgId, orgId),
            ),
          )
          .limit(1);
        workflowId = row.id;
        nextPosition =
          Math.max(...existingWorkflow.steps.map((step) => step.position)) + 1;
      } else {
        const workflowName = await freeName(preset.name, (candidate) =>
          presetWorkflowNameTaken(tx, orgId, gameId, candidate),
        );
        const [workflow] = await tx
          .insert(presetWorkflows)
          .values({ name: workflowName, gameId, orgId })
          .returning({ id: presetWorkflows.id });
        const [firstStep] = await tx
          .insert(presetWorkflowSteps)
          .values({
            workflowId: workflow.id,
            position: 0,
            presetGuid: preset.guid!,
            isResortMode: false,
            orgId,
          })
          .returning({ guid: presetWorkflowSteps.guid });
        if (preset.isActive) {
          await tx
            .update(presetWorkflows)
            .set({ isActive: true, activeStepGuid: firstStep.guid })
            .where(eq(presetWorkflows.id, workflow.id));
        }
        workflowId = workflow.id;
        nextPosition = 1;
      }
      await tx.insert(presetWorkflowSteps).values({
        workflowId,
        position: nextPosition,
        presetGuid: nextPresetGuid,
        isResortMode: true,
        orgId,
      });
      return {
        ...(await presetWorkflowsAndPresetsResult(tx, orgId)),
        createdPresetGuid: nextPresetGuid,
      };
    });
    return c.json(result);
  },
);
