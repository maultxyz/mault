import { BUILD_GUIDE_VERSIONS } from "@/lib/constants/build";
import type { BuildGuideVersion } from "@/lib/interfaces/build";

export function buildGuideVersion(key: string | null): BuildGuideVersion {
  return (
    BUILD_GUIDE_VERSIONS.find((version) => version.key === key) ??
    BUILD_GUIDE_VERSIONS[0]
  );
}
