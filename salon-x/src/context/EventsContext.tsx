import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { CalendarEvent } from "../data/types";
import { SESSION_STORAGE_KEYS } from "../utils/sessionStorageKeys";
import { sessionKV } from "../utils/sessionKV";
import {
  isLocalOnlyClientId,
  mergeCalendarEventsWithServer,
  serializeCalendarEventsForStorage,
} from "../utils/syncMerge";
import {
  createCalendarEventOnApi,
  deleteCalendarEvent,
  fetchCalendarEventsFromApi,
  getApiBaseUrl,
  isPersistedCalendarEventId,
  parseCalendarEventsFromApi,
  patchCalendarEvent,
} from "../lib/api";

interface EventsContextType {
  events: CalendarEvent[];
  initialSyncComplete: boolean;
  setEvents: (value: React.SetStateAction<CalendarEvent[]>) => void;
  addEvent: (event: Omit<CalendarEvent, "id">) => void;
  updateEvent: (id: string, updates: Partial<Omit<CalendarEvent, "id">>) => void;
  deleteEvent: (id: string) => void;
  refreshEventsFromApi: () => Promise<void>;
}

const EventsContext = createContext<EventsContextType | null>(null);

function dedupeEventsById(input: CalendarEvent[]): CalendarEvent[] {
  const seen = new Set<string>();
  const output: CalendarEvent[] = [];
  for (const ev of input) {
    if (seen.has(ev.id)) continue;
    seen.add(ev.id);
    output.push(ev);
  }
  return output;
}

export function EventsProvider({ children }: { children: React.ReactNode }) {
  const [events, setEventsState] = useState<CalendarEvent[]>([]);
  const [initialSyncComplete, setInitialSyncComplete] = useState(false);
  const idCounterRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const raw = await sessionKV.getItem(SESSION_STORAGE_KEYS.events);
        if (raw && !cancelled) {
          try {
            const json = JSON.parse(raw) as unknown;
            if (Array.isArray(json)) {
              setEventsState(dedupeEventsById(parseCalendarEventsFromApi(json)));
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
    void sessionKV
      .setItem(SESSION_STORAGE_KEYS.events, serializeCalendarEventsForStorage(events))
      .catch(() => {});
  }, [events, initialSyncComplete]);

  const setEvents = useCallback((value: React.SetStateAction<CalendarEvent[]>) => {
    setEventsState((prev) => {
      const next = typeof value === "function" ? (value as (x: CalendarEvent[]) => CalendarEvent[])(prev) : value;
      return dedupeEventsById(next);
    });
  }, []);

  const refreshEventsFromApi = useCallback(async () => {
    if (!getApiBaseUrl()) return;
    try {
      const server = await fetchCalendarEventsFromApi();
      setEvents((prev) => mergeCalendarEventsWithServer(prev, server));
    } catch {
      // keep local cache
    }
  }, [setEvents]);

  const addEvent = (event: Omit<CalendarEvent, "id">) => {
    const base = getApiBaseUrl();
    const cid = event.customerId;
    const canPost =
      base &&
      typeof cid === "string" &&
      cid.length > 0 &&
      !isLocalOnlyClientId(cid) &&
      event.start instanceof Date &&
      event.end instanceof Date &&
      !Number.isNaN(event.start.getTime()) &&
      !Number.isNaN(event.end.getTime());

    if (canPost) {
      void (async () => {
        try {
          const created = await createCalendarEventOnApi({
            clientId: cid!,
            start: event.start!.toISOString(),
            end: event.end!.toISOString(),
            service: event.service,
            serviceId: event.serviceId,
            seriesId: event.seriesId,
            color: event.color,
            notes: event.notes != null ? String(event.notes) : undefined,
          });
          // Do NOT use mergeCalendarEventsWithServer(prev, [created]) — that treats [created] as the *full*
          // server list and drops every other persisted appointment until the next full refresh.
          setEvents((prev) => {
            const without = prev.filter((e) => e.id !== created.id);
            return dedupeEventsById([...without, created]);
          });
          await refreshEventsFromApi();
        } catch {
          const localId = `ev-${Date.now()}-${++idCounterRef.current}`;
          setEvents((prev) => [...prev, { ...event, id: localId }]);
        }
      })();
      return;
    }

    const localId = `ev-${Date.now()}-${++idCounterRef.current}`;
    setEvents((prev) => [...prev, { ...event, id: localId }]);
  };

  const updateEvent = (id: string, updates: Partial<Omit<CalendarEvent, "id">>) => {
    setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, ...updates } : e)));
    if (getApiBaseUrl() && isPersistedCalendarEventId(id)) {
      const start = updates.start;
      const end = updates.end;
      const hasRange = start instanceof Date && end instanceof Date;
      void (async () => {
        try {
          await patchCalendarEvent(id, {
            ...(hasRange ? { start: start.toISOString(), end: end.toISOString() } : {}),
            ...(updates.isParked !== undefined ? { isParked: updates.isParked } : {}),
            ...(updates.color !== undefined ? { color: updates.color ?? null } : {}),
            ...(updates.notes !== undefined ? { notes: updates.notes != null ? String(updates.notes) : null } : {}),
          });
        } catch {
          // local state already updated
        } finally {
          await refreshEventsFromApi();
        }
      })();
    }
  };

  const deleteEvent = useCallback(
    (id: string) => {
      setEvents((prev) => prev.filter((e) => e.id !== id));
      if (getApiBaseUrl() && isPersistedCalendarEventId(id)) {
        void (async () => {
          try {
            await deleteCalendarEvent(id);
          } catch {
            // ignore
          } finally {
            await refreshEventsFromApi();
          }
        })();
      }
    },
    [setEvents, refreshEventsFromApi]
  );

  return (
    <EventsContext.Provider
      value={{
        events,
        initialSyncComplete,
        setEvents,
        addEvent,
        updateEvent,
        deleteEvent,
        refreshEventsFromApi,
      }}
    >
      {children}
    </EventsContext.Provider>
  );
}

export function useEvents() {
  const ctx = useContext(EventsContext);
  if (!ctx) throw new Error("useEvents must be used within EventsProvider");
  return ctx;
}
