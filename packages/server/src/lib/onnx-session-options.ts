import type { InferenceSession } from "onnxruntime-node";
import { PI_ONNX_SESSION_OPTIONS } from "./constants/onnx";
import { isPiHost } from "./pi-host";

export function hostOnnxSessionOptions(): InferenceSession.SessionOptions {
  return isPiHost() ? PI_ONNX_SESSION_OPTIONS : {};
}
