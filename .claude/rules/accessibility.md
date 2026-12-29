---
paths:
  - "packages/web/src/**"
  - "packages/web/index.html"
  - "packages/mobile/src/**"
---

# Accessibility (WCAG 2.2 AA, required)

- **Lint:** web runs `eslint-plugin-jsx-a11y` (strict); fix findings, never disable rules. `autoFocus` only for a dialog/popover's first field, single-form auth pages and global search.
- **Names:** every control has an accessible name. Icon-only `Button`s (including `TooltipTrigger` renders) take `aria-label`; `SelectTrigger`, `Switch`, `Checkbox`, `Slider` and inputs get a `Label`/`FieldLabel` or `aria-label`. Generic names live in web `common:a11y.*`. Mobile `Pressable`s set `accessibilityRole`, `accessibilityLabel`, `accessibilityState`.
- **Visible labels:** an `aria-label` contains the control's visible text, starting with it ("Move: {{name}}"), or is left out when that text is enough; check every locale, and never let it hide figures or status the control shows. Same for mobile `accessibilityLabel`.
- **Keyboard scrolling:** web areas that can scroll without a focusable child take `ref={keyboardScrollable}`. A dropdown with a search field is `role="dialog"` with `role="menu"` lists inside, never an input inside a menu; popovers take an `aria-label` (`DynamicPopover` `label`).
- **Elements:** native elements (`button`, `a`, `Link`) for anything clickable; a mouse-only wrapper around a keyboard-operable control is `role="presentation"`. Never nest interactive elements: put a `Link` in `Button`'s `render`.
- **Page structure:** every routed page has exactly one `h1` (`RouteAnnouncer` reads `#main-content h1`). Layouts render `SkipLink` and `<main id={MAIN_CONTENT_ID} tabIndex={-1}>`; never nest another `main`. Mobile headings use `accessibilityRole="header"`.
- **Announcements:** status changes without focus moving use `role="status"` or toasts; errors `role="alert"`. Mobile: `accessibilityLiveRegion`/`announceForAccessibility`.
- **Color:** never convey state by color alone. Contrast is 4.5:1 for text and 3:1 for meaningful icons/borders in both themes. Status text uses `*-foreground` shades (web `text-success-foreground`, mobile `colors.successForeground`), never bare `success`/`warning` fills; web `text-destructive` already uses a darker red than the fill.
- **Images:** informative images get `alt` (cards: the card name), decorative ones `alt=""`/`aria-hidden`; mobile `accessibilityLabel` or `accessible={false}`. Charts and canvases have a text alternative.
- **Input:** drag and drop, hover-only and gesture-only actions need a keyboard or single-tap alternative. Auto-close timers must be pausable or extendable.
- **High contrast (`forced-colors`):** `index.css` restores focus, selection, switches and inline-colored swatches; a new control that shows state only by fill color needs a rule there.
- **Form errors:** controls in a `Field` link to their `FieldError` through `useFieldControlAttributes`; a new form primitive calls it too.
- **Page titles:** pages outside the app layout set theirs with `useDocumentTitle` or `usePageMeta`.
- **Motion and zoom:** respect reduced motion (`motion-reduce:` on custom animations); never block zoom or font scaling (`allowFontScaling={false}`/`maxFontSizeMultiplier` are banned on mobile).
