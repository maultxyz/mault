import type { ReactNode } from "react";

export interface AuthPageProps {
  title: string;
  description?: string;
  announcesDescription?: boolean;
  notice?: ReactNode;
  footer?: ReactNode;
  children?: ReactNode;
}
