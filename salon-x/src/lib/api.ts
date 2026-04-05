import Constants from "expo-constants";
import { Platform } from "react-native";

import { PRODUCTION_HOSTED_API_DEFAULT } from "../constants/publicApi";
import type { CalendarEvent, ClientDetails, Service, Product } from "../data/types";
import { getSessionToken } from "./session";

export { PRODUCTION_HOSTED_API_DEFAULT };

function normalizeBaseUrl(raw: string): string {
  return raw.trim().replace(/\/$/, "");
}

const DEV_API_PORT = 4009;

function devFallbackBaseUrl(): string | undefined {
  if (Constants.isDevice) {
    return undefined;
  }
  const host = Platform.OS === "android" ? "10.0.2.2" : "127.0.0.1";
  return `http://${host}:${DEV_API_PORT}`;
}

export function getApiBaseUrl(): string | undefined {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (typeof fromEnv === "string" && fromEnv.trim()) {
    return normalizeBaseUrl(fromEnv.trim());
  }

  const extra = Constants.expoConfig?.extra as { apiUrl?: string } | undefined;
  if (typeof extra?.apiUrl === "string" && extra.apiUrl.trim()) {
    return normalizeBaseUrl(extra.apiUrl.trim());
  }

  const legacyExtra =
    (Constants.manifest as { extra?: { apiUrl?: string } } | null)?.extra?.apiUrl ??
    (Constants.manifest2 as { extra?: { apiUrl?: string } } | null)?.extra?.apiUrl;
  if (typeof legacyExtra === "string" && legacyExtra.trim()) {
    return normalizeBaseUrl(legacyExtra.trim());
  }

  if (typeof __DEV__ !== "undefined" && __DEV__) {
    const local = devFallbackBaseUrl();
    if (local) return local;
    if (Constants.isDevice) {
      return PRODUCTION_HOSTED_API_DEFAULT;
    }
  }

  return undefined;
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const base = getApiBaseUrl();
  if (!base) {
    throw new Error("API base URL is not configured");
  }
  const url = `${base}${path.startsWith("/") ? path : `/${path}`}`;
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body != null && typeof init.body === "string") {
    headers.set("Content-Type", "application/json");
  }
  const token = await getSessionToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return fetch(url, { ...init, headers });
}

export function parseCalendarEventsFromApi(rows: unknown[]): CalendarEvent[] {
  return rows.map((row) => {
    const r = row as Record<string, unknown>;
    return {
      ...r,
      start: new Date(r.start as string),
      end: new Date(r.end as string),
    } as CalendarEvent;
  });
}

export async function fetchCalendarEventsFromApi(): Promise<CalendarEvent[]> {
  const res = await apiFetch("/api/calendar/events");
  if (!res.ok) {
    throw new Error(`GET /api/calendar/events failed: ${res.status}`);
  }
  const rows = (await res.json()) as unknown[];
  return parseCalendarEventsFromApi(rows);
}

