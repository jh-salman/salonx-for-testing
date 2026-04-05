import { Router } from "express";
import { Prisma, PriceType, type PrismaClient, type Service } from "@prisma/client";
import { centsFromDollars, dollarsFromCents } from "../money";

function mapPriceType(s: string | undefined): PriceType {
  if (s === "starts_from") return PriceType.STARTS_FROM;
  if (s === "varies") return PriceType.VARIES;
  return PriceType.FIXED;
}

function mapPriceTypeToApi(pt: PriceType): "fixed" | "starts_from" | "varies" {
  if (pt === PriceType.STARTS_FROM) return "starts_from";
  if (pt === PriceType.VARIES) return "varies";
  return "fixed";
}

function rowToOption(s: Service) {
  return {
    id: s.id,
    name: s.name,
    duration: s.durationMin ?? undefined,
    price: dollarsFromCents(s.priceCents),
    calendarColor: s.calendarColor ?? undefined,
    priceType: mapPriceTypeToApi(s.priceType),
    requireDeposit: s.requireDeposit,
    depositAmount: s.depositCents != null ? dollarsFromCents(s.depositCents) : undefined,
  };
}

type CreateBody = {
  name?: unknown;
  duration?: unknown;
  price?: unknown;
  calendarColor?: unknown;
  priceType?: unknown;
  requireDeposit?: unknown;
  depositAmount?: unknown;
};

function parseCreateBody(body: CreateBody): {
  name: string;
  durationMin: number | null;
  priceCents: number;
  calendarColor: string | null;
  priceType: PriceType;
  requireDeposit: boolean;
  depositCents: number | null;
} {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) {
    throw Object.assign(new Error("name is required"), { status: 400 });
  }
  const duration =
    body.duration === undefined || body.duration === null
      ? null
      : typeof body.duration === "number" && Number.isFinite(body.duration)
        ? Math.round(body.duration)
        : typeof body.duration === "string" && body.duration.trim() !== ""
          ? Math.round(Number(body.duration))
          : NaN;
  if (duration !== null && (Number.isNaN(duration) || duration < 0)) {
    throw Object.assign(new Error("Invalid duration"), { status: 400 });
  }
  const priceNum =
    typeof body.price === "number" && Number.isFinite(body.price)
      ? body.price
      : typeof body.price === "string" && body.price.trim() !== ""
        ? Number(body.price)
        : NaN;
  if (Number.isNaN(priceNum) || priceNum < 0) {
    throw Object.assign(new Error("Invalid price"), { status: 400 });
  }
  const priceCents = centsFromDollars(priceNum);
  const calendarColor =
    body.calendarColor === undefined || body.calendarColor === null
      ? null
      : typeof body.calendarColor === "string"
        ? body.calendarColor.trim() || null
        : null;
  const priceTypeStr =
    typeof body.priceType === "string" ? body.priceType : "fixed";
  const priceType = mapPriceType(priceTypeStr);
  const requireDeposit =
    typeof body.requireDeposit === "boolean" ? body.requireDeposit : false;
  let depositCents: number | null = null;
  if (requireDeposit) {
    const dep =
      typeof body.depositAmount === "number" && Number.isFinite(body.depositAmount)
        ? body.depositAmount
        : typeof body.depositAmount === "string" && body.depositAmount.trim() !== ""
          ? Number(body.depositAmount)
          : NaN;
    if (Number.isNaN(dep) || dep < 0) {
      throw Object.assign(new Error("Invalid depositAmount"), { status: 400 });
    }
    depositCents = centsFromDollars(dep);
  }
  return {
    name,
    durationMin: duration,
    priceCents,
    calendarColor,
    priceType,
    requireDeposit,
    depositCents,
  };
}

