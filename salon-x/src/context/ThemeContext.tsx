import React, { createContext, useCallback, useContext, useState } from "react";
import { highlightColors } from "../theme/colors";

export type PrimaryTheme = "pink" | "blue" | "orange";

const PRIMARY_TO_HEX: Record<PrimaryTheme, string> = {
  pink: highlightColors.neonPink,
  blue: highlightColors.neonBlue,
  orange: highlightColors.neonOrange,
};

type ThemeContextType = {
  primary: PrimaryTheme;
  setPrimary: (value: PrimaryTheme) => void;
  primaryColor: string;
};

const ThemeContext = createContext<ThemeContextType | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [primary, setPrimaryState] = useState<PrimaryTheme>("pink");

  const setPrimary = useCallback((value: PrimaryTheme) => {
    setPrimaryState(value);
  }, []);

  const primaryColor = PRIMARY_TO_HEX[primary];

  return (
    <ThemeContext.Provider value={{ primary, setPrimary, primaryColor }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
