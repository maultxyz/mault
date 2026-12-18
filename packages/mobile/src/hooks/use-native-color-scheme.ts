import { useContext } from "react";
import { useColorScheme } from "react-native";
import type { NativeColorScheme } from "@/lib/interfaces/theme";
import { NativeColorSchemeContext } from "@/lib/native-color-scheme-context";

export function useNativeColorScheme(): NativeColorScheme {
  const forcedColorScheme = useContext(NativeColorSchemeContext);
  const systemColorScheme = useColorScheme();
  return forcedColorScheme ?? (systemColorScheme === "dark" ? "dark" : "light");
}
