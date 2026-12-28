import { render, screen } from "@testing-library/react";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue } from "@/components/ui/select";
import { expect, it } from "vitest";
it("names Switch and Checkbox from wrapping and htmlFor labels", () => {
  render(<div>
    <label>Wrapped switch <Switch /></label>
    <Label htmlFor="s2">For switch</Label><Switch id="s2" />
    <label>Wrapped checkbox <Checkbox /></label>
    <Label htmlFor="c2">For checkbox</Label><Checkbox id="c2" />
    <Switch aria-label="Explicit" />
  </div>);
  expect(screen.getByRole("switch", { name: "Wrapped switch" })).toBeTruthy();
  expect(screen.getByRole("switch", { name: "For switch" })).toBeTruthy();
  expect(screen.getByRole("checkbox", { name: "Wrapped checkbox" })).toBeTruthy();
  expect(screen.getByRole("checkbox", { name: "For checkbox" })).toBeTruthy();
  expect(screen.getByRole("switch", { name: "Explicit" })).toBeTruthy();
});

it("links selects, checkboxes and inputs to their field's error and keeps their hints", () => {
  render(<div>
    <Field data-invalid><FieldLabel htmlFor="game">Game</FieldLabel>
      <Select><SelectTrigger id="game"><SelectValue /></SelectTrigger></Select>
      <FieldError>Choose a game</FieldError>
    </Field>
    <Field data-invalid><Checkbox aria-label="Agree" /><FieldError>Agree first</FieldError></Field>
    <Field data-invalid><Input aria-label="Name" aria-describedby="name-hint" /><p id="name-hint">Up to 40 characters</p>
      <FieldError>Enter a name</FieldError>
    </Field>
  </div>);
  expect(screen.getByRole("combobox")).toHaveAccessibleDescription("Choose a game");
  expect(screen.getByRole("checkbox")).toHaveAccessibleDescription("Agree first");
  expect(screen.getByRole("textbox")).toHaveAccessibleDescription("Up to 40 characters Enter a name");
});
