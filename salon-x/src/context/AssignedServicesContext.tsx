import React, { createContext, useContext, useState, useCallback } from "react";

type AssignedServicesContextType = {
  assignedIds: string[];
  setAssignedIds: (ids: string[]) => void;
  toggleAssigned: (id: string) => void;
  isAssigned: (id: string) => boolean;
};

const AssignedServicesContext = createContext<AssignedServicesContextType | null>(null);

export function AssignedServicesProvider({ children }: { children: React.ReactNode }) {
  const [assignedIds, setAssignedIdsState] = useState<string[]>([]);

  const setAssignedIds = useCallback((ids: string[]) => {
    setAssignedIdsState(ids);
  }, []);

  const toggleAssigned = useCallback((id: string) => {
    setAssignedIdsState((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const isAssigned = useCallback(
    (id: string) => assignedIds.includes(id),
    [assignedIds]
  );

  return (
    <AssignedServicesContext.Provider
      value={{ assignedIds, setAssignedIds, toggleAssigned, isAssigned }}
    >
      {children}
    </AssignedServicesContext.Provider>
  );
}

export function useAssignedServices() {
  const ctx = useContext(AssignedServicesContext);
  if (!ctx) throw new Error("useAssignedServices must be used within AssignedServicesProvider");
  return ctx;
}
