import { Button } from "@/components/ui/button";
import type { ShareLinkEditFooterProps } from "@/lib/interfaces/share-links";
import { IconLoader2 } from "@tabler/icons-react";
import { useFormState } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function ShareLinkEditFooter({ formId, form, onCancel }: ShareLinkEditFooterProps) {
  const { t } = useTranslation("share-links");
  const { isDirty, isSubmitting } = useFormState({ control: form.control });
  return (
    <>
      <Button variant="outline" onClick={onCancel}>
        {t("cancel")}
      </Button>
      <Button type="submit" form={formId} disabled={!isDirty || isSubmitting}>
        {isSubmitting && <IconLoader2 className="animate-spin motion-reduce:animate-none" />}
        {t("save")}
      </Button>
    </>
  );
}
