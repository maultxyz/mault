import {
  ORG_PROFILE_MAPS_SEARCH_URL,
  ORG_PROFILE_PUBLIC_CONTACT_LINK_CLASS,
} from "@/lib/constants/org-profile";
import type { PublicOrgProfileContactProps } from "@/lib/interfaces/org-profile";
import { cn } from "@/lib/utils";
import { IconMail, IconMapPin, IconPhone } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function PublicOrgProfileContact({ contact, className }: PublicOrgProfileContactProps) {
  const { t } = useTranslation("org-profile");
  return (
    <ul
      aria-label={t("contact.heading")}
      className={cn("flex max-w-full flex-col items-center gap-2 text-sm md:flex-row md:flex-wrap md:items-start md:justify-center md:gap-x-6", className)}
    >
      {contact.address && (
        <li>
          <a
            href={`${ORG_PROFILE_MAPS_SEARCH_URL}${encodeURIComponent(contact.address.replace(/\s+/g, " "))}`}
            target="_blank"
            rel="noopener noreferrer"
            className={ORG_PROFILE_PUBLIC_CONTACT_LINK_CLASS}
          >
            <IconMapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-foreground/70" />
            <span className="sr-only">{t("contact.addressLabel")}</span>
            <span className="min-w-0 text-left break-words whitespace-pre-line">{contact.address}</span>
            <span className="sr-only">{t("public.opensInNewTab")}</span>
          </a>
        </li>
      )}
      {contact.phone && (
        <li>
          <a
            href={`tel:${contact.phone.replace(/[^+0-9]/g, "")}`}
            className={ORG_PROFILE_PUBLIC_CONTACT_LINK_CLASS}
          >
            <IconPhone aria-hidden className="mt-0.5 size-4 shrink-0 text-foreground/70" />
            <span className="sr-only">{t("contact.phoneLabel")}</span>
            <span className="min-w-0 tabular-nums">{contact.phone}</span>
          </a>
        </li>
      )}
      {contact.email && (
        <li>
          <a
            href={`mailto:${contact.email}`}
            className={ORG_PROFILE_PUBLIC_CONTACT_LINK_CLASS}
          >
            <IconMail aria-hidden className="mt-0.5 size-4 shrink-0 text-foreground/70" />
            <span className="sr-only">{t("contact.emailLabel")}</span>
            <span className="min-w-0 break-all">{contact.email}</span>
          </a>
        </li>
      )}
    </ul>
  );
}
