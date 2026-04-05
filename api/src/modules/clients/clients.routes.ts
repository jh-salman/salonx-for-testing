import { Router } from "express";
import type { PrismaClient } from "@prisma/client";
import { createClient, getClientById, getClientDetailsPayload, listClientSummaries } from "./clients.service";

export function createClientsRouter(prisma: PrismaClient) {
  const router = Router();

  router.get("/", async (_req, res, next) => {
    try {
      const rows = await listClientSummaries(prisma);
      res.json(rows);
    } catch (e) {
      next(e);
    }
  });

  router.post("/", async (req, res, next) => {
    try {
      const body = req.body as { fullName?: unknown; phone?: unknown; photoUrl?: unknown };
      const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
      if (!fullName) {
        res.status(400).json({ error: "fullName is required" });
        return;
      }
      const phone = typeof body.phone === "string" && body.phone.trim() ? body.phone.trim() : undefined;
      const photoUrl =
        typeof body.photoUrl === "string" && body.photoUrl.trim() ? body.photoUrl.trim() : undefined;

      const row = await createClient(prisma, { fullName, phone, photoUrl });
      res.status(201).json({
        id: row.id,
        clientName: row.fullName,
        lastVisit: row.createdAt.toISOString(),
        photoUrl: row.photoUrl ?? undefined,
      });
    } catch (e) {
      next(e);
    }
  });

  router.get("/:id/details", async (req, res, next) => {
    try {
      const payload = await getClientDetailsPayload(prisma, req.params.id);
      if (!payload) {
        res.status(404).json({ error: "Client not found" });
        return;
      }
      res.json(payload);
    } catch (e) {
      next(e);
    }
  });

  router.patch("/:id", async (req, res, next) => {
    try {
      const body = req.body as { photoUrl?: unknown };
      const photoUrl =
        typeof body.photoUrl === "string" && body.photoUrl.trim() ? body.photoUrl.trim() : null;

      const updated = await prisma.client.update({
        where: { id: req.params.id },
        data: { photoUrl },
      });

      res.json({
        id: updated.id,
        fullName: updated.fullName,
        phone: updated.phone ?? undefined,
        photoUrl: updated.photoUrl ?? undefined,
        notes: updated.notes ?? undefined,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      });
    } catch (e) {
      next(e);
    }
  });

  router.get("/:id", async (req, res, next) => {
    try {
      const row = await getClientById(prisma, req.params.id);
      if (!row) {
        res.status(404).json({ error: "Client not found" });
        return;
      }
      res.json({
        id: row.id,
        fullName: row.fullName,
        phone: row.phone,
        photoUrl: row.photoUrl,
        notes: row.notes,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      });
    } catch (e) {
      next(e);
    }
  });

  return router;
}
