import { router } from "expo-router";
import { useEffect, useState } from "react";
import { SessionRecapStory } from "@/features/scanner/components/session-recap-story";
import { readSessionRecap } from "@/features/scanner/lib/session-recap-store";

export default function SessionRecapScreen() {
  const [payload] = useState(readSessionRecap);

  useEffect(() => {
    if (!payload) router.back();
  }, [payload]);

  if (!payload) return null;
  return <SessionRecapStory {...payload} onClose={() => router.back()} />;
}
