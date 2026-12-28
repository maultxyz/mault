import { FinishChoicePrompt } from "@/features/cards/components/finish-choice-prompt";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

vi.mock("react-i18next", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useTranslation: () => ({ t: (key: string) => key }),
}));

it("offers each finish and reports the chosen one once the prompt closes", () => {
  const onChoose = vi.fn();
  const finishOptions = ["Reverse Holo (Love Ball)", "Reverse Holo (Energy Symbol)"];
  const { rerender } = render(
    <FinishChoicePrompt finishOptions={finishOptions} onChoose={onChoose} />,
  );
  fireEvent.click(screen.getByRole("button", { name: finishOptions[0] }));
  expect(onChoose).toHaveBeenCalledExactlyOnceWith(finishOptions[0]);

  rerender(<FinishChoicePrompt finishOptions={[]} onChoose={onChoose} />);
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.getByRole("status").textContent).toBe("finishChoice.chosen");
});
