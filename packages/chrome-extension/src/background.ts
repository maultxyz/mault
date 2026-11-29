import { MESSAGE_TYPES } from "./lib/constants";
import type { ExtensionMessage, MessageResult } from "./lib/interfaces";
import { confirmHandListingItem, confirmPendingSync, loadRecentlyListed } from "./lib/pending-sync";
import { clearPendingSync } from "./lib/storage";

chrome.runtime.onMessage.addListener((message: ExtensionMessage, _sender, sendResponse) => {
  if (message.type === MESSAGE_TYPES.markListed) {
    void confirmPendingSync().then(sendResponse);
    return true;
  }
  if (message.type === MESSAGE_TYPES.markHandListingItemListed) {
    void confirmHandListingItem(message.itemIndex).then(sendResponse);
    return true;
  }
  if (message.type === MESSAGE_TYPES.loadRecentlyListed) {
    void loadRecentlyListed().then(sendResponse);
    return true;
  }
  if (message.type === MESSAGE_TYPES.loadShortcuts) {
    void chrome.commands
      .getAll()
      .then((commands) => sendResponse(Object.fromEntries(commands.map((command) => [command.name, command.shortcut ?? ""]))));
    return true;
  }
  if (message.type === MESSAGE_TYPES.discardPendingSync) {
    void clearPendingSync().then(() => sendResponse({ ok: true } satisfies MessageResult));
    return true;
  }
  return false;
});

chrome.commands.onCommand.addListener((command, tab) => {
  if (tab?.id == null) return;
  void chrome.tabs.sendMessage(tab.id, { type: MESSAGE_TYPES.runCommand, command }).catch(() => null);
});