export function parseClientDetailsFromApi(row: unknown): ClientDetails {
  const r = row as Record<string, unknown>;
  const servicesRaw = r.services;
  const services: Service[] = Array.isArray(servicesRaw)
    ? (servicesRaw as Record<string, unknown>[]).map((s) => ({
        id: String(s.id),
        name: String(s.name ?? ""),
        price: typeof s.price === "number" ? s.price : Number(s.price ?? 0),
        completed: Boolean(s.completed),
        catalogServiceId: typeof s.catalogServiceId === "string" ? s.catalogServiceId : undefined,
        caption: typeof s.caption === "string" ? s.caption : undefined,
      }))
    : [];

  const recRaw = r.recommendations;
  const recommendations: Service[] = Array.isArray(recRaw)
    ? (recRaw as Record<string, unknown>[]).map((s) => ({
        id: String(s.id),
        name: String(s.name ?? ""),
        price: typeof s.price === "number" ? s.price : Number(s.price ?? 0),
        completed: Boolean(s.completed),
        caption: typeof s.caption === "string" ? s.caption : undefined,
      }))
    : [];

  const prodRaw = r.products;
  const products: Product[] = Array.isArray(prodRaw)
    ? (prodRaw as Record<string, unknown>[]).map((p) => ({
        id: String(p.id),
        name: String(p.name ?? ""),
        brand: String(p.brand ?? ""),
        price: typeof p.price === "number" ? p.price : Number(p.price ?? 0),
        imageUrl: typeof p.imageUrl === "string" ? p.imageUrl : undefined,
      }))
    : [];

  const timelineRaw = r.consultationTimelinePreviousBodies;
  const consultationTimelinePreviousBodies = Array.isArray(timelineRaw) ? timelineRaw : [];

  return {
    id: String(r.id),
    clientName: String(r.clientName ?? ""),
    clientPhotoUrl: typeof r.clientPhotoUrl === "string" ? r.clientPhotoUrl : undefined,
    phone: typeof r.phone === "string" ? r.phone : undefined,
    date: new Date(r.date as string),
    duration: typeof r.duration === "number" ? r.duration : Number(r.duration ?? 0),
    techniqueNotes: Array.isArray(r.techniqueNotes) ? (r.techniqueNotes as string[]) : [],
    personalNotes: String(r.personalNotes ?? ""),
    services,
    recommendations,
    products,
    consultationTimelinePreviousBodies: consultationTimelinePreviousBodies as ClientDetails["consultationTimelinePreviousBodies"],
    overlayPastVisits:
      r.overlayPastVisits && typeof r.overlayPastVisits === "object"
        ? (r.overlayPastVisits as ClientDetails["overlayPastVisits"])
        : undefined,
  };
}

export async function fetchClientDetailsFromApi(clientId: string): Promise<ClientDetails> {
  const res = await apiFetch(`/api/clients/${encodeURIComponent(clientId)}/details`);
  if (!res.ok) {
    throw new Error(`GET client details failed: ${res.status}`);
  }
  const row = await res.json();
  return parseClientDetailsFromApi(row);
}

export interface ApiClientSummaryRow {
  id: string;
  clientName: string;
  lastVisit: string;
  photoUrl?: string;
}

export function mapApiClientSummaryToOption(row: ApiClientSummaryRow) {
  return { id: row.id, name: row.clientName, image: row.photoUrl };
}

export function isPersistedCalendarEventId(id: string): boolean {
  return !String(id).startsWith("ev-");
}

export type PatchCalendarEventBody = {
  start?: string;
  end?: string;
  isParked?: boolean;
  color?: string | null;
  notes?: string | null;
};

function patchBodyToJson(body: PatchCalendarEventBody): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (body.start !== undefined) out.start = body.start;
  if (body.end !== undefined) out.end = body.end;
  if (body.isParked !== undefined) out.isParked = body.isParked;
  if (body.color !== undefined) out.color = body.color;
  if (body.notes !== undefined) out.notes = body.notes;
  return out;
}

