import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { SetCompletionFilterSelectProps } from "@/lib/interfaces/set-completion";

export function SetCompletionFilterSelect({ label, value, options, onChange }: SetCompletionFilterSelectProps) {
  const selected = options.find((option) => option.value === value) ?? options[0];
  return (
    <Select
      value={selected.value}
      onValueChange={(next) => {
        if (next) onChange(next);
      }}
    >
      <SelectTrigger className="min-w-0 max-md:flex-1 md:w-40" aria-label={`${label}: ${selected.label}`}>
        <SelectValue>{selected.label}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
