import { Router } from "express";
import { Prisma, type PrismaClient } from "@prisma/client";
import {
  listCalendarEvents,
  patchCalendarAppointment,
  type PatchCalendarAppointmentInput,
} from "./calendar.service";

export function createCalendarRouter(prisma: PrismaClient) {
  const router = Router();

  router.get("/events", async (_req, res, next) => {
    try {
      const events = await listCalendarEvents(prisma);
      res.json(events);
    } catch (e) {
      next(e);
    }
  });

  router.post("/events", async (req, res, next) => {
    try {
      const body = req.body as {
        clientId?: unknown;
        start?: unknown;
        end?: unknown;
        service?: unknown;
        serviceId?: unknown;
        seriesId?: unknown;
        color?: unknown;
        notes?: unknown;
      };

      const clientId = typeof body.clientId === "string" ? body.clientId.trim() : "";
      const start = typeof body.start === "string" ? body.start.trim() : "";
      const end = typeof body.end === "string" ? body.end.trim() : "";
      if (!clientId || !start || !end) {
        res.status(400).json({ error: "clientId, start, end are required" });
        return;
      }

      const startAt = new Date(start);
      const endAt = new Date(end);
      if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
        res.status(400).json({ error: "Invalid start/end" });
        return;
      }

      const serviceName = typeof body.service === "string" && body.service.trim() ? body.service.trim() : "Service";
      const serviceId = typeof body.serviceId === "string" && body.serviceId.trim() ? body.serviceId.trim() : undefined;
      const seriesId = typeof body.seriesId === "string" && body.seriesId.trim() ? body.seriesId.trim() : undefined;
      const color = typeof body.color === "string" && body.color.trim() ? body.color.trim() : undefined;
      const notes = typeof body.notes === "string" && body.notes.trim() ? body.notes.trim() : undefined;

      const created = await prisma.appointment.create({
        data: {
          clientId,
          startAt,
          endAt,
          seriesId,
          color,
          bookingNotes: notes,
          services: {
            create: [
              {
                serviceId,
                nameSnapshot: serviceName,
                priceCentsSnapshot: null,
                completed: false,
                orderIndex: 0,
              },
            ],
          },
        },
        include: {
          client: true,
          consultation: true,
          services: { orderBy: { orderIndex: "asc" } },
        },
      });

      const primary = created.services[0];
      res.status(201).json({
        id: created.id,
        title: created.client.fullName,
        clientName: created.consultation?.techniqueNotes[0] ?? created.client.notes ?? undefined,
        service: primary?.nameSnapshot ?? undefined,
        customerId: created.clientId,
        serviceId: primary?.serviceId ?? undefined,
        seriesId: created.seriesId ?? undefined,
        start: created.startAt.toISOString(),
        end: created.endAt.toISOString(),
        color: created.color ?? undefined,
        allDay: created.isParked,
        isParked: created.isParked,
        notes: created.bookingNotes ?? undefined,
      });
    } catch (e) {
      next(e);
    }
  });

  router.patch("/events/:id", async (req, res, next) => {
    try {
      const r = req.body as Record<string, unknown>;
      const body: PatchCalendarAppointmentInput = {
        start: typeof r.start === "string" ? r.start : undefined,
        end: typeof r.end === "string" ? r.end : undefined,
        isParked: typeof r.isParked === "boolean" ? r.isParked : undefined,
        color:
          r.color === null ? null : typeof r.color === "string" ? r.color : undefined,
        bookingNotes:
          r.bookingNotes !== undefined
            ? r.bookingNotes === null
              ? null
              : String(r.bookingNotes)
            : typeof r.notes === "string" || r.notes === null
              ? (r.notes as string | null)
              : undefined,
      };
      const hasStart = body.start != null;
      const hasEnd = body.end != null;
      if (hasStart !== hasEnd) {
        res.status(400).json({ error: "start and end must be provided together" });
        return;
      }
      const hasNotes = body.bookingNotes !== undefined;
      const hasColor = body.color !== undefined;
      if (body.isParked === undefined && !hasStart && !hasNotes && !hasColor) {
        res.status(400).json({ error: "Nothing to update" });
        return;
      }
      const updated = await patchCalendarAppointment(prisma, req.params.id, body);
      res.json({
        id: updated.id,
        start: updated.startAt.toISOString(),
        end: updated.endAt.toISOString(),
        isParked: updated.isParked,
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") {
        res.status(404).json({ error: "Appointment not found" });
        return;
      }
      next(e);
    }
  });

  router.delete("/events/:id", async (req, res, next) => {
    try {
      await prisma.appointment.delete({ where: { id: req.params.id } });
      res.status(204).end();
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") {
        res.status(404).json({ error: "Appointment not found" });
        return;
      }
      next(e);
    }
  });

  return router;
}
