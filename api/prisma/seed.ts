import fs from "fs";
import path from "path";
import { AppointmentStatus, PrismaClient, PriceType, type WeekdayKey } from "@prisma/client";

const prisma = new PrismaClient();

const DATA_DIR = path.join(process.cwd(), "data");
const WEEKDAYS: WeekdayKey[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

function todayAt(hour: number, minute = 0): Date {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return d;
}

function cents(n: number): number {
  return Math.round(n * 100);
}

function minutesBetween(start: Date, end: Date): number {
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / (1000 * 60)));
}

async function main() {
  const APT_1_START = todayAt(9, 0);
  const APT_1_END = todayAt(11, 0);
  const APT_2_START = todayAt(11, 20);
  const APT_2_END = todayAt(12, 5);
  const APT_3_START = todayAt(12, 15);
  const APT_3_END = todayAt(13, 35);
  const APT_4_START = todayAt(14, 0);
  const APT_4_END = todayAt(16, 0);

  await prisma.$transaction(async (tx) => {
    await tx.checkout.deleteMany();
    await tx.appointmentNextVisitPlan.deleteMany();
    await tx.appointmentEnhancement.deleteMany();
    await tx.appointmentProductRecommendation.deleteMany();
    await tx.appointmentProductUsed.deleteMany();
    await tx.appointmentService.deleteMany();
    await tx.appointmentConsultation.deleteMany();
    await tx.appointment.deleteMany();
    await tx.clientNote.deleteMany();
    await tx.client.deleteMany();
    await tx.service.deleteMany();
    await tx.product.deleteMany();

    await tx.workScheduleDay.deleteMany();
    await tx.calendarColor.deleteMany();
    await tx.teamMember.deleteMany();
    await tx.serviceCategory.deleteMany();

    const categories = JSON.parse(
      fs.readFileSync(path.join(DATA_DIR, "service-categories.json"), "utf8")
    ) as { id: string; name: string }[];
    await tx.serviceCategory.createMany({
      data: categories.map((c, i) => ({ id: c.id, name: c.name, sortOrder: i })),
    });

    const teamMembers = JSON.parse(
      fs.readFileSync(path.join(DATA_DIR, "team-members.json"), "utf8")
    ) as { id: string; name: string }[];
    await tx.teamMember.createMany({
      data: teamMembers.map((t, i) => ({ id: t.id, name: t.name, sortOrder: i })),
    });

    const palette = JSON.parse(
      fs.readFileSync(path.join(DATA_DIR, "calendar-colors.json"), "utf8")
    ) as string[];
    await tx.calendarColor.createMany({
      data: palette.map((hex, i) => ({ hex, sortOrder: i })),
    });

    const workSchedule = JSON.parse(
      fs.readFileSync(path.join(DATA_DIR, "work-schedule.json"), "utf8")
    ) as Record<string, { available: boolean; startTime: string; endTime: string }>;
    await tx.workScheduleDay.createMany({
      data: WEEKDAYS.map((dayId) => {
        const row = workSchedule[dayId];
        return {
          dayId,
          available: row.available,
          startTime: row.startTime,
          endTime: row.endTime,
        };
      }),
    });

    await tx.client.createMany({
      data: [
        {
          id: "client-jon-klein",
          fullName: "Jon Klein",
          phone: "541-556-6923",
          photoUrl: null,
          notes: "Prefers soft, lived-in tone.",
        },
        {
          id: "client-mia-chen",
          fullName: "Mia Chen",
          phone: "415-203-8891",
          photoUrl: null,
          notes: "Sensitive scalp. Prefers fragrance-light products.",
        },
        {
          id: "client-aisha-rahman",
          fullName: "Aisha Rahman",
          phone: "212-555-0148",
          photoUrl: null,
          notes: "Low-maintenance shape between visits.",
        },
        {
          id: "client-carlos-vega",
          fullName: "Carlos Vega",
          phone: "305-555-0199",
          photoUrl: null,
          notes: "Dryness around hairline.",
        },
      ],
    });

    await tx.service.createMany({
      data: [
        {
          id: "svc-balayage",
          name: "Balayage",
          description: null,
          durationMin: 120,
          priceCents: cents(150),
          priceType: PriceType.FIXED,
          calendarColor: "#FF18EC",
          requireDeposit: false,
          depositCents: null,
        },
        {
          id: "svc-toner",
          name: "Toner Application",
          description: null,
          durationMin: 45,
          priceCents: cents(60),
          priceType: PriceType.FIXED,
          calendarColor: "#25AFFF",
          requireDeposit: false,
          depositCents: null,
        },
        {
          id: "svc-haircut",
          name: "Haircut",
          description: null,
          durationMin: 30,
          priceCents: cents(75),
          priceType: PriceType.FIXED,
          calendarColor: "#FF7701",
          requireDeposit: false,
          depositCents: null,
        },
        {
          id: "svc-conditioning",
          name: "Deep Conditioning Treatment",
          description: null,
          durationMin: 60,
          priceCents: cents(50),
          priceType: PriceType.FIXED,
          calendarColor: "#FF18EC",
          requireDeposit: false,
          depositCents: null,
        },
      ],
    });

    const retailCatalog = JSON.parse(
      fs.readFileSync(path.join(DATA_DIR, "retail-catalog.json"), "utf8")
    ) as Array<{
      id: string;
      category: string;
      brand: string;
      name: string;
      price: number;
      imageUrl?: string;
    }>;

    await tx.product.createMany({
      data: [
        {
          id: "prd-rusk-colorx-conditioner",
          brand: "Rusk",
          name: "COLORx Conditioner",
          priceCents: cents(25),
          imageUrl: null,
          category: null,
          sortOrder: 0,
        },
        {
          id: "prd-rusk-vhab-shampoo",
          brand: "Rusk",
          name: "VHAB Shampoo",
          priceCents: cents(30),
          imageUrl: null,
          category: null,
          sortOrder: 0,
        },
        ...retailCatalog.map((r, i) => ({
          id: r.id,
          brand: r.brand,
          name: r.name,
          category: r.category,
          sortOrder: i,
          priceCents: Math.round(r.price * 100),
          imageUrl: r.imageUrl ?? null,
        })),
      ],
    });

    await tx.appointment.create({
      data: {
        id: "apt-1",
        clientId: "client-jon-klein",
        startAt: APT_1_START,
        endAt: APT_1_END,
        status: AppointmentStatus.BOOKED,
        seriesId: null,
        color: "#FF18EC",
        isParked: false,
        bookingNotes: "Soft tone + hydration",
        consultation: {
          create: {
            techniqueNotes: [
              "Soft tone + hydration",
              "Redken Shades EQ 7N, 7WB. No lift developer.",
              "Next time: use more 7N",
              "",
              "A Kool dude!!! Sister in law is pregnant and expecting twins. They just started rebuilding the cabin. Jennifer is going to FSU",
            ],
            personalNotes:
              "Loves a soft, lived-in tone. Wants to keep brightness without drying out.",
            durationMin: minutesBetween(APT_1_START, APT_1_END),
          },
        },
        services: {
          create: [
            {
              id: "apt-svc-1",
              serviceId: "svc-balayage",
              nameSnapshot: "Balayage",
              priceCentsSnapshot: cents(150),
              completed: true,
              orderIndex: 0,
            },
            {
              id: "apt-svc-2",
              serviceId: "svc-toner",
              nameSnapshot: "Toner Application",
              priceCentsSnapshot: cents(60),
              completed: true,
              orderIndex: 1,
            },
          ],
        },
        productsUsed: {
          create: [
            {
              id: "apt-prd-used-1",
              productId: "prd-rusk-colorx-conditioner",
              brandSnapshot: "Rusk",
              nameSnapshot: "COLORx Conditioner",
              priceCentsSnapshot: cents(25),
            },
          ],
        },
        productRecommendations: {
          create: [
            {
              id: "apt-prd-rec-1",
              productId: "prd-rusk-vhab-shampoo",
              brandSnapshot: "Rusk",
              nameSnapshot: "VHAB Shampoo",
              priceCentsSnapshot: cents(30),
              reason: "To maintain results",
            },
          ],
        },
        enhancement: {
          create: {
            title: "Enhance result",
            suggestion: "Optional: Add moisture boost for softness",
            serviceNameSnapshot: "Deep Conditioning Treatment",
            priceCents: cents(50),
            accepted: null,
          },
        },
        nextVisitPlan: {
          create: {
            suggestedDate: null,
            suggestedAfterWeeks: 5,
            suggestedServiceNameSnapshot: "Balayage",
            note: null,
          },
        },
      },
    });

    await tx.appointment.create({
      data: {
        id: "apt-2",
        clientId: "client-mia-chen",
        startAt: APT_2_START,
        endAt: APT_2_END,
        status: AppointmentStatus.BOOKED,
        seriesId: null,
        color: "#25AFFF",
        isParked: false,
        bookingNotes: "Keep shine and softness. Avoid brass.",
        consultation: {
          create: {
            techniqueNotes: ["Bright refresh + gloss", "Gloss: neutral beige.", "Avoid brass; keep shine."],
            personalNotes: "Sensitive scalp. Prefers fragrance-light products.",
            durationMin: minutesBetween(APT_2_START, APT_2_END),
          },
        },
        services: {
          create: [
            {
              id: "apt-svc-3",
              serviceId: "svc-toner",
              nameSnapshot: "Toner Application",
              priceCentsSnapshot: cents(60),
              completed: true,
              orderIndex: 0,
            },
          ],
        },
      },
    });

    await tx.appointment.create({
      data: {
        id: "apt-3",
        clientId: "client-aisha-rahman",
        startAt: APT_3_START,
        endAt: APT_3_END,
        status: AppointmentStatus.BOOKED,
        seriesId: null,
        color: "#FF7701",
        isParked: false,
        bookingNotes: "Light layers, keep length.",
        consultation: {
          create: {
            techniqueNotes: ["Clean shape + face frame", "Light layers. Keep length.", "Soft curtain framing."],
            personalNotes: "Wants low-maintenance shape between visits.",
            durationMin: minutesBetween(APT_3_START, APT_3_END),
          },
        },
        services: {
          create: [
            {
              id: "apt-svc-4",
              serviceId: "svc-haircut",
              nameSnapshot: "Haircut",
              priceCentsSnapshot: cents(75),
              completed: true,
              orderIndex: 0,
            },
          ],
        },
      },
    });

    await tx.appointment.create({
      data: {
        id: "apt-4",
        clientId: "client-carlos-vega",
        startAt: APT_4_START,
        endAt: APT_4_END,
        status: AppointmentStatus.BOOKED,
        seriesId: null,
        color: "#FF18EC",
        isParked: false,
        bookingNotes: "Focus on hydration and scalp comfort.",
        consultation: {
          create: {
            techniqueNotes: ["Repair + smooth finish", "Hydration focus; scalp comfort."],
            personalNotes: "Dryness around hairline. Prefers cooler water rinses.",
            durationMin: minutesBetween(APT_4_START, APT_4_END),
          },
        },
        services: {
          create: [
            {
              id: "apt-svc-5",
              serviceId: "svc-conditioning",
              nameSnapshot: "Deep Conditioning Treatment",
              priceCentsSnapshot: cents(50),
              completed: true,
              orderIndex: 0,
            },
          ],
        },
      },
    });
  });

  console.log("Seed completed.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
