import { Input } from "@/components/ui/input";
import type { CommaListInputProps } from "@/lib/interfaces/business";
import { useState } from "react";

function toCommaList(text: string): string[] {
  return text
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function CommaListInput({ value, onChange, ...props }: CommaListInputProps) {
  const [text, setText] = useState(value.join(", "));

  return (
    <Input
      {...props}
      value={text}
      onChange={(event) => {
        setText(event.target.value);
        onChange(toCommaList(event.target.value));
      }}
    />
  );
}
