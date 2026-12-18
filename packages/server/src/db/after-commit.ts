import type { Transaction } from "./index";

const pendingAfterCommitByTransaction = new WeakMap<Transaction, (() => void)[]>();

export function trackAfterCommitCallbacks(tx: Transaction): void {
  pendingAfterCommitByTransaction.set(tx, []);
}

export function afterTransactionCommit(tx: Transaction, callback: () => void): void {
  const pending = pendingAfterCommitByTransaction.get(tx);
  if (pending) pending.push(callback);
  else callback();
}

export function runAfterCommitCallbacks(tx: Transaction): void {
  const pending = pendingAfterCommitByTransaction.get(tx) ?? [];
  pendingAfterCommitByTransaction.delete(tx);
  for (const callback of pending) {
    try {
      callback();
    } catch (error) {
      console.error("After-commit callback failed", error);
    }
  }
}
