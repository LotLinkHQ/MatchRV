import { Router, type Request, type Response } from "express";
import { eq, and, asc, ilike, or, gte, lte, sql } from "drizzle-orm";
import {
  db,
  campgroundsTable,
  tripsTable,
  tripStopsTable,
} from "@workspace/db";

const router = Router();

function requireAuth(req: Request, res: Response): string | null {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  return req.user!.id;
}

router.get("/campgrounds", async (req: Request, res: Response) => {
  try {
    const { state, hookup_type, max_rv_length, q, limit = "60" } = req.query as Record<string, string>;
    const conditions: ReturnType<typeof eq>[] = [];

    if (state) conditions.push(eq(campgroundsTable.state, state.toUpperCase()));
    if (hookup_type) conditions.push(eq(campgroundsTable.hookupType, hookup_type));
    if (max_rv_length) {
      const len = parseInt(max_rv_length, 10);
      if (!isNaN(len)) {
        conditions.push(
          or(
            sql`${campgroundsTable.maxRvLength} IS NULL`,
            gte(campgroundsTable.maxRvLength, len)
          ) as ReturnType<typeof eq>
        );
      }
    }
    if (q) {
      conditions.push(
        or(
          ilike(campgroundsTable.name, `%${q}%`),
          ilike(campgroundsTable.city, `%${q}%`),
          ilike(campgroundsTable.description, `%${q}%`)
        ) as ReturnType<typeof eq>
      );
    }

    const rows = await db
      .select()
      .from(campgroundsTable)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(asc(campgroundsTable.state), asc(campgroundsTable.name))
      .limit(Math.min(parseInt(limit, 10) || 60, 200));

    res.json({ campgrounds: rows });
  } catch {
    res.status(500).json({ error: "Failed to load campgrounds" });
  }
});

router.get("/campgrounds/:id", async (req: Request, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) { res.status(400).json({ error: "Invalid campground ID" }); return; }
  try {
    const [cg] = await db.select().from(campgroundsTable).where(eq(campgroundsTable.id, id));
    if (!cg) { res.status(404).json({ error: "Campground not found" }); return; }
    res.json({ campground: cg });
  } catch {
    res.status(500).json({ error: "Failed to load campground" });
  }
});

router.get("/user/trips", async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  try {
    const trips = await db
      .select()
      .from(tripsTable)
      .where(eq(tripsTable.userId, userId))
      .orderBy(asc(tripsTable.startDate), asc(tripsTable.createdAt));

    const tripIds = trips.map((t) => t.id);
    const stops = tripIds.length
      ? await db
          .select({ tripId: tripStopsTable.tripId, count: sql<number>`count(*)::int` })
          .from(tripStopsTable)
          .where(sql`${tripStopsTable.tripId} = ANY(${sql.raw(`ARRAY[${tripIds.join(",")}]`)})`)
          .groupBy(tripStopsTable.tripId)
      : [];

    const stopCountMap: Record<number, number> = {};
    stops.forEach((s) => { stopCountMap[s.tripId] = s.count; });

    res.json({ trips: trips.map((t) => ({ ...t, stopCount: stopCountMap[t.id] || 0 })) });
  } catch {
    res.status(500).json({ error: "Failed to load trips" });
  }
});

router.post("/user/trips", async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const { name, startDate, endDate, notes } = req.body;
  if (!name || typeof name !== "string" || name.trim().length === 0) {
    res.status(400).json({ error: "Trip name is required" }); return;
  }
  try {
    const [trip] = await db
      .insert(tripsTable)
      .values({ userId, name: name.trim(), startDate: startDate || null, endDate: endDate || null, notes: notes || null })
      .returning();
    res.json({ trip });
  } catch {
    res.status(500).json({ error: "Failed to create trip" });
  }
});

router.get("/user/trips/:id", async (req: Request, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) { res.status(400).json({ error: "Invalid trip ID" }); return; }
  try {
    const [trip] = await db.select().from(tripsTable).where(eq(tripsTable.id, id));
    if (!trip) { res.status(404).json({ error: "Trip not found" }); return; }

    if (req.isAuthenticated() && req.user!.id !== trip.userId) {
      res.status(403).json({ error: "Forbidden" }); return;
    }

    const stops = await db
      .select({
        id: tripStopsTable.id,
        tripId: tripStopsTable.tripId,
        stopOrder: tripStopsTable.stopOrder,
        arrivalDate: tripStopsTable.arrivalDate,
        departureDate: tripStopsTable.departureDate,
        nights: tripStopsTable.nights,
        notes: tripStopsTable.notes,
        campground: campgroundsTable,
      })
      .from(tripStopsTable)
      .innerJoin(campgroundsTable, eq(tripStopsTable.campgroundId, campgroundsTable.id))
      .where(eq(tripStopsTable.tripId, id))
      .orderBy(asc(tripStopsTable.stopOrder));

    res.json({ trip, stops });
  } catch {
    res.status(500).json({ error: "Failed to load trip" });
  }
});

