/** AsyncStorage keys for cached API payloads (keep in sync with fetch setters). */
export const SESSION_STORAGE_KEYS = {
  appConfig: "@salonx/app-config/v1",
  clients: "@salonx/clients/v1",
  events: "@salonx/events/v1",
  services: "@salonx/services/v1",
  retailCatalog: "@salonx/retail-catalog/v1",
} as const;
