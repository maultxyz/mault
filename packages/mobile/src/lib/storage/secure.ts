import * as SecureStore from "expo-secure-store";
import { SECURE_STORE_WRITE_OPTIONS } from "@/lib/constants/secure-store";

export function readSecure(key: string): Promise<string | null> {
  return SecureStore.getItemAsync(key);
}

export async function writeSecure(key: string, value: string | null): Promise<void> {
  if (value == null) await SecureStore.deleteItemAsync(key);
  else await SecureStore.setItemAsync(key, value, SECURE_STORE_WRITE_OPTIONS);
}
