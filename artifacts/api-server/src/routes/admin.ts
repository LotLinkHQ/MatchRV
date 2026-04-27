import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { runImport } from "../lib/auto-import";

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
