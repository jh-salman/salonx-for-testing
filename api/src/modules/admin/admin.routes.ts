import { Router } from "express";
import type { PrismaClient, WeekdayKey } from "@prisma/client";

const WEEKDAYS: WeekdayKey[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

function isWeekdayKey(s: string): s is WeekdayKey {
  return (WEEKDAYS as string[]).includes(s);
}

/**
 * CRUD for app config + retail products. Mobile app uses only GET on public routes.
 * Protect with auth / API key before production.
 */
export function createAdminRouter(prisma: PrismaClient) {
  const router = Router();

  // --- Service categories ---
  router.get("/service-categories", async (_req, res, next) => {
    try {
      const rows = await prisma.serviceCategory.findMany({ orderBy: { sortOrder: "asc" } });
      res.json(rows);
    } catch (e) {
      next(e);
    }
  });

  router.post("/service-categories", async (req, res, next) => {
    try {
      const { id, name, sortOrder } = req.body as { id?: string; name?: string; sortOrder?: number };
      if (!name?.trim()) {
        res.status(400).json({ error: "name required" });
        return;
      }
      const row = await prisma.serviceCategory.create({
        data: {
          id: id?.trim() || `cat-${Date.now()}`,
          name: name.trim(),
          sortOrder: sortOrder ?? 0,
        },
      });
      res.status(201).json(row);
    } catch (e) {
      next(e);
    }
  });

  router.put("/service-categories/:id", async (req, res, next) => {
    try {
      const { name, sortOrder } = req.body as { name?: string; sortOrder?: number };
      const row = await prisma.serviceCategory.update({
        where: { id: req.params.id },
        data: {
          ...(name !== undefined ? { name: String(name) } : {}),
          ...(sortOrder !== undefined ? { sortOrder: Number(sortOrder) } : {}),
        },
      });
      res.json(row);
    } catch (e) {
      next(e);
    }
  });

  router.delete("/service-categories/:id", async (req, res, next) => {
    try {
      await prisma.serviceCategory.delete({ where: { id: req.params.id } });
      res.status(204).end();
    } catch (e) {
      next(e);
    }
  });

  // --- Team members (stylist picker) ---
  router.get("/team-members", async (_req, res, next) => {
    try {
      const rows = await prisma.teamMember.findMany({ orderBy: { sortOrder: "asc" } });
      res.json(rows);
    } catch (e) {
      next(e);
    }
  });

  router.post("/team-members", async (req, res, next) => {
    try {
      const { id, name, sortOrder } = req.body as { id?: string; name?: string; sortOrder?: number };
      if (!name?.trim()) {
        res.status(400).json({ error: "name required" });
        return;
      }
      const row = await prisma.teamMember.create({
        data: {
          id: id?.trim() || `tm-${Date.now()}`,
          name: name.trim(),
          sortOrder: sortOrder ?? 0,
        },
      });
      res.status(201).json(row);
    } catch (e) {
      next(e);
    }
  });

  router.put("/team-members/:id", async (req, res, next) => {
    try {
      const { name, sortOrder } = req.body as { name?: string; sortOrder?: number };
      const row = await prisma.teamMember.update({
        where: { id: req.params.id },
        data: {
          ...(name !== undefined ? { name: String(name) } : {}),
          ...(sortOrder !== undefined ? { sortOrder: Number(sortOrder) } : {}),
        },
      });
      res.json(row);
    } catch (e) {
      next(e);
    }
  });

  router.delete("/team-members/:id", async (req, res, next) => {
    try {
      await prisma.teamMember.delete({ where: { id: req.params.id } });
      res.status(204).end();
    } catch (e) {
      next(e);
    }
  });

  // --- Calendar colors ---
  router.get("/calendar-colors", async (_req, res, next) => {
    try {
      const rows = await prisma.calendarColor.findMany({ orderBy: { sortOrder: "asc" } });
      res.json(rows);
    } catch (e) {
      next(e);
    }
  });

  router.post("/calendar-colors", async (req, res, next) => {
    try {
      const { hex, sortOrder } = req.body as { hex?: string; sortOrder?: number };
      if (!hex?.trim()) {
        res.status(400).json({ error: "hex required" });
        return;
      }
      const row = await prisma.calendarColor.create({
        data: { hex: hex.trim(), sortOrder: sortOrder ?? 0 },
      });
      res.status(201).json(row);
    } catch (e) {
      next(e);
    }
  });

  router.put("/calendar-colors/:id", async (req, res, next) => {
    try {
      const { hex, sortOrder } = req.body as { hex?: string; sortOrder?: number };
      const row = await prisma.calendarColor.update({
        where: { id: req.params.id },
        data: {
          ...(hex !== undefined ? { hex: String(hex) } : {}),
          ...(sortOrder !== undefined ? { sortOrder: Number(sortOrder) } : {}),
        },
      });
      res.json(row);
    } catch (e) {
      next(e);
    }
  });

  router.delete("/calendar-colors/:id", async (req, res, next) => {
    try {
      await prisma.calendarColor.delete({ where: { id: req.params.id } });
      res.status(204).end();
    } catch (e) {
      next(e);
    }
  });

  // --- Work schedule (full document) ---
  router.get("/work-schedule", async (_req, res, next) => {
    try {
      const days = await prisma.workScheduleDay.findMany();
      const out: Record<string, { available: boolean; startTime: string; endTime: string }> = {};
      for (const d of days) {
        out[d.dayId] = { available: d.available, startTime: d.startTime, endTime: d.endTime };
      }
      res.json(out);
    } catch (e) {
      next(e);
    }
  });

  router.put("/work-schedule", async (req, res, next) => {
    try {
      const body = req.body as Record<string, { available?: boolean; startTime?: string; endTime?: string }>;
      const entries: { dayId: WeekdayKey; available: boolean; startTime: string; endTime: string }[] = [];
      for (const key of Object.keys(body)) {
        if (!isWeekdayKey(key)) continue;
        const b = body[key];
        if (!b || typeof b.startTime !== "string" || typeof b.endTime !== "string") continue;
        entries.push({
          dayId: key,
          available: Boolean(b.available),
          startTime: b.startTime,
          endTime: b.endTime,
        });
      }
      if (entries.length === 0) {
        res.status(400).json({ error: "expected keys mon..sun with startTime, endTime" });
        return;
      }
      await prisma.$transaction(
        entries.map((e) =>
          prisma.workScheduleDay.upsert({
            where: { dayId: e.dayId },
            create: e,
            update: { available: e.available, startTime: e.startTime, endTime: e.endTime },
          })
        )
      );
      res.json({ ok: true });
    } catch (e) {
      next(e);
    }
  });

  // --- Retail / catalog products (Product rows with category) ---
  router.get("/products", async (_req, res, next) => {
    try {
      const rows = await prisma.product.findMany({
        orderBy: [{ sortOrder: "asc" }, { brand: "asc" }, { name: "asc" }],
      });
      res.json(
        rows.map((p) => ({
          id: p.id,
          brand: p.brand,
          name: p.name,
          category: p.category,
          priceCents: p.priceCents,
          price: p.priceCents != null ? Math.round(p.priceCents) / 100 : null,
          imageUrl: p.imageUrl,
          sortOrder: p.sortOrder,
          createdAt: p.createdAt.toISOString(),
          updatedAt: p.updatedAt.toISOString(),
        }))
      );
    } catch (e) {
      next(e);
    }
  });

  router.post("/products", async (req, res, next) => {
    try {
      const b = req.body as {
        id?: string;
        brand?: string;
        name?: string;
        category?: string | null;
        price?: number;
        priceCents?: number;
        imageUrl?: string | null;
        sortOrder?: number;
      };
      if (!b.brand?.trim() || !b.name?.trim()) {
        res.status(400).json({ error: "brand and name required" });
        return;
      }
      let priceCents: number | null = null;
      if (typeof b.priceCents === "number") priceCents = Math.round(b.priceCents);
      else if (typeof b.price === "number") priceCents = Math.round(b.price * 100);
      const row = await prisma.product.create({
        data: {
          id: b.id?.trim() || `prd-${Date.now()}`,
          brand: b.brand.trim(),
          name: b.name.trim(),
          category: b.category === undefined ? null : b.category,
          priceCents,
          imageUrl: b.imageUrl ?? null,
          sortOrder: b.sortOrder ?? 0,
        },
      });
      res.status(201).json(row);
    } catch (e) {
      next(e);
    }
  });

  router.put("/products/:id", async (req, res, next) => {
    try {
      const b = req.body as {
        brand?: string;
        name?: string;
        category?: string | null;
        price?: number;
        priceCents?: number;
        imageUrl?: string | null;
        sortOrder?: number;
      };
      const data: Record<string, unknown> = {};
      if (b.brand !== undefined) data.brand = String(b.brand);
      if (b.name !== undefined) data.name = String(b.name);
      if (b.category !== undefined) data.category = b.category;
      if (b.imageUrl !== undefined) data.imageUrl = b.imageUrl;
      if (b.sortOrder !== undefined) data.sortOrder = Number(b.sortOrder);
      if (typeof b.priceCents === "number") data.priceCents = Math.round(b.priceCents);
      else if (typeof b.price === "number") data.priceCents = Math.round(b.price * 100);
      const row = await prisma.product.update({ where: { id: req.params.id }, data });
      res.json(row);
    } catch (e) {
      next(e);
    }
  });

  router.delete("/products/:id", async (req, res, next) => {
    try {
      await prisma.product.delete({ where: { id: req.params.id } });
      res.status(204).end();
    } catch (e) {
      next(e);
    }
  });

  return router;
}
