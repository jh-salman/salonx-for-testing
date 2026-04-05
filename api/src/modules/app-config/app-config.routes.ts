import { Router } from "express";
import type { PrismaClient } from "@prisma/client";
import { loadAppConfig } from "./app-config.service";

export function createAppConfigRouter(prisma: PrismaClient) {
  const router = Router();

  router.get("/", async (_req, res, next) => {
    try {
      const payload = await loadAppConfig(prisma);
      res.json(payload);
    } catch (e) {
      next(e);
    }
  });

  return router;
}
