import { useLocalSearchParams } from "expo-router";
import { useMemo } from "react";
import CheckoutScreen from "../../src/screens/CheckoutScreen";
import { resolveClientDetailsForRouteId } from "../../src/data/clients";
import { useAppointments } from "../../src/hooks";

export default function CheckoutRoute() {
  const { detailId } = useLocalSearchParams<{ detailId: string | string[] }>();
  const { events } = useAppointments();

  const normalizedId = Array.isArray(detailId) ? detailId[0] : detailId;

  const clientDetails = useMemo(() => {
    if (!normalizedId) return null;
    return resolveClientDetailsForRouteId(normalizedId, events);
  }, [normalizedId, events]);

  if (!normalizedId) {
    return null;
  }

  if (!clientDetails) {
    return null;
  }

  return <CheckoutScreen clientDetails={clientDetails} />;
}
