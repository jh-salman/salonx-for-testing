import type { ServiceOption } from "../data/types";

/**
 * Appointment card color follows the selected service's `calendarColor` when set.
 * Otherwise picks a stable color from the salon palette (same idea as AssignedServices).
 */
export function resolveAppointmentColor(
  service: ServiceOption | null | undefined,
  calendarColors: string[],
  fallback = "#25AFFF"
): string {
  const c = service?.calendarColor?.trim();
  if (c) return c;
  if (!service) return fallback;
  const palette = calendarColors.length > 0 ? calendarColors : [fallback];
  let h = 0;
  for (let i = 0; i < service.id.length; i++) {
    h = (h + service.id.charCodeAt(i)) % 100000;
  }
  return palette[h % palette.length] ?? fallback;
}
