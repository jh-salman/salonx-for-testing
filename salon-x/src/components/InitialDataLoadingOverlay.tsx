import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useAppConfig } from "../context/AppConfigContext";
import { useClients } from "../context/ClientsContext";
import { useEvents } from "../context/EventsContext";
import { useRetailCatalog } from "../context/RetailCatalogContext";
import { getApiBaseUrl } from "../lib/api";
import { useServices } from "../hooks";

/**
 * First launch with a configured API: pull canonical lists once before the main UI settles.
 */
export function InitialDataLoadingOverlay() {
  const base = getApiBaseUrl();
  const { initialSyncComplete: eventsReady, refreshEventsFromApi } = useEvents();
  const { initialSyncComplete: clientsReady, refreshClientsFromApi } = useClients();
  const { initialSyncComplete: retailReady, refreshRetailCatalogFromApi } = useRetailCatalog();
  const { initialSyncComplete: configReady, refreshAppConfigFromApi } = useAppConfig();
  const { refreshServicesFromApi } = useServices();

  const storageReady = eventsReady && clientsReady && retailReady && configReady;
  const [remoteReady, setRemoteReady] = useState(!base);

  useEffect(() => {
    if (!base || !storageReady) return;
    let cancelled = false;
    void (async () => {
      try {
        await Promise.all([
          refreshEventsFromApi(),
          refreshClientsFromApi(),
          refreshRetailCatalogFromApi(),
          refreshAppConfigFromApi(),
          refreshServicesFromApi(),
        ]);
      } finally {
        if (!cancelled) setRemoteReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    base,
    storageReady,
    refreshEventsFromApi,
    refreshClientsFromApi,
    refreshRetailCatalogFromApi,
    refreshAppConfigFromApi,
    refreshServicesFromApi,
  ]);

  if (!base || !storageReady || remoteReady) {
    return null;
  }

  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
      <View style={styles.backdrop} />
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#FA1BFE" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  center: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
});
