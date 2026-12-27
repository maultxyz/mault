import type { Transaction } from "../db";
import { reopenCardReservations } from "./card-reservation-reopen";
import { collectCardReservations, releaseCardReservations } from "./card-reservations";
import type { AuditRecorder } from "./interfaces/audit";
import type {
  CardReservationBulkActionInput,
  CardReservationBulkActionOutcome,
  CloseCardReservationsInput,
} from "./interfaces/card-reservations";

export async function runCardReservationBulkAction(
  tx: Transaction,
  audit: AuditRecorder,
  { action, orgId, userId, requestGuids }: CardReservationBulkActionInput,
): Promise<CardReservationBulkActionOutcome> {
  const outcome: CardReservationBulkActionOutcome = {
    updatedCount: 0,
    collected: [],
    restoredCards: [],
  };
  for (const requestGuid of requestGuids) {
    const input: CloseCardReservationsInput = {
      orgId,
      userId,
      selection: { kind: "request", requestGuid },
    };
    switch (action) {
      case "release": {
        const releasedCount = await releaseCardReservations(tx, audit, input);
        if (releasedCount > 0) outcome.updatedCount += 1;
        break;
      }
      case "collect": {
        const result = await collectCardReservations(tx, audit, input);
        if (result.status !== "collected") break;
        outcome.collected.push(result);
        outcome.updatedCount += 1;
        break;
      }
      case "reopen": {
        const result = await reopenCardReservations(tx, audit, input);
        if (result.status !== "reopened") break;
        outcome.restoredCards.push(...result.restoredCards);
        outcome.updatedCount += 1;
        break;
      }
    }
  }
  return outcome;
}
