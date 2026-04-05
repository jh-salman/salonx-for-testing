import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import type { ServiceOption } from "../data/types";
import {
  createServiceOnApi,
  fetchServicesFromApi,
  getApiBaseUrl,
  type ServiceOptionDto,
} from "../lib/api";
import { mergeServicesWithServer } from "../utils/syncMerge";

function dtoToServiceOption(d: ServiceOptionDto): ServiceOption {
  return {
    id: d.id,
    name: d.name,
    duration: d.duration,
    price: d.price,
    calendarColor: d.calendarColor,
    priceType: d.priceType,
    requireDeposit: d.requireDeposit,
    depositAmount: d.depositAmount,
  };
}

export function useServices() {
  const qc = useQueryClient();
  const base = getApiBaseUrl();
  const [localOnly, setLocalOnly] = useState<ServiceOption[]>([]);

  const q = useQuery({
    queryKey: ["salon-services"],
    queryFn: async () => {
      const rows = await fetchServicesFromApi();
      return rows.map(dtoToServiceOption);
    },
    enabled: Boolean(base),
  });

  const serverServices = q.data ?? [];
  const services = useMemo(
    () => mergeServicesWithServer(localOnly, serverServices),
    [localOnly, serverServices]
  );

  const [lastAddedService, setLastAddedService] = useState<ServiceOption | null>(null);

  const addService = useCallback(
    async (service: Omit<ServiceOption, "id">) => {
      if (base) {
        const created = await createServiceOnApi({
          name: service.name,
          duration: service.duration,
          price: service.price,
          calendarColor: service.calendarColor,
          priceType: service.priceType,
          requireDeposit: service.requireDeposit,
          depositAmount: service.depositAmount,
        });
        const row = dtoToServiceOption(created);
        await qc.invalidateQueries({ queryKey: ["salon-services"] });
        setLastAddedService(row);
        return row;
      }
      const id = `s-${Date.now()}`;
      const row = { ...service, id } as ServiceOption;
      setLocalOnly((prev) => [...prev, row]);
      setLastAddedService(row);
      return row;
    },
    [base, qc]
  );

  const clearLastAddedService = useCallback(() => setLastAddedService(null), []);

  const refreshServicesFromApi = useCallback(async () => {
    await qc.invalidateQueries({ queryKey: ["salon-services"] });
  }, [qc]);

  return useMemo(
    () => ({
      data: services,
      services,
      isLoading: Boolean(base) && q.isLoading,
      isFetching: Boolean(base) && q.isFetching,
      error: q.error ?? null,
      refetch: refreshServicesFromApi,
      isSuccess: true,
      isFetched: true,
      initialSyncComplete: !base || !q.isLoading,
      lastAddedService,
      addService,
      setServices: (value: React.SetStateAction<ServiceOption[]>) => {
        setLocalOnly((prev) => {
          const merged = mergeServicesWithServer(prev, serverServices);
          return typeof value === "function" ? (value as (p: ServiceOption[]) => ServiceOption[])(merged) : value;
        });
      },
      refreshServicesFromApi,
      clearLastAddedService,
    }),
    [
      services,
      base,
      q.isLoading,
      q.isFetching,
      q.error,
      refreshServicesFromApi,
      lastAddedService,
      addService,
      clearLastAddedService,
      serverServices,
    ]
  );
}

export const useSalonServices = useServices;
