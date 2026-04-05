import { Router } from "express";
import type { PrismaClient } from "@prisma/client";
import { loadRetailCatalog } from "../app-config/app-config.service";

export function createRetailCatalogRouter(prisma: PrismaClient) {
  const router = Router();

  router.get("/", async (_req, res, next) => {
    try {
      const rows = await loadRetailCatalog(prisma);
      res.json(rows);
    } catch (e) {
      next(e);
    }
  });

  return router;
}
