import type { CustomerOption } from "../components/CustomerDropdown";
import type { CalendarEvent } from "../data/types";
import type { ServiceOption } from "../data/types";

/** Client-created rows that may not exist on the server yet. */
export function isLocalOnlyServiceId(id: string): boolean {
  return String(id).startsWith("s-");
}

export function isLocalOnlyClientId(id: string): boolean {
  return String(id).startsWith("c-");
}

export function isLocalOnlyCalendarEventId(id: string): boolean {
  return String(id).startsWith("ev-");
}

/**
 * After a server fetch: keep server list, plus local-only rows not present on the server
 * (so refresh / cold start does not wipe optimistic data).
 */
export function mergeServicesWithServer(prev: ServiceOption[], server: ServiceOption[]): ServiceOption[] {
  const serverIds = new Set(server.map((s) => s.id));
  const localOnly = prev.filter((s) => isLocalOnlyServiceId(s.id) && !serverIds.has(s.id));
  return [...server, ...localOnly];
}

export function mergeClientsWithServer(prev: CustomerOption[], server: CustomerOption[]): CustomerOption[] {
  const serverIds = new Set(server.map((c) => c.id));
  const localOnly = prev.filter((c) => isLocalOnlyClientId(c.id) && !serverIds.has(c.id));
  return [...server, ...localOnly];
}

/**
 * Use only with a **full** GET response. Passing a single row (e.g. `[created]`) drops all other persisted events.
 */
export function mergeCalendarEventsWithServer(prev: CalendarEvent[], server: CalendarEvent[]): CalendarEvent[] {
  const serverIds = new Set(server.map((e) => e.id));
  const localOnly = prev.filter(
    (e) => isLocalOnlyCalendarEventId(e.id) && !serverIds.has(e.id)
  );
  return [...server, ...localOnly];
}

/** JSON.stringify-safe calendar rows (Dates → ISO strings). */
export function serializeCalendarEventsForStorage(events: CalendarEvent[]): string {
  const rows = events.map((e) => {
    const o: Record<string, unknown> = { ...e };
    if (e.start instanceof Date) o.start = e.start.toISOString();
    if (e.end instanceof Date) o.end = e.end.toISOString();
    const w = e.waitlistAddedAt;
    if (w instanceof Date) o.waitlistAddedAt = w.toISOString();
    return o;
  });
  return JSON.stringify(rows);
}

/** Stored client rows compatible with hydrate + mapApiClientSummaryToOption. */
export function serializeClientsForStorage(clients: CustomerOption[]): string {
  return JSON.stringify(
    clients.map((c) => ({
      id: c.id,
      clientName: c.name,
      photoUrl: c.image,
      lastVisit: new Date().toISOString(),
    }))
  );
}
