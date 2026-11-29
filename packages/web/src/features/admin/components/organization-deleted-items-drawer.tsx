import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { DeletedItemsList } from "@/features/admin/components/deleted-items-list";
import type { AdminOrganizationDrawerProps } from "@/lib/interfaces/admin";
import { IconX } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function OrganizationDeletedItemsDrawer({ organization, onClose }: AdminOrganizationDrawerProps) {
  const { t } = useTranslation("admin");

  return (
    <Drawer
      open={!!organization}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      direction="right"
    >
      <DrawerContent>
        <DrawerHeader className="flex flex-row items-center justify-between border-b pb-3">
          <DrawerTitle className="truncate">
            {t("organizations.deletedTitle", { name: organization?.name ?? "" })}
          </DrawerTitle>
          <DrawerClose asChild>
            <button
              type="button"
              aria-label={t("common:a11y.close")}
              className="text-foreground/70 hover:text-foreground transition-colors"
            >
              <IconX size={14} />
            </button>
          </DrawerClose>
        </DrawerHeader>
        <div className="flex-1 overflow-y-auto">
          {organization && <DeletedItemsList key={organization.id} orgId={organization.id} />}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
