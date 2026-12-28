import { FeatureFlagsTable } from "@/features/admin/components/feature-flags-table";
import type { FeatureFlagsFormValues } from "@/schemas/feature-flags.schema";
import { fireEvent, render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));

function TestTable({ canEdit }: { canEdit: boolean }) {
  const form = useForm<FeatureFlagsFormValues>({
    defaultValues: {
      flags: {
        lookingForPage: { rollout: "off", organizationIdsText: "" },
        orderSort: { rollout: "organizations", organizationIdsText: "org-1" },
      } as FeatureFlagsFormValues["flags"],
    },
  });
  return (
    <FeatureFlagsTable
      flagKeys={["lookingForPage", "orderSort"]}
      form={form}
      rolloutChangedAt={{}}
      now={0}
      canEdit={canEdit}
    />
  );
}

describe("FeatureFlagsTable", () => {
  it("expands a flag's details and edits chosen organizations", () => {
    render(<TestTable canEdit />);
    expect(screen.getAllByRole("combobox")).toHaveLength(2);
    expect(screen.getByRole("textbox")).toHaveValue("org-1");
    const [toggle] = screen.getAllByRole("button", { expanded: false });
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
  });

  it("is read only for staff who can't edit", () => {
    render(<TestTable canEdit={false} />);
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByText("org-1")).toBeInTheDocument();
  });
});
