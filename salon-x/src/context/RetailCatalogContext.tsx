import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { RetailCatalogItem } from "../data/types";
import { fetchRetailCatalogFromApi, getApiBaseUrl } from "../lib/api";
import { SESSION_STORAGE_KEYS } from "../utils/sessionStorageKeys";
import { sessionKV } from "../utils/sessionKV";

type RetailCatalogContextType = {
  items: RetailCatalogItem[];
  initialSyncComplete: boolean;
  refreshRetailCatalogFromApi: () => Promise<void>;
};

const RetailCatalogContext = createContext<RetailCatalogContextType | null>(null);

export function RetailCatalogProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<RetailCatalogItem[]>([]);
  const [initialSyncComplete, setInitialSyncComplete] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const raw = await sessionKV.getItem(SESSION_STORAGE_KEYS.retailCatalog);
        if (raw && !cancelled) {
          try {
            const parsed = JSON.parse(raw) as RetailCatalogItem[];
            if (Array.isArray(parsed)) {
              setItems(parsed);
            }
          } catch {
            // ignore
          }
        }
      } finally {
        if (!cancelled) setInitialSyncComplete(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!initialSyncComplete) return;
    void sessionKV.setItem(SESSION_STORAGE_KEYS.retailCatalog, JSON.stringify(items)).catch(() => {});
  }, [items, initialSyncComplete]);

  const refreshRetailCatalogFromApi = useCallback(async () => {
    if (!getApiBaseUrl()) return;
    try {
      const rows = await fetchRetailCatalogFromApi();
      setItems(rows);
    } catch {
      // keep cache
    }
  }, []);

  return (
    <RetailCatalogContext.Provider value={{ items, initialSyncComplete, refreshRetailCatalogFromApi }}>
      {children}
    </RetailCatalogContext.Provider>
  );
}

export function useRetailCatalogItems() {
  const ctx = useContext(RetailCatalogContext);
  if (!ctx) throw new Error("useRetailCatalogItems must be used within RetailCatalogProvider");
  return ctx.items;
}

export function useRetailCatalog() {
  const ctx = useContext(RetailCatalogContext);
  if (!ctx) throw new Error("useRetailCatalog must be used within RetailCatalogProvider");
  return ctx;
}
