import {
  SHARE_LINK_GUEST_CONTACT_STORAGE_KEY,
  SHARE_LINK_GUEST_KEY_BYTES,
  SHARE_LINK_GUEST_KEY_STORAGE_KEY,
  SHARE_LINK_GUEST_NAME_STORAGE_KEY,
} from "@/lib/constants/share-links";
import { getAuthSession } from "@/lib/auth/session";
import { SHARE_LINK_GUEST_KEY_HEADER } from "@magic-vault/shared";

let sessionGuestKey: string | null = null;

function newGuestKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(SHARE_LINK_GUEST_KEY_BYTES));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function shareLinkGuestKey(): string {
  try {
    const stored = localStorage.getItem(SHARE_LINK_GUEST_KEY_STORAGE_KEY);
    if (stored) return stored;
    const created = newGuestKey();
    localStorage.setItem(SHARE_LINK_GUEST_KEY_STORAGE_KEY, created);
    return created;
  } catch {
    sessionGuestKey ??= newGuestKey();
    return sessionGuestKey;
  }
}

export async function guestRequestHeaders(): Promise<Record<string, string>> {
  const session = await getAuthSession().catch(() => null);
  return {
    [SHARE_LINK_GUEST_KEY_HEADER]: shareLinkGuestKey(),
    ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {}),
  };
}

export function kioskGuestRequestHeaders(): Record<string, string> {
  return { [SHARE_LINK_GUEST_KEY_HEADER]: newGuestKey() };
}

export function rememberedGuestName(): string {
  try {
    return localStorage.getItem(SHARE_LINK_GUEST_NAME_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function rememberGuestName(guestName: string): void {
  try {
    localStorage.setItem(SHARE_LINK_GUEST_NAME_STORAGE_KEY, guestName);
  } catch {}
}

export function rememberedGuestContact(): string {
  try {
    return localStorage.getItem(SHARE_LINK_GUEST_CONTACT_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function rememberGuestContact(guestContact: string): void {
  try {
    localStorage.setItem(SHARE_LINK_GUEST_CONTACT_STORAGE_KEY, guestContact);
  } catch {}
}
