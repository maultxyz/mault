import * as React from "react"

import { useFieldControlAttributes } from "@/lib/field-control-context"
import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  const fieldControlAttributes = useFieldControlAttributes(props["aria-describedby"])
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-14 w-full resize-none rounded-lg border border-input bg-card px-2.5 py-1.5 shadow-input text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 md:text-control dark:bg-border/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
      {...fieldControlAttributes}
    />
  )
}

export { Textarea }
