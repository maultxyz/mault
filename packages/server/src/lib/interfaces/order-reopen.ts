import type { OrderReopenResult } from "@magic-vault/shared";
import type { fulfilmentOrders } from "../../db/schema";
import type { RestoredCard } from "./removed-cards";

export type ReopenableOrderRow = Pick<
  typeof fulfilmentOrders.$inferSelect,
  "id" | "guid" | "name" | "status" | "lines"
>;

export type ReopenOrderResult =
  | { status: "failed"; message: string }
  | { status: "reopened"; reopened: OrderReopenResult; restoredCards: RestoredCard[] };
