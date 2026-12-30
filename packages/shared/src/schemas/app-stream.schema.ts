import { z } from "zod";

export const streamWatchRequestSchema = z.object({ guids: z.array(z.string()) });

export type StreamWatchRequest = z.infer<typeof streamWatchRequestSchema>;
