import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import CompleteClientDetailsScreen from '../../src/screens/CompleteClientDetailsScreen';
import type { CustomerOption } from '../../src/components/CustomerDropdown';
import { resolveClientDetailsForRouteId } from '../../src/data/clients';
import type { ClientDetails } from '../../src/data/types';
import { useAppointments, useCustomers } from '../../src/hooks';
import { fetchClientDetailsFromApi, getApiBaseUrl } from '../../src/lib/api';

function minimalClientDetailsFromOption(c: CustomerOption): ClientDetails {
  return {
    id: c.id,
    clientName: c.name,
    clientPhotoUrl: c.image?.startsWith('http') ? c.image : undefined,
    date: new Date(),
    duration: 0,
    techniqueNotes: [],
    personalNotes: '',
    services: [],
    recommendations: [],
    products: [],
    consultationTimelinePreviousBodies: [],
    overlayPastVisits: {},
  };
}

export default function ClientDetailRoute() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string | string[] }>();
  const { events } = useAppointments();
  const { clients } = useCustomers();

  const normalizedId = Array.isArray(id) ? id[0] : id;

  const fromEvents = useMemo(() => {
    if (!normalizedId) return null;
    return resolveClientDetailsForRouteId(normalizedId, events);
  }, [normalizedId, events]);

  /** CRM list (GET /api/clients) — works for both `c-*` local ids and server ids when cached. */
  const fromClientsList = useMemo(() => {
    if (!normalizedId) return null;
    const c = clients.find((x) => x.id === normalizedId);
    return c ? minimalClientDetailsFromOption(c) : null;
  }, [normalizedId, clients]);

  const [remoteDetails, setRemoteDetails] = useState<ClientDetails | null>(null);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    if (!normalizedId) return;

    if (fromEvents != null) {
      setRemoteDetails(null);
      setFetchError(null);
      setLoadingRemote(false);
      return;
    }

    if (normalizedId.startsWith('c-')) {
      setRemoteDetails(null);
      setFetchError(null);
      setLoadingRemote(false);
      return;
    }

    if (normalizedId.startsWith('appointment-')) {
      setRemoteDetails(null);
      setFetchError(null);
      setLoadingRemote(false);
      return;
    }

    if (!getApiBaseUrl()) {
      setRemoteDetails(null);
      setFetchError(null);
      setLoadingRemote(false);
      return;
    }

    let cancelled = false;
    setLoadingRemote(true);
    setFetchError(null);
    void (async () => {
      try {
        const d = await fetchClientDetailsFromApi(normalizedId);
        if (!cancelled) {
          setRemoteDetails(d);
          setFetchError(null);
        }
      } catch (e) {
        if (!cancelled) {
          setRemoteDetails(null);
          setFetchError(e instanceof Error ? e.message : 'Could not load client details.');
        }
      } finally {
        if (!cancelled) setLoadingRemote(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [normalizedId, fromEvents]);

  const clientDetails = fromEvents ?? remoteDetails ?? fromClientsList;

  if (!normalizedId) {
    return null;
  }

  if (loadingRemote && !clientDetails) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#FA1BFE" />
      </View>
    );
  }

  if (!clientDetails) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorTitle}>Client not found</Text>
        <Text style={styles.errorBody}>
          {fetchError ?? 'This client is not in your list and details could not be loaded from the server.'}
        </Text>
        {!getApiBaseUrl() ? (
          <Text style={styles.errorHint}>Set EXPO_PUBLIC_API_URL so the app can reach your API.</Text>
        ) : null}
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Text style={styles.backBtnText}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return <CompleteClientDetailsScreen clientDetails={clientDetails} />;
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000',
    paddingHorizontal: 24,
  },
  errorTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  errorBody: {
    color: '#a3a3a3',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 12,
  },
  errorHint: {
    color: '#666',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 20,
  },
  backBtn: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
  },
  backBtnText: {
    color: '#FA1BFE',
    fontSize: 16,
    fontWeight: '600',
  },
});
