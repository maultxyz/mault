import { useSerial } from "@/features/scanner/api/use-serial";
import { parseSerialReply, type SorterIdleCommandLink } from "@magic-vault/shared";
import { useMemo } from "react";

export function useSorterIdleCommandLink(): SorterIdleCommandLink {
  const { runWhenIdle, sendRequest } = useSerial();
  return useMemo<SorterIdleCommandLink>(
    () => ({
      runWhenIdle,
      sendParsed: async (command) => parseSerialReply((await sendRequest(command)).line),
    }),
    [runWhenIdle, sendRequest],
  );
}