router.put("/user/trips/:id", async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) { res.status(400).json({ error: "Invalid trip ID" }); return; }
  const { name, startDate, endDate, notes, status } = req.body;
  try {
    const [existing] = await db.select().from(tripsTable).where(and(eq(tripsTable.id, id), eq(tripsTable.userId, userId)));
    if (!existing) { res.status(404).json({ error: "Trip not found" }); return; }
    const updates: Partial<typeof existing> = { updatedAt: new Date() };
    if (name && typeof name === "string") updates.name = name.trim();
    if (startDate !== undefined) updates.startDate = startDate || null;
    if (endDate !== undefined) updates.endDate = endDate || null;
    if (notes !== undefined) updates.notes = notes || null;
    if (status && ["planning", "active", "completed"].includes(status)) updates.status = status;
    const [updated] = await db.update(tripsTable).set(updates).where(eq(tripsTable.id, id)).returning();
    res.json({ trip: updated });
  } catch {
    res.status(500).json({ error: "Failed to update trip" });
  }
});

router.delete("/user/trips/:id", async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) { res.status(400).json({ error: "Invalid trip ID" }); return; }
  try {
    await db.delete(tripsTable).where(and(eq(tripsTable.id, id), eq(tripsTable.userId, userId)));
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Failed to delete trip" });
  }
});

router.post("/user/trips/:id/stops", async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const tripId = parseInt(req.params.id, 10);
  if (isNaN(tripId) || tripId <= 0) { res.status(400).json({ error: "Invalid trip ID" }); return; }
  const { campgroundId, arrivalDate, departureDate, nights, notes } = req.body;
  if (!campgroundId || typeof campgroundId !== "number") {
    res.status(400).json({ error: "campgroundId is required" }); return;
  }
  try {
    const [trip] = await db.select().from(tripsTable).where(and(eq(tripsTable.id, tripId), eq(tripsTable.userId, userId)));
    if (!trip) { res.status(404).json({ error: "Trip not found" }); return; }

    const existingStops = await db.select({ order: tripStopsTable.stopOrder }).from(tripStopsTable).where(eq(tripStopsTable.tripId, tripId));
    const nextOrder = existingStops.length > 0 ? Math.max(...existingStops.map((s) => s.order)) + 1 : 0;

    const [stop] = await db
      .insert(tripStopsTable)
      .values({
        tripId,
        campgroundId,
        stopOrder: nextOrder,
        arrivalDate: arrivalDate || null,
        departureDate: departureDate || null,
        nights: nights || null,
        notes: notes || null,
      })
      .returning();

    const [campground] = await db.select().from(campgroundsTable).where(eq(campgroundsTable.id, campgroundId));
    res.json({ stop: { ...stop, campground } });
  } catch {
    res.status(500).json({ error: "Failed to add stop" });
  }
});

router.put("/user/trips/:id/stops/:stopId", async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const tripId = parseInt(req.params.id, 10);
  const stopId = parseInt(req.params.stopId, 10);
  if (isNaN(tripId) || isNaN(stopId)) { res.status(400).json({ error: "Invalid IDs" }); return; }
  const { arrivalDate, departureDate, nights, notes, stopOrder } = req.body;
  try {
    const [trip] = await db.select().from(tripsTable).where(and(eq(tripsTable.id, tripId), eq(tripsTable.userId, userId)));
    if (!trip) { res.status(404).json({ error: "Trip not found" }); return; }
    const updates: Record<string, unknown> = {};
    if (arrivalDate !== undefined) updates.arrivalDate = arrivalDate || null;
    if (departureDate !== undefined) updates.departureDate = departureDate || null;
    if (nights !== undefined) updates.nights = nights || null;
    if (notes !== undefined) updates.notes = notes || null;
    if (typeof stopOrder === "number") updates.stopOrder = stopOrder;
    const [updated] = await db.update(tripStopsTable).set(updates).where(and(eq(tripStopsTable.id, stopId), eq(tripStopsTable.tripId, tripId))).returning();
    res.json({ stop: updated });
  } catch {
    res.status(500).json({ error: "Failed to update stop" });
  }
});

router.delete("/user/trips/:id/stops/:stopId", async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const tripId = parseInt(req.params.id, 10);
  const stopId = parseInt(req.params.stopId, 10);
  if (isNaN(tripId) || isNaN(stopId)) { res.status(400).json({ error: "Invalid IDs" }); return; }
  try {
    const [trip] = await db.select().from(tripsTable).where(and(eq(tripsTable.id, tripId), eq(tripsTable.userId, userId)));
    if (!trip) { res.status(404).json({ error: "Trip not found" }); return; }
    await db.delete(tripStopsTable).where(and(eq(tripStopsTable.id, stopId), eq(tripStopsTable.tripId, tripId)));
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Failed to remove stop" });
  }
});

export default router;
