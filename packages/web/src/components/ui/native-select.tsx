import * as React from "react"

import { useFieldControlAttributes } from "@/lib/field-control-context"
import { cn } from "@/lib/utils"

function NativeSelect({ className, ...props }: React.ComponentProps<"select">) {
  const fieldControlAttributes = useFieldControlAttributes(props["aria-describedby"])
  return (
    <select
      data-slot="native-select"
      className={cn(
        "h-7 w-full min-w-0 rounded-lg border border-input bg-card px-2 py-0.5 text-control shadow-button-outline transition-colors outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 max-md:h-11 max-md:px-3 max-md:text-base dark:bg-border/30",
        className
      )}
      {...props}
      {...fieldControlAttributes}
    />
  )
}

export { NativeSelect }
