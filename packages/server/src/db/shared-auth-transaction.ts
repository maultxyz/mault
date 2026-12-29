import { AsyncLocalStorage } from "node:async_hooks";
import type { Transaction } from "./index";

const sharedTransactionStorage = new AsyncLocalStorage<{
  tx: Transaction;
  jwtClaims: string;
  isOpen: boolean;
}>();

export function openSharedAuthTransaction(jwtClaims: string): Transaction | null {
  const shared = sharedTransactionStorage.getStore();
  return shared?.isOpen && shared.jwtClaims === jwtClaims ? shared.tx : null;
}

export async function runWithSharedAuthTransaction<T>(
  tx: Transaction,
  jwtClaims: string,
  callback: () => Promise<T>,
): Promise<T> {
  const shared = { tx, jwtClaims, isOpen: true };
  try {
    return await sharedTransactionStorage.run(shared, callback);
  } finally {
    shared.isOpen = false;
  }
}
