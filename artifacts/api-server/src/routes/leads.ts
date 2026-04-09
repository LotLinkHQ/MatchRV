import { Router, type IRouter } from "express";
import { db, buyerLeadsTable } from "@workspace/db";
import { sql, desc, eq } from "drizzle-orm";
import type { Request, Response, NextFunction } from "express";

const router: IRouter = Router();

function adminAuth(req: Request, res: Response, next: NextFunction) {
  const key = req.headers["x-admin-key"];
  if (!process.env.ADMIN_KEY || key !== process.env.ADMIN_KEY) {
    return void res.status(401).json({ message: "Unauthorized" });
  }
  next();
}

// Public: Create a lead (called when user contacts dealer or saves a listing)
router.post("/leads", async (req, res) => {
  try {
    const {
      sessionId,
      listingId,
      dealerId,
      listingSnapshot,
      buyerProfile,
      conversation,
      contactName,
      contactEmail,
      contactPhone,
      message,
      leadSource,
    } = req.body;

    const [lead] = await db.insert(buyerLeadsTable).values({
      sessionId: sessionId ?? null,
      listingId: listingId ?? null,
      dealerId: dealerId ?? null,
      listingSnapshot: listingSnapshot ?? {},
      buyerProfile: buyerProfile ?? {},
      conversation: conversation ?? [],
      contactName: contactName ?? null,
      contactEmail: contactEmail ?? null,
      contactPhone: contactPhone ?? null,
      message: message ?? null,
      leadSource: leadSource ?? "contact_dealer",
      status: "new",
    }).returning({ id: buyerLeadsTable.id });

    res.json({ ok: true, leadId: lead.id });
  } catch (err) {
    console.error("Lead creation error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Admin: Get all leads
router.get("/admin/leads", adminAuth, async (req, res) => {
  try {
    const status = req.query.status as string | undefined;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);
    const offset = parseInt(req.query.offset as string) || 0;

    const baseQuery = db
      .select()
      .from(buyerLeadsTable)
      .orderBy(desc(buyerLeadsTable.createdAt))
      .limit(limit)
      .offset(offset);

    const leads = status
      ? await db.select().from(buyerLeadsTable).where(eq(buyerLeadsTable.status, status)).orderBy(desc(buyerLeadsTable.createdAt)).limit(limit).offset(offset)
      : await baseQuery;

    const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(buyerLeadsTable);
    const [{ newCount }] = await db.select({ newCount: sql<number>`count(*)` }).from(buyerLeadsTable).where(eq(buyerLeadsTable.status, "new"));

    res.json({ leads, total: Number(count), newCount: Number(newCount) });
  } catch (err) {
    console.error("Leads fetch error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Admin: Update lead status / notes
router.patch("/admin/leads/:id", adminAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { status, notes } = req.body;

    const updates: Partial<typeof buyerLeadsTable.$inferInsert> = {};
    if (status) updates.status = status;
    if (notes !== undefined) updates.notes = notes;

    await db.update(buyerLeadsTable).set(updates).where(eq(buyerLeadsTable.id, id));
    res.json({ ok: true });
  } catch (err) {
    console.error("Lead update error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Public: Email capture for price alerts (logged-out users)
router.post("/price-alerts", async (req, res) => {
  try {
    const { email, listingId, listingType } = req.body;
    if (!email || typeof email !== "string" || !email.includes("@")) {
      return void res.status(400).json({ message: "Valid email required" });
    }
    // Store as a lead with leadSource "price_alert_email"
    await db.insert(buyerLeadsTable).values({
      sessionId: null,
      listingId: listingId ?? null,
      dealerId: null,
      listingSnapshot: listingType ? { type: listingType } : {},
      buyerProfile: {},
      conversation: [],
      contactName: null,
      contactEmail: email.trim().toLowerCase(),
      contactPhone: null,
      message: null,
      leadSource: "price_alert_email",
      status: "new",
    });
    res.json({ ok: true });
  } catch (err) {
    console.error("Price alert error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
