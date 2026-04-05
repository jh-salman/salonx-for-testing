import { Router } from "express";
import type { PrismaClient } from "@prisma/client";

export function createProductsRouter(prisma: PrismaClient) {
  const router = Router();

  router.get("/", async (_req, res, next) => {
    try {
      const rows = await prisma.product.findMany({ orderBy: [{ brand: "asc" }, { name: "asc" }] });
      res.json(
        rows.map((p) => ({
          id: p.id,
          brand: p.brand,
          name: p.name,
          priceCents: p.priceCents,
          imageUrl: p.imageUrl,
          category: p.category,
          sortOrder: p.sortOrder,
          createdAt: p.createdAt.toISOString(),
          updatedAt: p.updatedAt.toISOString(),
        }))
      );
    } catch (e) {
      next(e);
    }
  });

  return router;
}
