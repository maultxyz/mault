import type { MeasureTone } from "@magic-vault/shared";
import type { Icon } from "@tabler/icons-react";
import type { ReactNode } from "react";

export interface StatGroupTile {
  key: string;
  label: string;
  labelAdornment?: ReactNode;
  value: ReactNode;
  detail?: string | null;
  secondaryDetail?: string;
  icon?: Icon;
  tone?: MeasureTone;
  onClick?: () => void;
  to?: string;
  action?: ReactNode;
}

export interface StatTileContentProps {
  tile: StatGroupTile;
  prominent?: boolean;
}

export interface StatGroupProps {
  heading: string;
  isHeadingHidden?: boolean;
  description?: string;
  tiles: StatGroupTile[];
  live?: boolean;
  prominent?: boolean;
  gridClassName?: string;
  dataTour?: string;
}

export interface StatCellProps {
  label: string;
  value: ReactNode;
  className?: string;
}