export async function patchCalendarEvent(id: string, body: PatchCalendarEventBody): Promise<void> {
  const res = await apiFetch(`/api/calendar/events/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(patchBodyToJson(body)),
  });
  if (!res.ok) {
    throw new Error(`PATCH calendar event failed: ${res.status}`);
  }
}

export async function deleteCalendarEvent(id: string): Promise<void> {
  const res = await apiFetch(`/api/calendar/events/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (!res.ok && res.status !== 204) {
    throw new Error(`DELETE calendar event failed: ${res.status}`);
  }
}

export type CreateCalendarEventBody = {
  clientId: string;
  start: string;
  end: string;
  service?: string;
  serviceId?: string;
  seriesId?: string;
  color?: string;
  notes?: string;
};

export async function createCalendarEventOnApi(body: CreateCalendarEventBody): Promise<CalendarEvent> {
  const res = await apiFetch("/api/calendar/events", {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`POST /api/calendar/events failed: ${res.status}`);
  }
  const row = await res.json();
  return parseCalendarEventsFromApi([row])[0];
}

export async function patchCalendarEventsBatched(
  ops: { id: string; body: PatchCalendarEventBody }[]
): Promise<{ synced: boolean }> {
  const base = getApiBaseUrl();
  if (!base || ops.length === 0) {
    return { synced: false };
  }
  try {
    for (const op of ops) {
      await patchCalendarEvent(op.id, op.body);
    }
    return { synced: true };
  } catch {
    return { synced: false };
  }
}

export type ServiceOptionDto = {
  id: string;
  name: string;
  duration?: number;
  price?: number;
  calendarColor?: string;
  priceType?: "fixed" | "starts_from" | "varies";
  requireDeposit?: boolean;
  depositAmount?: number;
};

export type AppConfigApiPayload = {
  categories: { id: string; name: string }[];
  workSchedule: Record<string, { available: boolean; startTime: string; endTime: string }>;
  calendarColors: string[];
  teamMembers: { id: string; name: string }[];
};

export async function fetchAppConfigFromApi(): Promise<AppConfigApiPayload> {
  const res = await apiFetch("/api/app-config");
  if (!res.ok) {
    throw new Error(`GET /api/app-config failed: ${res.status}`);
  }
  return (await res.json()) as AppConfigApiPayload;
}

export async function fetchRetailCatalogFromApi(): Promise<
  { id: string; category: string; brand: string; name: string; price: number; imageUrl?: string }[]
> {
  const res = await apiFetch("/api/retail-catalog");
  if (!res.ok) {
    throw new Error(`GET /api/retail-catalog failed: ${res.status}`);
  }
  return (await res.json()) as {
    id: string;
    category: string;
    brand: string;
    name: string;
    price: number;
    imageUrl?: string;
  }[];
}

export async function fetchServicesFromApi(): Promise<ServiceOptionDto[]> {
  const res = await apiFetch("/api/services");
  if (!res.ok) {
    throw new Error(`GET /api/services failed: ${res.status}`);
  }
  return (await res.json()) as ServiceOptionDto[];
}

export type CreateServiceBody = {
  name: string;
  duration?: number;
  price?: number;
  calendarColor?: string;
  priceType?: "fixed" | "starts_from" | "varies";
  requireDeposit?: boolean;
  depositAmount?: number;
};

export async function createServiceOnApi(body: CreateServiceBody): Promise<ServiceOptionDto> {
  const res = await apiFetch("/api/services", {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`POST /api/services failed: ${res.status}`);
  }
  return (await res.json()) as ServiceOptionDto;
}

export async function fetchClientsSummariesFromApi(): Promise<ApiClientSummaryRow[]> {
  const res = await apiFetch("/api/clients");
  if (!res.ok) {
    throw new Error(`GET /api/clients failed: ${res.status}`);
  }
  return (await res.json()) as ApiClientSummaryRow[];
}

export async function patchClientOnApi(clientId: string, body: { photoUrl?: string | null }): Promise<void> {
  const res = await apiFetch(`/api/clients/${encodeURIComponent(clientId)}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`PATCH /api/clients/${clientId} failed: ${res.status}`);
  }
}

export async function createClientOnApi(input: {
  fullName: string;
  phone?: string;
  photoUrl?: string;
}): Promise<ApiClientSummaryRow> {
  const res = await apiFetch("/api/clients", {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    throw new Error(`POST /api/clients failed: ${res.status}`);
  }
  return (await res.json()) as ApiClientSummaryRow;
}

export async function uploadClientPhoto(localUri: string): Promise<string> {
  const base = getApiBaseUrl();
  if (!base) {
    throw new Error("API base URL is not configured");
  }
  const form = new FormData();
  const name = localUri.split("/").pop() ?? "photo.jpg";
  const ext = name.split(".").pop()?.toLowerCase();
  const mime =
    ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
  form.append("file", { uri: localUri, name, type: mime } as unknown as Blob);
  const headers = new Headers();
  const token = await getSessionToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const res = await fetch(`${base}/api/uploads/client-photo`, {
    method: "POST",
    body: form,
    headers,
  });
  if (!res.ok) {
    throw new Error(`Upload failed: ${res.status}`);
  }
  const j = (await res.json()) as { url?: string };
  if (!j.url) {
    throw new Error("Upload response missing url");
  }
  return j.url;
}
