import { createContext } from "react";
import type { NativeColorScheme } from "@/lib/interfaces/theme";

export const NativeColorSchemeContext = createContext<NativeColorScheme | null>(null);
