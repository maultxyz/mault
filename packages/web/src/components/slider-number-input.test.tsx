import { SliderNumberInput } from "@/components/slider-number-input";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

const renderInput = (props: Partial<Parameters<typeof SliderNumberInput>[0]> = {}) => {
  const onCommit = vi.fn();
  render(
    <SliderNumberInput
      ariaLabel="Settle time"
      value={500}
      min={0}
      max={5000}
      onCommit={onCommit}
      {...props}
    />,
  );
  return { onCommit, input: screen.getByRole("textbox", { name: "Settle time" }) };
};

it("commits a typed value on Enter", () => {
  const { onCommit, input } = renderInput();
  fireEvent.change(input, { target: { value: "1234" } });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(onCommit).toHaveBeenCalledWith(1234);
});

it("keeps typed values inside the allowed range", () => {
  const { onCommit, input } = renderInput();
  fireEvent.change(input, { target: { value: "99999" } });
  fireEvent.blur(input);
  expect(onCommit).toHaveBeenCalledWith(5000);
});

it("accepts a decimal comma and rounds to the allowed decimals", () => {
  const { onCommit, input } = renderInput({ value: 0.02, min: 0.002, max: 2, decimals: 3 });
  fireEvent.change(input, { target: { value: "0,0456" } });
  fireEvent.blur(input);
  expect(onCommit).toHaveBeenCalledWith(0.046);
});

it("puts the value back on Escape or when the text is not a number", () => {
  const { onCommit, input } = renderInput();
  fireEvent.change(input, { target: { value: "12" } });
  fireEvent.keyDown(input, { key: "Escape" });
  expect((input as HTMLInputElement).value).toBe("500");
  fireEvent.change(input, { target: { value: "abc" } });
  fireEvent.blur(input);
  expect((input as HTMLInputElement).value).toBe("500");
  expect(onCommit).not.toHaveBeenCalled();
});
