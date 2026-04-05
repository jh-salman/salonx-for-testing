import React, { createContext, useContext, useMemo, useState } from "react";
import type { DurationValues } from "../components/DurationSetupSection";

type DurationResultContextType = {
  pendingResult: DurationValues | null;
  setPendingResult: (value: DurationValues | null) => void;
};

const DurationResultContext = createContext<DurationResultContextType | null>(null);

export function DurationResultProvider({ children }: { children: React.ReactNode }) {
  const [pendingResult, setPendingResult] = useState<DurationValues | null>(null);
  const value = useMemo(
    () => ({
      pendingResult,
      setPendingResult,
    }),
    [pendingResult]
  );
  return <DurationResultContext.Provider value={value}>{children}</DurationResultContext.Provider>;
}

export function useDurationResult() {
  const ctx = useContext(DurationResultContext);
  if (!ctx) throw new Error("useDurationResult must be used within DurationResultProvider");
  return ctx;
}
