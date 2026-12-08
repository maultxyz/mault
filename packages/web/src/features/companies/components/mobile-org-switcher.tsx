import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { IconCheck, IconSelector } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useOrg } from "../api/use-organization";

export function MobileOrgSwitcher() {
  const { t } = useTranslation("companies");
  const { orgs, activeOrg, setActiveOrg } = useOrg();

  if (!activeOrg) return null;
  if (orgs.length < 2) {
    return (
      <span className="truncate text-sm font-semibold">{activeOrg.name}</span>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            aria-label={t("orgSwitcher.switchFrom", { name: activeOrg.name })}
            className="-ml-1.5 min-w-0 shrink gap-1 px-1.5 hover:bg-sidebar-accent aria-expanded:bg-sidebar-accent"
          >
            <span className="truncate font-semibold text-foreground">
              {activeOrg.name}
            </span>
            <IconSelector className="text-foreground/70" />
          </Button>
        }
      />
      <DropdownMenuContent
        side="bottom"
        align="start"
        sideOffset={8}
        className="w-64"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("orgSwitcher.organizations")}</DropdownMenuLabel>
          {orgs.map((org) => (
            <DropdownMenuItem
              key={org.id}
              onClick={() => {
                if (org.id !== activeOrg.id) void setActiveOrg(org.id);
              }}
            >
              <span className="flex-1 truncate">{org.name}</span>
              {org.id === activeOrg.id && (
                <IconCheck className="shrink-0 text-primary" />
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
