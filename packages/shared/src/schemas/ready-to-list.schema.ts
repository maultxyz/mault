import { z } from "zod";

export const markReadyToListRequestSchema = z.object({
  collectionGuid: z.string().uuid().optional(),
  intakeGuid: z.string().uuid().optional(),
  markedAt: z.iso.datetime().optional(),
});

export const undoReadyToListRequestSchema = z.object({ markedAt: z.iso.datetime() });

export type MarkReadyToListRequest = z.infer<typeof markReadyToListRequestSchema>;
export type ReadyToListScope = Omit<MarkReadyToListRequest, "markedAt">;
export type UndoReadyToListRequest = z.infer<typeof undoReadyToListRequestSchema>;
