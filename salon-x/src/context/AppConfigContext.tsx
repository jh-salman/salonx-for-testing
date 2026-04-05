import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { DayId, DaySchedule } from "../data/types";
import { fetchAppConfigFromApi, getApiBaseUrl } from "../lib/api";
import { SESSION_STORAGE_KEYS } from "../utils/sessionStorageKeys";
import { sessionKV } from "../utils/sessionKV";

export interface CategoryRow {
  id: string;
  name: string;
}

export interface TeamMemberRow {
  id: string;
  name: string;
}

export type AppConfigPayload = {
  categories: CategoryRow[];
  workSchedule: Record<DayId, DaySchedule>;
  calendarColors: string[];
  teamMembers: TeamMemberRow[];
};

const DEFAULT_DAY: DaySchedule = { available: false, startTime: "09:00", endTime: "17:00" };

const DEFAULT_APP_CONFIG: AppConfigPayload = {
  categories: [],
  workSchedule: {
    mon: { ...DEFAULT_DAY },
    tue: { ...DEFAULT_DAY },
    wed: { ...DEFAULT_DAY },
    thu: { ...DEFAULT_DAY },
    fri: { ...DEFAULT_DAY },
    sat: { ...DEFAULT_DAY },
    sun: { ...DEFAULT_DAY },
  },
  calendarColors: ["#FA1BFE", "#25AFFF", "#9DE684"],
  teamMembers: [],
};

const DAYS: DayId[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

function normalizeWorkSchedule(
  raw: Record<string, { available: boolean; startTime: string; endTime: string }>
): Record<DayId, DaySchedule> {
  const out = { ...DEFAULT_APP_CONFIG.workSchedule };
  for (const d of DAYS) {
    const row = raw[d];
    if (row) {
      out[d] = {
        available: Boolean(row.available),
        startTime: String(row.startTime),
        endTime: String(row.endTime),
      };
    }
  }
  return out;
}

type AppConfigContextValue = AppConfigPayload & {
  initialSyncComplete: boolean;
  refreshAppConfigFromApi: () => Promise<void>;
};

const AppConfigContext = createContext<AppConfigContextValue | null>(null);

export function AppConfigProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppConfigPayload>(DEFAULT_APP_CONFIG);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    void (async () => {
      const raw = await sessionKV.getItem(SESSION_STORAGE_KEYS.appConfig);
      if (raw) {
        try {
          setData(JSON.parse(raw) as AppConfigPayload);
        } catch {
          // keep default
        }
      }
      setHydrated(true);
    })();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void sessionKV.setItem(SESSION_STORAGE_KEYS.appConfig, JSON.stringify(data)).catch(() => {});
  }, [data, hydrated]);

  const refreshAppConfigFromApi = useCallback(async () => {
    if (!getApiBaseUrl()) return;
    try {
      const remote = await fetchAppConfigFromApi();
      setData({
        categories: remote.categories.map((c) => ({ id: c.id, name: c.name })),
        workSchedule: normalizeWorkSchedule(remote.workSchedule),
        calendarColors: remote.calendarColors.length ? remote.calendarColors : DEFAULT_APP_CONFIG.calendarColors,
        teamMembers: remote.teamMembers.map((t) => ({ id: t.id, name: t.name })),
      });
    } catch {
      // keep cache
    }
  }, []);

  const value: AppConfigContextValue = {
    ...data,
    initialSyncComplete: hydrated,
    refreshAppConfigFromApi,
  };

  return <AppConfigContext.Provider value={value}>{children}</AppConfigContext.Provider>;
}

export function useAppConfig(): AppConfigContextValue {
  const ctx = useContext(AppConfigContext);
  if (!ctx) throw new Error("useAppConfig must be used within AppConfigProvider");
  return ctx;
}
