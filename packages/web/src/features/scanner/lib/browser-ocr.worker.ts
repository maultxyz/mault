import { serveBrowserOcrWorker } from "@/features/scanner/lib/browser-ocr-worker-runtime";
import * as ort from "onnxruntime-web/wasm";
import ortWasmModuleUrl from "onnxruntime-web/ort-wasm-simd-threaded.mjs?url";
import ortWasmBinaryUrl from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";

serveBrowserOcrWorker(ort, { mjs: ortWasmModuleUrl, wasm: ortWasmBinaryUrl });
