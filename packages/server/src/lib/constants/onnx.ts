import type { InferenceSession } from "onnxruntime-node";

export const PI_ONNX_SESSION_OPTIONS: InferenceSession.SessionOptions = {
  intraOpNumThreads: 3,
  extra: { session: { intra_op: { allow_spinning: "0" } } },
};
