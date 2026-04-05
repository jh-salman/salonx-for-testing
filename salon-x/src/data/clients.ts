/**
 * Client route helpers — data comes from the API (`/api/clients/...`) or from live calendar events.
 */

import type { AppointmentLike, CalendarEvent, ClientDetails } from "./types";

export type { ClientDetails, ClientSummary, Service, Product, AppointmentLike } from "./types";

/** Build ClientDetails from an appointment when the client is not in the CRM list */
export function getClientDetailsForAppointment(apt: AppointmentLike): ClientDetails {
  const hasValidStart =
    apt.startTime instanceof Date && !Number.isNaN(apt.startTime.getTime());
  const hasValidEnd =
    apt.endTime instanceof Date && !Number.isNaN(apt.endTime.getTime());
  const duration =
    hasValidStart && hasValidEnd
      ? Math.max(
          0,
          Math.round((apt.endTime.getTime() - apt.startTime.getTime()) / (1000 * 60))
        )
      : 0;
  const safeClientName =
    typeof apt.clientName === "string" && apt.clientName.trim().length > 0
      ? apt.clientName.trim()
      : "Client";
  const safeService =
    typeof apt.service === "string" && apt.service.trim().length > 0
      ? apt.service.trim()
      : "Service";
  const safeDate = hasValidStart ? apt.startTime : new Date();

  return {
    id: `appointment-${apt.id}`,
    clientName: safeClientName,
    phone: undefined,
    date: safeDate,
    duration,
    techniqueNotes: safeService ? [safeService] : [],
    personalNotes: "",
    services: [{ id: "s1", name: safeService, price: 0, completed: true }],
    recommendations: [],
    products: [],
    consultationTimelinePreviousBodies: [],
    overlayPastVisits: {
      consultation: "",
      services: "",
      maintain: "",
      notes: "",
    },
  };
}

/**
 * Resolve `ClientDetails` for a client route id (`client-*` or `appointment-*`) + live calendar events.
 * For `client-*` ids the API route should load details; this helper covers `appointment-*` from events only.
 */
export function resolveClientDetailsForRouteId(
  normalizedId: string,
  events: CalendarEvent[]
): ClientDetails | null {
  if (normalizedId.startsWith("appointment-")) {
    const eventId = normalizedId.replace("appointment-", "");
    const event = events.find((e) => e.id === eventId);
    if (!event) {
      return null;
    }
    const hasValidStart =
      event.start instanceof Date && !Number.isNaN(event.start.getTime());
    const hasValidEnd = event.end instanceof Date && !Number.isNaN(event.end.getTime());
    if (!hasValidStart || !hasValidEnd) {
      return null;
    }
    return getClientDetailsForAppointment({
      id: event.id,
      clientName: event.title,
      service: event.clientName || event.service || "",
      startTime: event.start,
      endTime: event.end,
    });
  }
  return null;
}
