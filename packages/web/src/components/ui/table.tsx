import { keyboardScrollable } from "@/lib/keyboard-scrollable";
import { cn } from "@/lib/utils"
import type { TableProps } from "@/lib/interfaces/table"

function Table({ className, stickyHeaderTop, ...props }: TableProps) {
  return (
    <div
      ref={keyboardScrollable}
      data-slot="table-container"
      className={cn(
        "relative w-full rounded-card border bg-card",
        stickyHeaderTop === undefined
          ? "overflow-x-auto"
          : "overflow-clip [&_[data-slot=table-header]]:sticky [&_[data-slot=table-header]]:top-(--table-header-top) [&_[data-slot=table-header]]:z-10 [&_[data-slot=table-header]]:bg-card [&_[data-slot=table-head]]:shadow-[inset_0_-1px_0_var(--border)]"
      )}
      style={
        stickyHeaderTop === undefined
          ? undefined
          : ({ "--table-header-top": stickyHeaderTop } as React.CSSProperties)
      }
    >
      <table
        data-slot="table"
        className={cn("w-full caption-bottom text-xs", className)}
        {...props}
      />
    </div>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("[&_tr]:border-b", className)}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "border-b transition-colors hover:bg-foreground/6 data-[state=selected]:bg-primary/10",
        className
      )}
      {...props}
    />
  )
}

function TableHead({
  className,
  scope = "col",
  ...props
}: React.ComponentProps<"th">) {
  return (
    <th
      scope={scope}
      data-slot="table-head"
      className={cn(
        "h-7 px-2 text-left align-middle text-xs font-medium whitespace-nowrap text-foreground/70",
        className
      )}
      {...props}
    />
  )
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn("h-8 px-2 py-1 align-middle whitespace-nowrap", className)}
      {...props}
    />
  )
}

export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell }
