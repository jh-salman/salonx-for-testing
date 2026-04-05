import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { CustomerOption } from "../components/CustomerDropdown";
import type { ApiClientSummaryRow } from "../lib/api";
import {
  createClientOnApi,
  fetchClientsSummariesFromApi,
  getApiBaseUrl,
  mapApiClientSummaryToOption,
  uploadClientPhoto,
} from "../lib/api";
import { SESSION_STORAGE_KEYS } from "../utils/sessionStorageKeys";
import { sessionKV } from "../utils/sessionKV";
import { mergeClientsWithServer, serializeClientsForStorage } from "../utils/syncMerge";

interface ClientsContextType {
  clients: CustomerOption[];
  initialSyncComplete: boolean;
  addClient: (client: Omit<CustomerOption, "id">) => Promise<CustomerOption>;
  setClients: React.Dispatch<React.SetStateAction<CustomerOption[]>>;
  refreshClientsFromApi: () => Promise<void>;
  lastAddedClient: CustomerOption | null;
  clearLastAddedClient: () => void;
}

const ClientsContext = createContext<ClientsContextType | null>(null);

function isRemotePhotoUri(uri: string): boolean {
  return uri.startsWith("http://") || uri.startsWith("https://");
}

export function ClientsProvider({ children }: { children: React.ReactNode }) {
  const [clients, setClients] = useState<CustomerOption[]>([]);
  const [lastAddedClient, setLastAddedClient] = useState<CustomerOption | null>(null);
  const [initialSyncComplete, setInitialSyncComplete] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const raw = await sessionKV.getItem(SESSION_STORAGE_KEYS.clients);
        if (raw && !cancelled) {
          try {
            const rows = JSON.parse(raw) as ApiClientSummaryRow[];
            if (Array.isArray(rows)) {
              setClients(rows.map(mapApiClientSummaryToOption));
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
    void sessionKV.setItem(SESSION_STORAGE_KEYS.clients, serializeClientsForStorage(clients)).catch(() => {});
  }, [clients, initialSyncComplete]);

  const refreshClientsFromApi = useCallback(async () => {
    if (!getApiBaseUrl()) return;
    try {
      const rows = await fetchClientsSummariesFromApi();
      const server = rows.map(mapApiClientSummaryToOption);
      setClients((prev) => mergeClientsWithServer(prev, server));
    } catch {
      // keep cache
    }
  }, []);

  const addClient = useCallback(async (client: Omit<CustomerOption, "id">) => {
    const base = getApiBaseUrl();
    if (base) {
      try {
        let photoUrl: string | undefined;
        if (client.image) {
          if (isRemotePhotoUri(client.image)) {
            photoUrl = client.image;
          } else {
            photoUrl = await uploadClientPhoto(client.image);
          }
        }
        const row = await createClientOnApi({
          fullName: client.name.trim(),
          phone: undefined,
          photoUrl,
        });
        const opt = mapApiClientSummaryToOption(row);
        setClients((prev) => mergeClientsWithServer(prev, [opt]));
        setLastAddedClient(opt);
        await refreshClientsFromApi();
        return opt;
      } catch {
        // fall through to local
      }
    }
    const tempId = `c-${Date.now()}`;
    const optimistic = { ...client, id: tempId } as CustomerOption;
    setClients((prev) => [...prev, optimistic]);
    setLastAddedClient(optimistic);
    return optimistic;
  }, [refreshClientsFromApi]);

  const clearLastAddedClient = () => setLastAddedClient(null);

  return (
    <ClientsContext.Provider
      value={{
        clients,
        initialSyncComplete,
        addClient,
        setClients,
        refreshClientsFromApi,
        lastAddedClient,
        clearLastAddedClient,
      }}
    >
      {children}
    </ClientsContext.Provider>
  );
}

export function useClients() {
  const ctx = useContext(ClientsContext);
  if (!ctx) throw new Error("useClients must be used within ClientsProvider");
  return ctx;
}
