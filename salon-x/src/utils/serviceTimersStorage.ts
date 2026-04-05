import { sessionKV } from "./sessionKV";

/** Legacy in-memory-era key; migrated once to {@link SERVICE_TIMERS_STORAGE_KEY}. */
const LEGACY_SERVICE_TIMERS_KEY_V1 = "@stylist_service_timers_v1";

/**
 * v2: timer row keys use `appointmentId::serviceStepId::clientKey`
 * (see `buildServiceTimerId` in StylistScreen).
 */
export const SERVICE_TIMERS_STORAGE_KEY = "@stylist_service_timers_v2";

type InvalidateListener = () => void;
const invalidateListeners = new Set<InvalidateListener>();

export function subscribeServiceTimersInvalidate(listener: InvalidateListener): () => void {
  invalidateListeners.add(listener);
  return () => invalidateListeners.delete(listener);
}

function notifyInvalidate(): void {
  invalidateListeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Ignore subscriber errors.
    }
  });
}

/** Stored shape (tolerant for migration from v1 / older fields). */
type StoredTimerRow = {
  timerId?: string;
  appointmentId?: string;
  clientKey?: string;
  serviceKey?: string;
  serviceStepId?: string;
  durationMs?: number;
  status?: string;
  accumulatedMs?: number;
  startedAtEpoch?: number;
  updatedAtEpoch?: number;
};

function normalizeServiceStepId(row: StoredTimerRow): string {
  return (row.serviceStepId ?? row.serviceKey ?? "").trim();
}

function rowToCanonicalKey(row: StoredTimerRow): string | null {
  const aid = row.appointmentId?.trim();
  const ck = row.clientKey?.trim();
  const sid = normalizeServiceStepId(row) || "default";
  if (!aid || !ck) return null;
  return `${aid}::${sid}::${ck}`;
}

/**
 * Remap legacy object keys and inner `timerId` to canonical `appointmentId::serviceStepId::clientKey`.
 */
export function remapServiceTimersRecord(
  raw: Record<string, unknown>
): Record<string, StoredTimerRow> {
  const out: Record<string, StoredTimerRow> = {};
  for (const [, val] of Object.entries(raw)) {
    if (!val || typeof val !== "object") continue;
    const row = val as StoredTimerRow;
    const canonical = rowToCanonicalKey(row);
    if (!canonical) continue;
    const serviceStepId = normalizeServiceStepId(row) || "default";
    out[canonical] = {
      ...row,
      timerId: canonical,
      appointmentId: row.appointmentId,
      clientKey: row.clientKey,
      serviceStepId,
      durationMs: typeof row.durationMs === "number" ? row.durationMs : 0,
      status: row.status as StoredTimerRow["status"],
      accumulatedMs: typeof row.accumulatedMs === "number" ? row.accumulatedMs : 0,
      startedAtEpoch: row.startedAtEpoch,
      updatedAtEpoch: typeof row.updatedAtEpoch === "number" ? row.updatedAtEpoch : Date.now(),
    };
    delete (out[canonical] as { serviceKey?: string }).serviceKey;
  }
  return out;
}

/**
 * One-time: v1 → v2 file, or normalize any v2 blob that still used old key strings.
 */
export async function ensureServiceTimersMigrated(): Promise<void> {
  try {
    const v2Raw = await sessionKV.getItem(SERVICE_TIMERS_STORAGE_KEY);
    if (v2Raw) {
      try {
        const parsed = JSON.parse(v2Raw) as Record<string, unknown>;
        const normalized = remapServiceTimersRecord(parsed);
        if (JSON.stringify(parsed) !== JSON.stringify(normalized)) {
          await sessionKV.setItem(SERVICE_TIMERS_STORAGE_KEY, JSON.stringify(normalized));
        }
      } catch {
        // Keep existing blob if parse fails.
      }
      return;
    }

    const v1Raw = await sessionKV.getItem(LEGACY_SERVICE_TIMERS_KEY_V1);
    if (!v1Raw) return;

    try {
      const parsed = JSON.parse(v1Raw) as Record<string, unknown>;
      const migrated = remapServiceTimersRecord(parsed);
      await sessionKV.setItem(SERVICE_TIMERS_STORAGE_KEY, JSON.stringify(migrated));
    } finally {
      await sessionKV.removeItem(LEGACY_SERVICE_TIMERS_KEY_V1);
    }
  } catch {
    // Ignore migration errors.
  }
}

export async function purgeServiceTimersForAppointmentIds(appointmentIds: string[]): Promise<void> {
  if (appointmentIds.length === 0) return;
  const idSet = new Set(appointmentIds);
  try {
    const raw = await sessionKV.getItem(SERVICE_TIMERS_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, StoredTimerRow>;
    if (!parsed || typeof parsed !== "object") return;
    const next: Record<string, unknown> = {};
    let changed = false;
    for (const [key, entry] of Object.entries(parsed)) {
      const aid =
        entry && typeof entry === "object"
          ? (entry as { appointmentId?: string }).appointmentId
          : undefined;
      if (typeof aid === "string" && idSet.has(aid)) {
        changed = true;
        continue;
      }
      next[key] = entry;
    }
    if (!changed) return;
    await sessionKV.setItem(SERVICE_TIMERS_STORAGE_KEY, JSON.stringify(next));
    notifyInvalidate();
  } catch {
    // Ignore malformed storage.
  }
}
