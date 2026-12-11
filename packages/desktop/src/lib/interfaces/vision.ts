import type { PinnedModel } from "@magic-vault/shared";

export interface VisionWorkerRunModelRequest {
  id: number;
  type: "run-model";
  model: PinnedModel;
  pixels: Uint8Array;
  width: number;
  height: number;
}

export interface VisionWorkerReadTextRequest {
  id: number;
  type: "read-text";
  gameKey: string;
  image: Uint8Array;
}

export type VisionWorkerRequest = VisionWorkerRunModelRequest | VisionWorkerReadTextRequest;

export type VisionWorkerRequestBody =
  | Omit<VisionWorkerRunModelRequest, "id">
  | Omit<VisionWorkerReadTextRequest, "id">;

export type VisionWorkerReply =
  | { id: number; ok: true; result: unknown }
  | { id: number; ok: false; message: string };

export interface PendingVisionRequest {
  resolve: (result: unknown) => void;
  reject: (error: Error) => void;
}
