import { PHONE_CAMERA_CAPTURE_MAX_BYTES } from "@magic-vault/shared";

export const PHONE_CAMERA_CAPTURE_TTL_MS = 30_000;
export const PHONE_CAMERA_CAPTURES_MAX_HELD = 64;
export const PHONE_CAMERA_CAPTURES_MAX_HELD_PER_ORG = 8;
export const PHONE_CAMERA_SIGNAL_MAX_BYTES = Math.ceil((PHONE_CAMERA_CAPTURE_MAX_BYTES * 4) / 3) + 64 * 1024;
export const PHONE_CAMERA_REQUEST_ID_PATTERN = /^[A-Za-z0-9-]{1,64}$/;
export const PHONE_CAMERA_DATA_URL_PATTERN = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/s;
