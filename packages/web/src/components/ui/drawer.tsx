import * as React from "react"
import { Drawer as DrawerPrimitive } from "vaul"

import { cn } from "@/lib/utils"
import { useKeyboardAwareOverlay } from "@/hooks/use-keyboard-aware-overlay"
import { KEYBOARD_AWARE_DRAWER_CLASS } from "@/lib/constants/ui"
import { TOASTER_SELECTOR } from "@/lib/constants/toast"
import { OverlayLayer } from "@/components/ui/overlay-layer"
import { useOverlayBackdropClass } from "@/hooks/use-overlay-backdrop-class"
import { PortalContainerProvider } from "@/components/ui/portal-container"

function preventDismissFromToaster(event: Event) {
  if (event.target instanceof Element && event.target.closest(TOASTER_SELECTOR)) {
    event.preventDefault()
  }
}

function Drawer({
  children,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Root>) {
  return (
    <DrawerPrimitive.Root data-slot="drawer" {...props}>
      <OverlayLayer>{children}</OverlayLayer>
    </DrawerPrimitive.Root>
  )
}

function DrawerTrigger({
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Trigger>) {
  return <DrawerPrimitive.Trigger data-slot="drawer-trigger" {...props} />
}

function DrawerPortal({
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Portal>) {
  return <DrawerPrimitive.Portal data-slot="drawer-portal" {...props} />
}

function DrawerClose({
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Close>) {
  return <DrawerPrimitive.Close data-slot="drawer-close" {...props} />
}

function DrawerOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Overlay>) {
  const backdropClass = useOverlayBackdropClass()
  return (
    <DrawerPrimitive.Overlay
      data-slot="drawer-overlay"
      className={cn(
        "fixed inset-0 z-50 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
        backdropClass,
        className
      )}
      {...props}
    />
  )
}

function DrawerContent({
  className,
  children,
  onPointerDownOutside,
  onFocusOutside,
  ref,
  style,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Content>) {
  const [portalContainer, setPortalContainer] =
    React.useState<HTMLDivElement | null>(null)
  const setContentRef = React.useCallback(
    (element: HTMLDivElement | null) => {
      setPortalContainer(element)
      if (typeof ref === "function") ref(element)
      else if (ref) ref.current = element
    },
    [ref]
  )
  const { isKeyboardOpen, keyboardStyle } = useKeyboardAwareOverlay()
  React.useEffect(() => {
    if (!isKeyboardOpen) portalContainer?.style.removeProperty("height")
  }, [isKeyboardOpen, portalContainer])
  return (
    <DrawerPortal data-slot="drawer-portal">
      <DrawerOverlay />
      <DrawerPrimitive.Content
        ref={setContentRef}
        data-slot="drawer-content"
        data-keyboard-open={isKeyboardOpen ? "" : undefined}
        style={{ ...style, ...keyboardStyle }}
        className={cn(
          "group/drawer-content fixed z-50 flex h-auto flex-col bg-transparent p-2 text-xs/relaxed text-popover-foreground before:absolute before:inset-2 before:-z-10 before:rounded-xl before:border before:border-border before:bg-popover data-[vaul-drawer-direction=bottom]:inset-x-0 data-[vaul-drawer-direction=bottom]:bottom-0 data-[vaul-drawer-direction=bottom]:mt-24 data-[vaul-drawer-direction=bottom]:max-h-[80vh] data-[vaul-drawer-direction=left]:inset-y-0 data-[vaul-drawer-direction=left]:left-0 data-[vaul-drawer-direction=left]:w-3/4 data-[vaul-drawer-direction=right]:inset-y-0 data-[vaul-drawer-direction=right]:right-0 data-[vaul-drawer-direction=right]:w-3/4 data-[vaul-drawer-direction=top]:inset-x-0 data-[vaul-drawer-direction=top]:top-0 data-[vaul-drawer-direction=top]:mb-24 data-[vaul-drawer-direction=top]:max-h-[80vh] data-[vaul-drawer-direction=left]:sm:max-w-sm data-[vaul-drawer-direction=right]:sm:max-w-sm",
          KEYBOARD_AWARE_DRAWER_CLASS,
          className
        )}
        onPointerDownOutside={(event) => {
          onPointerDownOutside?.(event)
          preventDismissFromToaster(event)
        }}
        onFocusOutside={(event) => {
          onFocusOutside?.(event)
          preventDismissFromToaster(event)
        }}
        {...props}
      >
        <div className="mx-auto mt-4 hidden h-1.5 w-[100px] shrink-0 rounded-full bg-muted-foreground/40 group-data-[vaul-drawer-direction=bottom]/drawer-content:block" />
        <PortalContainerProvider container={portalContainer}>
          {children}
        </PortalContainerProvider>
      </DrawerPrimitive.Content>
    </DrawerPortal>
  )
}

function DrawerHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-header"
      className={cn(
        "flex flex-col gap-1 p-4 group-data-[vaul-drawer-direction=bottom]/drawer-content:text-center group-data-[vaul-drawer-direction=top]/drawer-content:text-center md:text-left",
        className
      )}
      {...props}
    />
  )
}

function DrawerFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-footer"
      className={cn("mt-auto flex flex-col gap-1.5 p-4", className)}
      {...props}
    />
  )
}

function DrawerTitle({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Title>) {
  return (
    <DrawerPrimitive.Title
      data-slot="drawer-title"
      className={cn(
        "font-heading text-sm font-medium text-foreground",
        className
      )}
      {...props}
    />
  )
}

function DrawerDescription({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Description>) {
  return (
    <DrawerPrimitive.Description
      data-slot="drawer-description"
      className={cn("text-xs/relaxed text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Drawer,
  DrawerPortal,
  DrawerOverlay,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
  DrawerTitle,
  DrawerDescription,
}
