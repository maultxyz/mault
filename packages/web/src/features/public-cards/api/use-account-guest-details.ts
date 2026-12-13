import { useAuthSession } from "@/lib/auth";
import type { GuestDetailsFormValues } from "@/lib/interfaces/public-cards";
import { useEffect } from "react";
import type { UseFormReturn } from "react-hook-form";

export function useAccountGuestDetails<T extends GuestDetailsFormValues>(
  form: UseFormReturn<T>,
  isEnabled = true,
): void {
  const guestForm = form as unknown as UseFormReturn<GuestDetailsFormValues>;
  const { data } = useAuthSession();
  const accountName = data?.user?.name?.trim() ?? "";
  const accountEmail = data?.user?.email?.trim() ?? "";

  useEffect(() => {
    if (!isEnabled) return;
    if (accountName && !guestForm.getFieldState("guestName").isDirty) {
      guestForm.setValue("guestName", accountName);
    }
    if (accountEmail && !guestForm.getFieldState("guestContact").isDirty) {
      guestForm.setValue("guestContact", accountEmail);
    }
  }, [isEnabled, guestForm, accountName, accountEmail]);
}
