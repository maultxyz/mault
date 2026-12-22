import { useEffect, useState } from "react";

export function useLingeringFlag(isActive: boolean, lingerMs: number) {
  const [wasActive, setWasActive] = useState(isActive);
  const [lingerToken, setLingerToken] = useState(0);
  const [isLingering, setIsLingering] = useState(false);

  if (wasActive !== isActive) {
    setWasActive(isActive);
    if (!isActive) {
      setIsLingering(true);
      setLingerToken((token) => token + 1);
    }
  }

  useEffect(() => {
    if (lingerToken === 0) return;
    const timer = window.setTimeout(() => setIsLingering(false), lingerMs);
    return () => window.clearTimeout(timer);
  }, [lingerToken, lingerMs]);

  return isActive || isLingering;
}
