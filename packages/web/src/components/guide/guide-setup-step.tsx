import type { GuideSetupStepProps } from "@/lib/interfaces/guide";

export function GuideSetupStep({
  label,
  hint,
  children,
}: GuideSetupStepProps) {
  return (
    <div className="group/step flex gap-3">
      <div className="flex flex-col items-center">
        <span aria-hidden className="mt-1.75 size-2.5 shrink-0 rounded-full bg-primary" />
        <span
          aria-hidden
          className="mt-2 w-px flex-1 bg-border group-last/step:hidden"
        />
      </div>
      <div className="min-w-0 flex-1 pb-6 group-last/step:pb-0">
        <h3 className="font-heading text-base font-semibold">{label}</h3>
        {hint && (
          <div className="mt-1 max-w-xl text-sm/relaxed text-pretty text-foreground/70">
            {hint}
          </div>
        )}
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
}
