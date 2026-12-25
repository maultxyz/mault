import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import type { ShareLinkOptionSwitchProps } from "@/lib/interfaces/share-links";
import { useId } from "react";
import { Controller } from "react-hook-form";

export function ShareLinkOptionSwitch({ control, name, label, description }: ShareLinkOptionSwitchProps) {
  const switchId = useId();
  const descriptionId = useId();
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <Field orientation="horizontal" className="gap-4 px-3 py-2.5 md:py-2">
          <FieldContent>
            <FieldLabel htmlFor={switchId}>{label}</FieldLabel>
            <FieldDescription id={descriptionId} className="text-foreground/70">
              {description}
            </FieldDescription>
          </FieldContent>
          <Switch
            id={switchId}
            aria-describedby={descriptionId}
            checked={field.value}
            onCheckedChange={field.onChange}
          />
        </Field>
      )}
    />
  );
}
