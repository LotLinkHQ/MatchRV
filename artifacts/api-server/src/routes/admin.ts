import { Router, type IRouter } from "express";
import { spawn } from "child_process";
import { resolve } from "path";
import { existsSync } from "fs";
import { readdir } from "fs/promises";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { runImport } from "../lib/auto-import";
import { enrichBatch } from "../services/listing-enrichment";
import {
  syncScraperDataToDB,
  readScrapeStatus,
  writeScrapeStatus,
  DATA_DIR,
} from "../lib/sync-from-scraper";

const router: IRouter = Router();
const ADMIN_KEY = process.env.ADMIN_KEY ?? "2538628333Jk!";

const SCRAPER_ROOT = resolve(import.meta.dirname, "../../../../MatchRV-scraper");

function adminAuth(req: { headers: Record<string, string | string[] | undefined> }, res: { status: (n: number) => { json: (o: unknown) => void } }, next: () => void) {
  if (req.headers["x-admin-key"] !== ADMIN_KEY) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  next();
}

// ─── Existing inventory import ────────────────────────────────────────────

router.post("/admin/import-inventory", async (req, res) => {
  if (req.headers["x-admin-key"] !== ADMIN_KEY) { res.status(403).json({ error: "Forbidden" }); return; }
  try {
    const { inserted, skipped, dealers } = await runImport();
    res.json({ ok: true, inserted, skipped, dealers });
  } catch (err) {
    console.error("[admin/import-inventory]", err);
    res.status(500).json({ error: String(err) });
  }
});

// ─── AI Enrichment ────────────────────────────────────────────────────────

