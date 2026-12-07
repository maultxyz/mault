import { z } from "zod";
import {
  SCAN_ROUTE_REASON_KINDS,
  SCAN_ROUTE_REASON_PICK_LIST_NAME_MAX_LENGTH,
} from "../constants/scan-route-reason.constant";

export const scanRouteReasonSchema = z
  .object({
    kind: z.enum(SCAN_ROUTE_REASON_KINDS),
    fromBinNumber: z.number().int().positive().optional(),
    pickListName: z.string().max(SCAN_ROUTE_REASON_PICK_LIST_NAME_MAX_LENGTH).optional(),
  })
  .strict();