export function createSalonServicesRouter(prisma: PrismaClient) {
  const router = Router();

  router.get("/", async (_req, res, next) => {
    try {
      const rows = await prisma.service.findMany({ orderBy: { name: "asc" } });
      res.json(rows.map(rowToOption));
    } catch (e) {
      next(e);
    }
  });

  router.post("/", async (req, res, next) => {
    try {
      const parsed = parseCreateBody(req.body as CreateBody);
      const created = await prisma.service.create({
        data: {
          name: parsed.name,
          durationMin: parsed.durationMin,
          priceCents: parsed.priceCents,
          calendarColor: parsed.calendarColor,
          priceType: parsed.priceType,
          requireDeposit: parsed.requireDeposit,
          depositCents: parsed.depositCents,
        },
      });
      res.status(201).json(rowToOption(created));
    } catch (e) {
      const err = e as Error & { status?: number };
      if (err instanceof Error && err.status === 400) {
        res.status(400).json({ error: err.message });
        return;
      }
      next(e);
    }
  });

  router.patch("/:id", async (req, res, next) => {
    try {
      const body = req.body as CreateBody;
      const data: Prisma.ServiceUpdateInput = {};
      if (body.name !== undefined) {
        const n = typeof body.name === "string" ? body.name.trim() : "";
        if (!n) {
          res.status(400).json({ error: "name cannot be empty" });
          return;
        }
        data.name = n;
      }
      if (body.duration !== undefined) {
        if (body.duration === null) {
          data.durationMin = null;
        } else {
          const d =
            typeof body.duration === "number" && Number.isFinite(body.duration)
              ? Math.round(body.duration)
              : typeof body.duration === "string" && body.duration.trim() !== ""
                ? Math.round(Number(body.duration))
                : NaN;
          if (Number.isNaN(d) || d < 0) {
            res.status(400).json({ error: "Invalid duration" });
            return;
          }
          data.durationMin = d;
        }
      }
      if (body.price !== undefined) {
        const priceNum =
          typeof body.price === "number" && Number.isFinite(body.price)
            ? body.price
            : typeof body.price === "string" && body.price.trim() !== ""
              ? Number(body.price)
              : NaN;
        if (Number.isNaN(priceNum) || priceNum < 0) {
          res.status(400).json({ error: "Invalid price" });
          return;
        }
        data.priceCents = centsFromDollars(priceNum);
      }
      if (body.calendarColor !== undefined) {
        data.calendarColor =
          body.calendarColor === null
            ? null
            : typeof body.calendarColor === "string"
              ? body.calendarColor.trim() || null
              : null;
      }
      if (body.priceType !== undefined) {
        if (typeof body.priceType !== "string") {
          res.status(400).json({ error: "Invalid priceType" });
          return;
        }
        data.priceType = mapPriceType(body.priceType);
      }
      if (body.requireDeposit !== undefined) {
        if (typeof body.requireDeposit !== "boolean") {
          res.status(400).json({ error: "Invalid requireDeposit" });
          return;
        }
        data.requireDeposit = body.requireDeposit;
      }
      if (body.depositAmount !== undefined) {
        if (body.depositAmount === null) {
          data.depositCents = null;
        } else {
          const dep =
            typeof body.depositAmount === "number" &&
            Number.isFinite(body.depositAmount)
              ? body.depositAmount
              : typeof body.depositAmount === "string" &&
                  body.depositAmount.trim() !== ""
                ? Number(body.depositAmount)
                : NaN;
          if (Number.isNaN(dep) || dep < 0) {
            res.status(400).json({ error: "Invalid depositAmount" });
            return;
          }
          data.depositCents = centsFromDollars(dep);
        }
      }
      if (Object.keys(data).length === 0) {
        res.status(400).json({ error: "Nothing to update" });
        return;
      }
      const updated = await prisma.service.update({
        where: { id: req.params.id },
        data,
      });
      res.json(rowToOption(updated));
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") {
        res.status(404).json({ error: "Service not found" });
        return;
      }
      next(e);
    }
  });

  router.delete("/:id", async (req, res, next) => {
    try {
      await prisma.service.delete({ where: { id: req.params.id } });
      res.status(204).send();
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") {
        res.status(404).json({ error: "Service not found" });
        return;
      }
      next(e);
    }
  });

  return router;
}
