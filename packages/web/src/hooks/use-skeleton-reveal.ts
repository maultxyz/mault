import { SKELETON_REVEAL_CLASS } from "@/lib/constants/motion";
import { useState } from "react";

export function useSkeletonReveal(isShowingSkeleton: boolean) {
  const [skeletonWasShown, setSkeletonWasShown] = useState(isShowingSkeleton);
  if (isShowingSkeleton && !skeletonWasShown) setSkeletonWasShown(true);
  return skeletonWasShown && !isShowingSkeleton ? SKELETON_REVEAL_CLASS : undefined;
}
