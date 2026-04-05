import type { PrismaClient } from "@prisma/client";
import { dollarsFromCents } from "../money";

function minutesBetween(start: Date, end: Date): number {
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / (1000 * 60)));
}

export async function listClientSummaries(prisma: PrismaClient) {
  const clients = await prisma.client.findMany({
    include: {
      appointments: {
        orderBy: { startAt: "desc" },
        take: 1,
      },
    },
    orderBy: { fullName: "asc" },
  });

  return clients.map((c) => ({
    id: c.id,
    clientName: c.fullName,
    lastVisit: (c.appointments[0]?.startAt ?? c.createdAt).toISOString(),
    photoUrl: c.photoUrl ?? undefined,
  }));
}

export async function createClient(
  prisma: PrismaClient,
  input: { fullName: string; phone?: string; photoUrl?: string }
) {
  return prisma.client.create({
    data: {
      fullName: input.fullName,
      phone: input.phone,
      photoUrl: input.photoUrl,
    },
  });
}

export async function getClientById(prisma: PrismaClient, id: string) {
  return prisma.client.findUnique({ where: { id } });
}

export async function getClientDetailsPayload(prisma: PrismaClient, clientId: string) {
  const client = await prisma.client.findUnique({ where: { id: clientId } });
  if (!client) return null;

  const apt = await prisma.appointment.findFirst({
    where: { clientId },
    orderBy: { startAt: "desc" },
    include: {
      consultation: true,
      services: { orderBy: { orderIndex: "asc" } },
      productsUsed: true,
      productRecommendations: true,
      enhancement: true,
    },
  });

  const uiExtras = {
    consultationTimelinePreviousBodies: [] as { techniqueLines: string[]; footnote?: string }[],
    overlayPastVisits: {
      consultation: "",
      services: "",
      maintain: "",
      notes: "",
    } as Record<"consultation" | "services" | "maintain" | "notes", string>,
  };

  if (!apt) {
    return {
      id: client.id,
      clientName: client.fullName,
      clientPhotoUrl: client.photoUrl ?? undefined,
      phone: client.phone ?? undefined,
      date: client.createdAt.toISOString(),
      duration: 0,
      techniqueNotes: [] as string[],
      personalNotes: "",
      services: [] as ReturnType<typeof mapServices>,
      recommendations: [] as ReturnType<typeof mapRecommendations>,
      products: [] as ReturnType<typeof mapProducts>,
      ...uiExtras,
    };
  }

  const consult = apt.consultation;
  const enhancement = apt.enhancement;

  return {
    id: client.id,
    clientName: client.fullName,
    clientPhotoUrl: client.photoUrl ?? undefined,
    phone: client.phone ?? undefined,
    date: apt.startAt.toISOString(),
    duration: minutesBetween(apt.startAt, apt.endAt),
    techniqueNotes: consult?.techniqueNotes ?? [],
    personalNotes: consult?.personalNotes ?? "",
    services: mapServices(apt.services),
    recommendations: mapRecommendations(enhancement),
    products: mapProducts(apt.productsUsed, apt.productRecommendations),
    ...uiExtras,
  };
}

function mapServices(
  rows: {
    id: string;
    nameSnapshot: string;
    priceCentsSnapshot: number | null;
    completed: boolean;
    serviceId: string | null;
  }[]
) {
  return rows.map((s) => ({
    id: s.id,
    name: s.nameSnapshot,
    price: dollarsFromCents(s.priceCentsSnapshot),
    completed: s.completed,
    catalogServiceId: s.serviceId ?? undefined,
  }));
}

function mapProducts(
  used: { id: string; brandSnapshot: string; nameSnapshot: string; priceCentsSnapshot: number | null }[],
  recs: {
    id: string;
    brandSnapshot: string | null;
    nameSnapshot: string;
    priceCentsSnapshot: number | null;
  }[]
) {
  return [
    ...used.map((p) => ({
      id: p.id,
      brand: p.brandSnapshot,
      name: p.nameSnapshot,
      price: dollarsFromCents(p.priceCentsSnapshot),
    })),
    ...recs.map((p) => ({
      id: p.id,
      brand: p.brandSnapshot ?? "—",
      name: p.nameSnapshot,
      price: dollarsFromCents(p.priceCentsSnapshot),
    })),
  ];
}

function mapRecommendations(
  enhancement: {
    appointmentId: string;
    title: string;
    suggestion: string;
    serviceNameSnapshot: string | null;
    priceCents: number | null;
    accepted: boolean | null;
  } | null
) {
  if (!enhancement) return [];
  return [
    {
      id: `rec-${enhancement.appointmentId}`,
      name: enhancement.serviceNameSnapshot ?? enhancement.title,
      caption: enhancement.suggestion,
      price: dollarsFromCents(enhancement.priceCents),
      completed: Boolean(enhancement.accepted),
    },
  ];
}
