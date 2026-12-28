import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { OrgProfileFormValues, OrgProfileInput } from "@magic-vault/shared";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import { orgProfileFormValues } from "@/features/org-profile/lib/org-profile-form";
import { OrgProfileContactSection } from "./org-profile-contact-section";

vi.mock("react-i18next", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useTranslation: () => ({ t: (key: string) => key }),
}));

function ContactForm() {
  const form = useForm<OrgProfileFormValues, unknown, OrgProfileInput>({
    defaultValues: orgProfileFormValues(null, "Shop"),
  });
  return <OrgProfileContactSection form={form} control={form.control} disabled={false} />;
}

describe("OrgProfileContactSection", () => {
  it("formats the phone number when leaving the field", async () => {
    render(<ContactForm />);
    const phone = screen.getByLabelText("contact.phoneLabel");
    fireEvent.change(phone, { target: { value: "+13125550199" } });
    fireEvent.blur(phone);
    await waitFor(() => expect((phone as HTMLInputElement).value).toBe("+1 312 555 0199"));
  });
});
