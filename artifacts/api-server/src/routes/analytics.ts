import { Router, type IRouter } from "express";
import { db, analyticsEventsTable } from "@workspace/db";
import { sql, eq, gte, and, desc } from "drizzle-orm";
import type { Request, Response, NextFunction } from "express";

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

function adminAuth(req: Request, res: Response, next: NextFunction) {
  const key = req.headers["x-admin-key"];
  if (!process.env.ADMIN_KEY || key !== process.env.ADMIN_KEY) {
    return void res.status(401).json({ message: "Unauthorized" });
  }
  next();
}

function parseDays(raw: string | undefined): number {
  const d = parseInt(raw as string);
  return isNaN(d) ? 30 : d;
}

function getSince(days: number): Date | null {
  if (days === 0) return null;
  return new Date(Date.now() - days * 86400000);
}

function sinceCondition(since: Date | null) {
  return since ? gte(analyticsEventsTable.createdAt, since) : undefined;
}

router.get("/admin/analytics/summary", adminAuth, async (req, res) => {
  try {
    const days = parseDays(req.query.days as string);
    const since = getSince(days);
    const cond = sinceCondition(since);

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
        .where(cond),
      db.select({ count: sql<number>`count(*)` })
        .from(analyticsEventsTable)
        .where(cond ? and(eq(analyticsEventsTable.eventType, "listing_view"), cond) : eq(analyticsEventsTable.eventType, "listing_view")),
      db.select({ count: sql<number>`count(*)` })
        .from(analyticsEventsTable)
        .where(cond ? and(eq(analyticsEventsTable.eventType, "search"), cond) : eq(analyticsEventsTable.eventType, "search")),
      db.select({ count: sql<number>`count(DISTINCT session_id)` })
        .from(analyticsEventsTable)
        .where(cond ? and(eq(analyticsEventsTable.eventType, "outfitter_session"), cond) : eq(analyticsEventsTable.eventType, "outfitter_session")),
      db.select({ count: sql<number>`count(*)` })
        .from(analyticsEventsTable)
        .where(cond ? and(eq(analyticsEventsTable.eventType, "tow_check"), cond) : eq(analyticsEventsTable.eventType, "tow_check")),
      db.select({ count: sql<number>`count(*)` })
        .from(analyticsEventsTable)
        .where(cond ? and(eq(analyticsEventsTable.eventType, "page_view"), cond) : eq(analyticsEventsTable.eventType, "page_view")),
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
    const days = parseDays(req.query.days as string);
    const since = getSince(days);
    const sinceClause = since ? sql`AND ae.created_at >= ${since}` : sql``;

    const rows = await db.execute(sql`
      SELECT 
        ae.dealer_id,
        ae.metadata->>'dealerName' as dealer_name,
        COUNT(*) as view_count,
        COUNT(DISTINCT ae.session_id) as unique_visitors
      FROM analytics_events ae
      WHERE ae.event_type = 'listing_view'
        ${sinceClause}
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
    const days = parseDays(req.query.days as string);
    const since = getSince(days);
    const sinceClause = since ? sql`AND ae.created_at >= ${since}` : sql``;

    const rows = await db.execute(sql`
      SELECT 
        ae.listing_id,
        ae.metadata->>'title' as listing_title,
        ae.metadata->>'dealerName' as dealer_name,
        COUNT(*) as view_count,
        COUNT(DISTINCT ae.session_id) as unique_visitors
      FROM analytics_events ae
      WHERE ae.event_type = 'listing_view'
        ${sinceClause}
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
    const days = parseDays(req.query.days as string);
    const since = getSince(days);
    const sinceClause = since ? sql`AND ae.created_at >= ${since}` : sql``;

    const [typeRows, stateRows] = await Promise.all([
      db.execute(sql`
        SELECT ae.metadata->>'type' as rv_type, COUNT(*) as count
        FROM analytics_events ae
        WHERE ae.event_type = 'search'
          ${sinceClause}
          AND ae.metadata->>'type' IS NOT NULL
          AND ae.metadata->>'type' != ''
        GROUP BY ae.metadata->>'type'
        ORDER BY count DESC
      `),
      db.execute(sql`
        SELECT ae.metadata->>'state' as state, COUNT(*) as count
        FROM analytics_events ae
        WHERE ae.event_type = 'search'
          ${sinceClause}
          AND ae.metadata->>'state' IS NOT NULL
          AND ae.metadata->>'state' != ''
        GROUP BY ae.metadata->>'state'
        ORDER BY count DESC
      `),
    ]);

    res.json({
      types: typeRows.rows,
      states: stateRows.rows,
    });
  } catch (err) {
    console.error("Search trends error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/admin/analytics/budgets", adminAuth, async (req, res) => {
  try {
    const days = parseDays(req.query.days as string);
    const since = getSince(days);
    const sinceClause = since ? sql`AND created_at >= ${since}` : sql``;

    const rows = await db.execute(sql`
      WITH all_budgets AS (
        SELECT (metadata->>'maxPrice')::numeric AS budget
        FROM analytics_events
        WHERE event_type = 'search'
          ${sinceClause}
          AND metadata->>'maxPrice' IS NOT NULL
        UNION ALL
        SELECT (metadata->>'maxBudget')::numeric AS budget
        FROM analytics_events
        WHERE event_type = 'outfitter_session'
          ${sinceClause}
          AND metadata->>'maxBudget' IS NOT NULL
      ),
      bucketed AS (
        SELECT
          CASE
            WHEN budget < 25000 THEN 'Under $25k'
            WHEN budget < 50000 THEN '$25k-$50k'
            WHEN budget < 75000 THEN '$50k-$75k'
            WHEN budget < 100000 THEN '$75k-$100k'
            WHEN budget < 150000 THEN '$100k-$150k'
            ELSE '$150k+'
          END AS range,
          CASE
            WHEN budget < 25000 THEN 1
            WHEN budget < 50000 THEN 2
            WHEN budget < 75000 THEN 3
            WHEN budget < 100000 THEN 4
            WHEN budget < 150000 THEN 5
            ELSE 6
          END AS sort_order
        FROM all_budgets
      )
      SELECT range, COUNT(*) AS count
      FROM bucketed
      GROUP BY range, sort_order
      ORDER BY sort_order
    `);

    res.json({ budgets: rows.rows });
  } catch (err) {
    console.error("Budgets error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/admin/analytics/tow-vehicles", adminAuth, async (req, res) => {
  try {
    const days = parseDays(req.query.days as string);
    const since = getSince(days);
    const sinceClause = since ? sql`AND ae.created_at >= ${since}` : sql``;

    const rows = await db.execute(sql`
      SELECT 
        ae.metadata->>'vehicleMake' as make,
        ae.metadata->>'vehicleModel' as model,
        COUNT(*) as count
      FROM analytics_events ae
      WHERE ae.event_type = 'tow_check'
        ${sinceClause}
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
    const days = parseDays(req.query.days as string);
    const since = getSince(days);
    const sinceClause = since ? sql`AND ae.created_at >= ${since}` : sql``;

    const [typeRows, useCaseRows] = await Promise.all([
      db.execute(sql`
        SELECT ae.metadata->>'rvType' as rv_type, COUNT(*) as count
        FROM analytics_events ae
        WHERE ae.event_type = 'outfitter_session'
          ${sinceClause}
          AND ae.metadata->>'rvType' IS NOT NULL
        GROUP BY ae.metadata->>'rvType'
        ORDER BY count DESC
      `),
      db.execute(sql`
        SELECT ae.metadata->>'useCase' as use_case, COUNT(*) as count
        FROM analytics_events ae
        WHERE ae.event_type = 'outfitter_session'
          ${sinceClause}
          AND ae.metadata->>'useCase' IS NOT NULL
        GROUP BY ae.metadata->>'useCase'
        ORDER BY count DESC
      `),
    ]);

    res.json({
      rvTypes: typeRows.rows,
      useCases: useCaseRows.rows,
    });
  } catch (err) {
    console.error("Outfitter insights error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/admin/analytics/timeline", adminAuth, async (req, res) => {
  try {
    const days = parseDays(req.query.days as string);
    const since = getSince(days);
    const sinceClause = since ? sql`AND ae.created_at >= ${since}` : sql``;

    const rows = await db.execute(sql`
      SELECT 
        DATE(ae.created_at) as date,
        COUNT(*) as count
      FROM analytics_events ae
      WHERE ae.event_type = 'search'
        ${sinceClause}
      GROUP BY DATE(ae.created_at)
      ORDER BY date ASC
    `);

    res.json({ timeline: rows.rows });
  } catch (err) {
    console.error("Timeline error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
