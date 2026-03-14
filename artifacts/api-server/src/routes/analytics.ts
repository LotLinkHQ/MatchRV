import { Router, type IRouter } from "express";
import { db, analyticsEventsTable } from "@workspace/db";
import { sql, eq, gte, and, desc } from "drizzle-orm";

const router: IRouter = Router();

const VALID_EVENT_TYPES = ["page_view", "listing_view", "search", "tow_check", "outfitter_session"];

router.post("/analytics/event", async (req, res) => {
  try {
    const { eventType, sessionId, listingId, dealerId, metadata } = req.body;
    if (!eventType || !VALID_EVENT_TYPES.includes(eventType)) {
      return void res.status(400).json({ message: "Invalid eventType" });
    }

    await db.insert(analyticsEventsTable).values({
      eventType,
      sessionId: sessionId ?? null,
      listingId: listingId ?? null,
      dealerId: dealerId ?? null,
      metadata: metadata ?? {},
    });

    res.json({ ok: true });
  } catch (err) {
    console.error("Analytics event error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

function adminAuth(req: any, res: any, next: any) {
  const key = req.headers["x-admin-key"];
  if (!process.env.ADMIN_KEY || key !== process.env.ADMIN_KEY) {
    return void res.status(401).json({ message: "Unauthorized" });
  }
  next();
}

router.get("/admin/analytics/summary", adminAuth, async (req, res) => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const since = new Date(Date.now() - days * 86400000);

    const [
      totalEvents,
      listingViews,
      searches,
      outfitterSessions,
      towChecks,
      pageViews,
    ] = await Promise.all([
      db.select({ count: sql<number>`count(*)` })
        .from(analyticsEventsTable)
        .where(gte(analyticsEventsTable.createdAt, since)),
      db.select({ count: sql<number>`count(*)` })
        .from(analyticsEventsTable)
        .where(and(eq(analyticsEventsTable.eventType, "listing_view"), gte(analyticsEventsTable.createdAt, since))),
      db.select({ count: sql<number>`count(*)` })
        .from(analyticsEventsTable)
        .where(and(eq(analyticsEventsTable.eventType, "search"), gte(analyticsEventsTable.createdAt, since))),
      db.select({ count: sql<number>`count(*)` })
        .from(analyticsEventsTable)
        .where(and(eq(analyticsEventsTable.eventType, "outfitter_session"), gte(analyticsEventsTable.createdAt, since))),
      db.select({ count: sql<number>`count(*)` })
        .from(analyticsEventsTable)
        .where(and(eq(analyticsEventsTable.eventType, "tow_check"), gte(analyticsEventsTable.createdAt, since))),
      db.select({ count: sql<number>`count(*)` })
        .from(analyticsEventsTable)
        .where(and(eq(analyticsEventsTable.eventType, "page_view"), gte(analyticsEventsTable.createdAt, since))),
    ]);

    res.json({
      totalEvents: Number(totalEvents[0]?.count ?? 0),
      listingViews: Number(listingViews[0]?.count ?? 0),
      searches: Number(searches[0]?.count ?? 0),
      outfitterSessions: Number(outfitterSessions[0]?.count ?? 0),
      towChecks: Number(towChecks[0]?.count ?? 0),
      pageViews: Number(pageViews[0]?.count ?? 0),
      days,
    });
  } catch (err) {
    console.error("Admin summary error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/admin/analytics/dealer-views", adminAuth, async (req, res) => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const since = new Date(Date.now() - days * 86400000);

    const rows = await db.execute(sql`
      SELECT 
        ae.dealer_id,
        ae.metadata->>'dealerName' as dealer_name,
        COUNT(*) as view_count,
        COUNT(DISTINCT ae.session_id) as unique_visitors
      FROM analytics_events ae
      WHERE ae.event_type = 'listing_view'
        AND ae.created_at >= ${since}
        AND ae.dealer_id IS NOT NULL
      GROUP BY ae.dealer_id, ae.metadata->>'dealerName'
      ORDER BY view_count DESC
      LIMIT 25
    `);

    res.json({ dealers: rows.rows });
  } catch (err) {
    console.error("Dealer views error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/admin/analytics/top-listings", adminAuth, async (req, res) => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const since = new Date(Date.now() - days * 86400000);

    const rows = await db.execute(sql`
      SELECT 
        ae.listing_id,
        ae.metadata->>'title' as listing_title,
        ae.metadata->>'dealerName' as dealer_name,
        COUNT(*) as view_count,
        COUNT(DISTINCT ae.session_id) as unique_visitors
      FROM analytics_events ae
      WHERE ae.event_type = 'listing_view'
        AND ae.created_at >= ${since}
        AND ae.listing_id IS NOT NULL
      GROUP BY ae.listing_id, ae.metadata->>'title', ae.metadata->>'dealerName'
      ORDER BY view_count DESC
      LIMIT 25
    `);

    res.json({ listings: rows.rows });
  } catch (err) {
    console.error("Top listings error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/admin/analytics/search-trends", adminAuth, async (req, res) => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const since = new Date(Date.now() - days * 86400000);

    const [typeRows, stateRows, budgetRows] = await Promise.all([
      db.execute(sql`
        SELECT ae.metadata->>'type' as rv_type, COUNT(*) as count
        FROM analytics_events ae
        WHERE ae.event_type = 'search'
          AND ae.created_at >= ${since}
          AND ae.metadata->>'type' IS NOT NULL
          AND ae.metadata->>'type' != ''
        GROUP BY ae.metadata->>'type'
        ORDER BY count DESC
      `),
      db.execute(sql`
        SELECT ae.metadata->>'state' as state, COUNT(*) as count
        FROM analytics_events ae
        WHERE ae.event_type = 'search'
          AND ae.created_at >= ${since}
          AND ae.metadata->>'state' IS NOT NULL
          AND ae.metadata->>'state' != ''
        GROUP BY ae.metadata->>'state'
        ORDER BY count DESC
      `),
      db.execute(sql`
        SELECT ae.metadata->>'maxPrice' as max_price, COUNT(*) as count
        FROM analytics_events ae
        WHERE ae.event_type = 'search'
          AND ae.created_at >= ${since}
          AND ae.metadata->>'maxPrice' IS NOT NULL
        GROUP BY ae.metadata->>'maxPrice'
        ORDER BY count DESC
      `),
    ]);

    res.json({
      types: typeRows.rows,
      states: stateRows.rows,
      budgets: budgetRows.rows,
    });
  } catch (err) {
    console.error("Search trends error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/admin/analytics/tow-vehicles", adminAuth, async (req, res) => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const since = new Date(Date.now() - days * 86400000);

    const rows = await db.execute(sql`
      SELECT 
        ae.metadata->>'vehicleMake' as make,
        ae.metadata->>'vehicleModel' as model,
        COUNT(*) as count
      FROM analytics_events ae
      WHERE ae.event_type = 'tow_check'
        AND ae.created_at >= ${since}
      GROUP BY ae.metadata->>'vehicleMake', ae.metadata->>'vehicleModel'
      ORDER BY count DESC
      LIMIT 15
    `);

    res.json({ vehicles: rows.rows });
  } catch (err) {
    console.error("Tow vehicles error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/admin/analytics/outfitter-insights", adminAuth, async (req, res) => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const since = new Date(Date.now() - days * 86400000);

    const [typeRows, budgetRows, useCaseRows] = await Promise.all([
      db.execute(sql`
        SELECT ae.metadata->>'rvType' as rv_type, COUNT(*) as count
        FROM analytics_events ae
        WHERE ae.event_type = 'outfitter_session'
          AND ae.created_at >= ${since}
          AND ae.metadata->>'rvType' IS NOT NULL
        GROUP BY ae.metadata->>'rvType'
        ORDER BY count DESC
      `),
      db.execute(sql`
        SELECT ae.metadata->>'maxBudget' as budget, COUNT(*) as count
        FROM analytics_events ae
        WHERE ae.event_type = 'outfitter_session'
          AND ae.created_at >= ${since}
          AND ae.metadata->>'maxBudget' IS NOT NULL
        GROUP BY ae.metadata->>'maxBudget'
        ORDER BY count DESC
      `),
      db.execute(sql`
        SELECT ae.metadata->>'useCase' as use_case, COUNT(*) as count
        FROM analytics_events ae
        WHERE ae.event_type = 'outfitter_session'
          AND ae.created_at >= ${since}
          AND ae.metadata->>'useCase' IS NOT NULL
        GROUP BY ae.metadata->>'useCase'
        ORDER BY count DESC
      `),
    ]);

    res.json({
      rvTypes: typeRows.rows,
      budgets: budgetRows.rows,
      useCases: useCaseRows.rows,
    });
  } catch (err) {
    console.error("Outfitter insights error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/admin/analytics/timeline", adminAuth, async (req, res) => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const since = new Date(Date.now() - days * 86400000);

    const rows = await db.execute(sql`
      SELECT 
        DATE(ae.created_at) as date,
        ae.event_type,
        COUNT(*) as count
      FROM analytics_events ae
      WHERE ae.created_at >= ${since}
      GROUP BY DATE(ae.created_at), ae.event_type
      ORDER BY date ASC
    `);

    res.json({ timeline: rows.rows });
  } catch (err) {
    console.error("Timeline error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
