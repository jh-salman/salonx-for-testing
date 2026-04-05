import fs from "fs";
import path from "path";
import type { PrismaClient, WeekdayKey } from "@prisma/client";

const DATA_DIR = path.join(process.cwd(), "data");

type DayScheduleJson = { available: boolean; startTime: string; endTime: string };
type AppConfigJson = {
  categories: { id: string; name: string }[];
  workSchedule: Record<string, DayScheduleJson>;
  calendarColors: string[];
  teamMembers: { id: string; name: string }[];
};

function readJsonFile<T>(name: string): T {
  const raw = fs.readFileSync(path.join(DATA_DIR, name), "utf8");
  return JSON.parse(raw) as T;
}

export function loadAppConfigFromFiles(): AppConfigJson {
  return {
    categories: readJsonFile("service-categories.json"),
    workSchedule: readJsonFile("work-schedule.json"),
    calendarColors: readJsonFile("calendar-colors.json"),
    teamMembers: readJsonFile("team-members.json"),
  };
}

const WEEKDAYS: WeekdayKey[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

export async function loadAppConfig(prisma: PrismaClient): Promise<AppConfigJson> {
  const n = await prisma.serviceCategory.count();
  if (n === 0) {
    return loadAppConfigFromFiles();
  }

  const [categories, teamMembers, colors, days] = await Promise.all([
    prisma.serviceCategory.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.teamMember.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.calendarColor.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.workScheduleDay.findMany(),
  ]);

  const byDay = new Map(days.map((d) => [d.dayId, d]));
  const workSchedule: Record<string, DayScheduleJson> = {};
  for (const key of WEEKDAYS) {
    const row = byDay.get(key);
    if (row) {
      workSchedule[key] = {
        available: row.available,
        startTime: row.startTime,
        endTime: row.endTime,
      };
    }
  }

  if (Object.keys(workSchedule).length < 7) {
    const fallback = loadAppConfigFromFiles().workSchedule;
    for (const key of WEEKDAYS) {
      if (!workSchedule[key]) {
        workSchedule[key] = fallback[key] ?? {
          available: false,
          startTime: "9:00 AM",
          endTime: "6:00 PM",
        };
      }
    }
  }

  return {
    categories: categories.map((c) => ({ id: c.id, name: c.name })),
    teamMembers: teamMembers.map((t) => ({ id: t.id, name: t.name })),
    calendarColors: colors.map((c) => c.hex),
    workSchedule,
  };
}

export type RetailCatalogRow = {
  id: string;
  category: string;
  brand: string;
  name: string;
  price: number;
  imageUrl?: string;
};

export function loadRetailCatalogFromFile(): RetailCatalogRow[] {
  return readJsonFile<RetailCatalogRow[]>("retail-catalog.json");
}

export async function loadRetailCatalog(prisma: PrismaClient): Promise<RetailCatalogRow[]> {
  const rows = await prisma.product.findMany({
    where: { category: { not: null } },
    orderBy: [{ sortOrder: "asc" }, { brand: "asc" }, { name: "asc" }],
  });
  if (rows.length === 0) {
    return loadRetailCatalogFromFile();
  }
  return rows.map((p) => ({
    id: p.id,
    category: p.category ?? "",
    brand: p.brand,
    name: p.name,
    price: p.priceCents != null ? Math.round(p.priceCents) / 100 : 0,
    imageUrl: p.imageUrl ?? undefined,
  }));
}
