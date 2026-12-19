import { expect, test } from "vitest";
import {
  MILO_MODEL,
  PADDLE_OCR_DETECTION_MODEL,
  PADDLE_OCR_RECOGNITION_MODEL,
} from "@magic-vault/shared";
import { scanModelDownloadStatuses } from "./scan-model-downloads";

test("lists nothing while no model downloads", () => {
  expect(scanModelDownloadStatuses(new Map())).toEqual([]);
});

test("groups downloads into recognition and text reading with a combined percent", () => {
  const downloads = new Map([
    [MILO_MODEL.sha256, { receivedBytes: 25, totalBytes: 100 }],
    [PADDLE_OCR_DETECTION_MODEL.sha256, { receivedBytes: 10, totalBytes: 10 }],
    [PADDLE_OCR_RECOGNITION_MODEL.sha256, { receivedBytes: 0, totalBytes: 30 }],
  ]);
  expect(scanModelDownloadStatuses(downloads)).toEqual([
    { group: "recognition", percent: 25 },
    { group: "textReading", percent: 25 },
  ]);
});

test("has no percent when a download's size is unknown", () => {
  const downloads = new Map([[MILO_MODEL.sha256, { receivedBytes: 25, totalBytes: null }]]);
  expect(scanModelDownloadStatuses(downloads)).toEqual([{ group: "recognition", percent: null }]);
});
