import * as SecureStore from "expo-secure-store";

export const SECURE_STORE_WRITE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
};
