import {
  assignStoragePlanLocations,
  PRESET_FILL_STORAGE_LOCATIONS_MAX,
  type StoragePlanBinAssignments,
} from "@magic-vault/shared";
import type { StoragePlanDraft } from "@/lib/interfaces/rules";

const listeners = new Set<() => void>();
let draft: StoragePlanDraft = { isOpen: false, locationGuids: [], binAssignments: {} };

function update(next: StoragePlanDraft): void {
  draft = next;
  for (const listener of listeners) listener();
}

export function subscribeToStoragePlanDraft(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function readStoragePlanDraft(): StoragePlanDraft {
  return draft;
}

export function openStoragePlanDraft(locationGuids: string[], binAssignments: StoragePlanBinAssignments): void {
  update({ isOpen: true, locationGuids, binAssignments });
}

export function closeStoragePlanDraft(): void {
  update({ isOpen: false, locationGuids: [], binAssignments: {} });
}

export function setStoragePlanDraftLocations(locationGuids: string[]): void {
  if (!draft.isOpen) return;
  update({ ...draft, locationGuids: locationGuids.slice(0, PRESET_FILL_STORAGE_LOCATIONS_MAX) });
}

export function assignStoragePlanDraftLocations(locationGuids: string[], binNumber: number | null): void {
  if (!draft.isOpen) return;
  update({ ...draft, binAssignments: assignStoragePlanLocations(draft.binAssignments, locationGuids, binNumber) });
}

export function appendToStoragePlanDraft(locationGuids: string[]): void {
  setStoragePlanDraftLocations([
    ...draft.locationGuids,
    ...locationGuids.filter((guid) => !draft.locationGuids.includes(guid)),
  ]);
}
