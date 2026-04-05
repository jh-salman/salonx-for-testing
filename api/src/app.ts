import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import { prisma } from "./lib/prisma";
import { createCalendarRouter } from "./modules/calendar/calendar.routes";
import { createClientsRouter } from "./modules/clients/clients.routes";
import { createHealthRouter } from "./modules/health/health.routes";
import { createProductsRouter } from "./modules/products/products.routes";
import { createRetailCatalogRouter } from "./modules/retail/retail.routes";
import { createSalonServicesRouter } from "./modules/salon-services/salon-services.routes";
import { createAppConfigRouter } from "./modules/app-config/app-config.routes";
import { createAdminRouter } from "./modules/admin/admin.routes";
import { createUploadsRouter } from "./modules/uploads/uploads.routes";

export function createApp() {
  const app = express();

  app.use(cors({ origin: true }));
  app.use(express.json());

  app.use("/health", createHealthRouter());
  app.use("/api/app-config", createAppConfigRouter(prisma));
  app.use("/api/clients", createClientsRouter(prisma));
  app.use("/api/calendar", createCalendarRouter(prisma));
  app.use("/api/services", createSalonServicesRouter(prisma));
  app.use("/api/products", createProductsRouter(prisma));
  app.use("/api/retail-catalog", createRetailCatalogRouter(prisma));
  app.use("/api/admin", createAdminRouter(prisma));
  app.use("/api/uploads", createUploadsRouter());

  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  };
  app.use(onError);

  return app;
}

/** Single instance; default export is required when Vercel treats `src/app` as the serverless entry. */
const app = createApp();
export default app;
