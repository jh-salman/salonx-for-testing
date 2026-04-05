import type { AppointmentStatus, PrismaClient } from "@prisma/client";

export async function listCalendarEvents(prisma: PrismaClient) {
  const rows = await prisma.appointment.findMany({
    include: {
      client: true,
      consultation: true,
      services: { orderBy: { orderIndex: "asc" } },
    },
    orderBy: { startAt: "asc" },
  });

  return rows.map((a) => {
    const primary = a.services[0];
    return {
      id: a.id,
      title: a.client.fullName,
      clientName: a.consultation?.techniqueNotes[0] ?? a.client.notes ?? undefined,
      service: primary?.nameSnapshot ?? undefined,
      customerId: a.clientId,
      serviceId: primary?.serviceId ?? undefined,
      seriesId: a.seriesId ?? undefined,
      start: a.startAt.toISOString(),
      end: a.endAt.toISOString(),
      color: a.color ?? undefined,
      allDay: a.isParked,
      isParked: a.isParked,
      notes: a.bookingNotes ?? undefined,
    };
  });
}

export type PatchCalendarAppointmentInput = {
  start?: string;
  end?: string;
  isParked?: boolean;
  color?: string | null;
  bookingNotes?: string | null;
};

export async function patchCalendarAppointment(
  prisma: PrismaClient,
  id: string,
  input: PatchCalendarAppointmentInput
) {
  const data: {
    startAt?: Date;
    endAt?: Date;
    isParked?: boolean;
    status?: AppointmentStatus;
    color?: string | null;
    bookingNotes?: string | null;
  } = {};

  if (input.start != null && input.end != null) {
    data.startAt = new Date(input.start);
    data.endAt = new Date(input.end);
  }

  if (input.isParked !== undefined) {
    data.isParked = input.isParked;
    data.status = input.isParked ? "PARKED" : "BOOKED";
  }

  if (input.color !== undefined) {
    data.color = input.color;
  }

  if (input.bookingNotes !== undefined) {
    data.bookingNotes = input.bookingNotes;
  }

  if (Object.keys(data).length === 0) {
    return prisma.appointment.findUniqueOrThrow({ where: { id } });
  }

  return prisma.appointment.update({
    where: { id },
    data,
  });
}