router.post("/admin/enrich", async (req, res) => {
  if (req.headers["x-admin-key"] !== ADMIN_KEY) { res.status(403).json({ error: "Forbidden" }); return; }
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

router.get("/admin/enrich-status", async (req, res) => {
  if (req.headers["x-admin-key"] !== ADMIN_KEY) { res.status(403).json({ error: "Forbidden" }); return; }
  try {
    const pending = await db.execute(sql.raw(`SELECT COUNT(*) AS cnt FROM listings WHERE (enrichment_version IS NULL OR enrichment_version < 1)`));
    const enriched = await db.execute(sql.raw(`SELECT COUNT(*) AS cnt FROM listings WHERE enrichment_version >= 1`));
    const total = await db.execute(sql.raw(`SELECT COUNT(*) AS cnt FROM listings`));
    type CntRows = { rows?: { cnt: string }[] };
    res.json({
      total: Number(((total as unknown as CntRows).rows ?? [])[0]?.cnt ?? 0),
      enriched: Number(((enriched as unknown as CntRows).rows ?? [])[0]?.cnt ?? 0),
      pending: Number(((pending as unknown as CntRows).rows ?? [])[0]?.cnt ?? 0),
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// ─── General stats ────────────────────────────────────────────────────────

router.get("/admin/stats", async (req, res) => {
  if (req.headers["x-admin-key"] !== ADMIN_KEY) { res.status(403).json({ error: "Forbidden" }); return; }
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

// ─── Scraper endpoints ────────────────────────────────────────────────────

/**
 * POST /api/admin/scrape
 * Launches the Playwright scraper for all dealers (or a single one via ?dealer=domain.com).
 * Runs asynchronously — returns immediately. Check /api/admin/scrape-status for progress.
 */
router.post("/admin/scrape", async (req, res) => {
  if (req.headers["x-admin-key"] !== ADMIN_KEY) { res.status(403).json({ error: "Forbidden" }); return; }

  const status = await readScrapeStatus();
  if (status.is_scraping) {
    res.json({ ok: false, message: "Scraper is already running", status });
    return;
  }

  if (!existsSync(SCRAPER_ROOT)) {
    res.status(404).json({ error: "MatchRV-scraper directory not found" });
    return;
  }

  const dealerFilter = req.query.dealer ? String(req.query.dealer) : null;

  await writeScrapeStatus({
    is_scraping: true,
    scrape_started_at: new Date().toISOString(),
    scrape_completed_at: null,
    scrape_error: null,
  });

  // Spawn the scraper as a detached background process
  const env = {
    ...process.env,
    HEADLESS: "true",
    OUTPUT_DIR: resolve(SCRAPER_ROOT, "output"),
    ...(dealerFilter ? { DEALER_FILTER: dealerFilter } : {}),
  };

  const child = spawn("node", ["scraper/scheduled-run.js"], {
    cwd: SCRAPER_ROOT,
    env,
    detached: true,
    stdio: ["ignore", "pipe", "pipe"],
  });

  await writeScrapeStatus({ scrape_pid: child.pid ?? null });

  child.stdout?.on("data", (chunk: Buffer) => {
    process.stdout.write(`[scraper] ${chunk}`);
  });
  child.stderr?.on("data", (chunk: Buffer) => {
    process.stderr.write(`[scraper] ${chunk}`);
  });

  child.on("close", async (code) => {
    await writeScrapeStatus({
      is_scraping: false,
      scrape_completed_at: new Date().toISOString(),
      scrape_pid: null,
      scrape_error: code !== 0 ? `Process exited with code ${code}` : null,
    });

    if (code === 0) {
      console.log("[scraper] Run complete — auto-syncing to DB");
      try {
        const result = await syncScraperDataToDB();
        await writeScrapeStatus({
          last_sync_at: new Date().toISOString(),
          last_sync_inserted: result.inserted,
          last_sync_updated: result.updated,
          last_sync_skipped: result.skipped,
          dealer_counts: result.dealer_counts,
        });
        console.log(`[scraper] DB sync complete: ${result.inserted} inserted, ${result.updated} updated`);
      } catch (syncErr) {
        console.error("[scraper] DB sync failed:", syncErr);
        await writeScrapeStatus({ scrape_error: `Sync failed: ${String(syncErr)}` });
      }
    }
  });

  child.unref();

  res.json({
    ok: true,
    message: dealerFilter
      ? `Scraper started for ${dealerFilter}`
      : `Scraper started for all enabled dealers`,
    pid: child.pid,
  });
});

/**
 * POST /api/admin/sync
 * Syncs the existing scraper data/ state to the DB without re-scraping.
 */
router.post("/admin/sync", async (req, res) => {
  if (req.headers["x-admin-key"] !== ADMIN_KEY) { res.status(403).json({ error: "Forbidden" }); return; }

  try {
    console.log("[admin/sync] Starting DB sync from scraper data...");
    const result = await syncScraperDataToDB();
    await writeScrapeStatus({
      last_sync_at: new Date().toISOString(),
      last_sync_inserted: result.inserted,
      last_sync_updated: result.updated,
      last_sync_skipped: result.skipped,
      dealer_counts: result.dealer_counts,
    });
    res.json({ ok: true, ...result });
  } catch (err) {
    console.error("[admin/sync]", err);
    res.status(500).json({ error: String(err) });
  }
});

/**
 * GET /api/admin/scrape-status
 * Returns the current scrape status plus per-dealer listing counts from data/.
 */
router.get("/admin/scrape-status", async (req, res) => {
  if (req.headers["x-admin-key"] !== ADMIN_KEY) { res.status(403).json({ error: "Forbidden" }); return; }

  try {
    const scrapeStatus = await readScrapeStatus();

    // Count live listings per dealer from DB
    const dealerStats = await db.execute(sql.raw(`
      SELECT d.name, d.city, l.cnt, d.total_listings
      FROM dealers d
      LEFT JOIN (
        SELECT dealer_id, COUNT(*) AS cnt FROM listings GROUP BY dealer_id
      ) l ON l.dealer_id = d.id
      ORDER BY COALESCE(l.cnt, 0) DESC
    `)) as { rows?: { name: string; city: string; cnt: string; total_listings: string }[] };

    // Count data files
    let dataFileCount = 0;
    if (existsSync(DATA_DIR)) {
      const files = await readdir(DATA_DIR);
      dataFileCount = files.filter((f) => f.endsWith(".json")).length;
    }

    const totalListings = await db.execute(sql.raw(`SELECT COUNT(*) AS cnt FROM listings`)) as { rows?: { cnt: string }[] };

    res.json({
      ...scrapeStatus,
      data_files: dataFileCount,
      total_listings_in_db: Number(totalListings.rows?.[0]?.cnt ?? 0),
      dealer_stats: (dealerStats.rows ?? []).map((r) => ({
        name: r.name,
        city: r.city,
        listing_count: Number(r.cnt ?? 0),
      })),
    });
  } catch (err) {
    console.error("[admin/scrape-status]", err);
    res.status(500).json({ error: String(err) });
  }
});

export default router;
