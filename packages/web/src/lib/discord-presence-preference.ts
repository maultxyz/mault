import { DISCORD_PRESENCE_STORAGE_KEY } from "@/lib/constants/storage-keys";
import { createStoredBooleanStore } from "@/lib/stored-boolean-store";

const discordPresenceStore = createStoredBooleanStore(DISCORD_PRESENCE_STORAGE_KEY, false);

export const setDiscordPresenceEnabled = discordPresenceStore.set;
export const useDiscordPresenceEnabled = discordPresenceStore.useValue;
