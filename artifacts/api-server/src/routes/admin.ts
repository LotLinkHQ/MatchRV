import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { runImport } from "../lib/auto-import";
import { enrichBatch } from "../services/listing-enrichment";

const router: IRouter = Router();
const ADMIN_KEY = process.env.ADMIN_KEY ?? "2538628333Jk!";

router.post("/admin/import-inventory", async (req, res) => {
  if (req.headers["x-admin-key"] !== ADMIN_KEY) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  try {
    const { inserted, skipped, dealers } = await runImport();
    res.json({ ok: true, inserted, skipped, dealers });
  } catch (err) {
    console.error("[admin/import-inventory]", err);
    res.status(500).json({ error: String(err) });
  }
});

// POST /api/admin/enrich — trigger a batch enrichment run
router.post("/admin/enrich", async (req, res) => {
  if (req.headers["x-admin-key"] !== ADMIN_KEY) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const limit = Math.min(Number(req.query.limit ?? 20), 100);

  try {
    console.log(`[admin/enrich] Starting batch enrichment, limit=${limit}`);
    const result = await enrichBatch(limit);
    res.json({ ok: true, ...result });
  } catch (err) {
    console.error("[admin/enrich]", err);
    res.status(500).json({ error: String(err) });
  }
});

// GET /api/admin/enrich-status — how many listings still need enrichment
router.get("/admin/enrich-status", async (req, res) => {
  if (req.headers["x-admin-key"] !== ADMIN_KEY) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  try {
    const pending = await db.execute(sql.raw(`SELECT COUNT(*) AS cnt FROM listings WHERE (enrichment_version IS NULL OR enrichment_version < 1)`));
    const enriched = await db.execute(sql.raw(`SELECT COUNT(*) AS cnt FROM listings WHERE enrichment_version >= 1`));
    const total = await db.execute(sql.raw(`SELECT COUNT(*) AS cnt FROM listings`));

    res.json({
      total: Number(((total as { rows?: { cnt: string }[] }).rows ?? [])[0]?.cnt ?? 0),
      enriched: Number(((enriched as { rows?: { cnt: string }[] }).rows ?? [])[0]?.cnt ?? 0),
      pending: Number(((pending as { rows?: { cnt: string }[] }).rows ?? [])[0]?.cnt ?? 0),
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get("/admin/stats", async (req, res) => {
  if (req.headers["x-admin-key"] !== ADMIN_KEY) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  try {
    const listingCount = await db.execute(sql`SELECT COUNT(*) AS count FROM listings`);
    const dealerCount = await db.execute(sql`SELECT COUNT(*) AS count FROM dealers`);
    res.json({
      listings: Number((listingCount.rows?.[0] as { count: string })?.count ?? 0),
      dealers: Number((dealerCount.rows?.[0] as { count: string })?.count ?? 0),
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
