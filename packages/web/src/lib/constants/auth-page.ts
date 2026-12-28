export const AUTH_PAGE_CONTROL_SIZE_CLASS =
  "md:[&_[data-slot=input-group]]:h-9 md:[&_[data-slot=input-group-control]]:text-sm md:[&_[data-slot=input]]:h-9 md:[&_[data-slot=input]]:px-3 md:[&_[data-slot=input]]:text-sm";

export const AUTH_PAGE_LINK_CLASS =
  "font-medium text-primary underline-offset-4 hover:underline";

export const AUTH_PAGE_FORM_CLASS = "flex flex-col gap-4";

export const NEON_AUTH_VIEW_COPY_KEYS = {
  "sign-in": { title: "local.signInTitle", description: "neon.signInDescription" },
  "sign-up": { title: "local.signUpTitle", description: "neon.signUpDescription" },
  "forgot-password": {
    title: "local.forgotPasswordTitle",
    description: "local.forgotPasswordDescription",
  },
  "reset-password": {
    title: "local.resetPasswordTitle",
    description: "local.resetPasswordDescription",
  },
} as const;

export const NEON_AUTH_INPUT_CLASS =
  "h-11 w-full min-w-0 rounded-lg border border-input bg-card px-3 py-1 text-base text-foreground shadow-input outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 md:h-9 md:text-sm dark:bg-border/30";

export const PASSWORD_TOGGLE_SELECTOR = 'input + button[type="button"]';
export const VISIBLE_PASSWORD_ICON_SELECTOR = ".lucide-eye";
