import { OverlayDepthContext } from "@/lib/overlay-depth-context"
import { useContext, type PropsWithChildren } from "react"

export function OverlayLayer({ children }: PropsWithChildren) {
  const depth = useContext(OverlayDepthContext)
  return <OverlayDepthContext value={depth + 1}>{children}</OverlayDepthContext>
}
