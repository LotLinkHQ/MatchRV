import { Router, type IRouter } from "express";
import { db, listingsTable, dealersTable } from "@workspace/db";
import { eq, and, gte, lte, ilike, or, sql } from "drizzle-orm";

const ADMIN_KEY = process.env.ADMIN_KEY ?? "2538628333Jk!";

// TEMPORARY — remove after wiping production listings
const router_temp: IRouter = Router();
router_temp.delete("/admin/wipe-listings", async (req, res) => {
  if (req.headers["x-admin-key"] !== ADMIN_KEY) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  try {
    await db.execute(sql`DELETE FROM saved_listings`);
    await db.execute(sql`DELETE FROM price_alerts`);
    await db.execute(sql`DELETE FROM buyer_leads`);
    await db.execute(sql`DELETE FROM scraper_leads`);
    await db.execute(sql`DELETE FROM dealer_messages`);
    await db.execute(sql`UPDATE analytics_events SET listing_id = NULL WHERE listing_id IS NOT NULL`);
    const result = await db.execute(sql`DELETE FROM listings`);
    res.json({ ok: true, message: "All listings wiped", result });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});
export { router_temp as wipeRouter };

const VALID_TYPES = new Set([
  "class_a", "class_b", "class_c",
  "travel_trailer", "fifth_wheel", "toy_hauler",
  "popup_camper", "truck_camper",
]);

const VALID_DEAL_SCORES = new Set([
  "great_deal", "good_deal", "fair_deal", "fair_price", "high_price", "overpriced",
]);

function normalizeDealScore(s: string): string {
  return s === "fair_price" ? "fair_deal" : s;
}

const router: IRouter = Router();

function computeDealScore(price: number, marketValue: number): { dealScore: string; dealSavings: number } {
  const diff = marketValue - price;
  const pct = (diff / marketValue) * 100;
  let dealScore: string;
  if (pct >= 10) dealScore = "great_deal";
  else if (pct >= 5) dealScore = "good_deal";
  else if (pct >= -5) dealScore = "fair_deal";
  else if (pct >= -15) dealScore = "high_price";
  else dealScore = "overpriced";
  return { dealScore, dealSavings: Math.round(diff) };
}

function formatListing(row: Record<string, unknown>) {
  const price = Number(row.price);
  const marketValue = Number(row.market_value ?? row.marketValue ?? price);
  const { dealScore, dealSavings } = computeDealScore(price, marketValue);
  const length = Number(row.length) || undefined;
  return {
    id: row.id,
    title: row.title,
    make: row.make,
    model: row.model,
    year: row.year,
    type: row.type,
    price,
    marketValue,
    dealScore: (row.deal_score ?? row.dealScore ?? dealScore) as string,
    dealSavings: Number(row.deal_savings ?? row.dealSavings ?? dealSavings),
    mileage: row.mileage ? Number(row.mileage) : undefined,
    length: length,
    widthFt: row.widthFt ? Number(row.widthFt) : undefined,
    heightFt: row.heightFt ? Number(row.heightFt) : undefined,
    slides: Number(row.slides ?? 0),
    sleeps: Number(row.sleeps ?? 2),
    location: row.location,
    state: row.state,
    dealerName: row.dealer_name ?? row.dealerName,
    dealerId: row.dealer_id ?? row.dealerId,
    images: (row.images as string[]) ?? [],
    daysOnMarket: Number(row.days_on_market ?? row.daysOnMarket ?? 0),
    condition: row.condition ?? "used",
    isNew: Boolean(row.is_new ?? row.isNew),
    isFeatured: Boolean(row.is_featured ?? row.isFeatured),
    vin: row.vin,
    pricePerFoot: length ? Math.round(price / length) : undefined,
  };
}

router.get("/listings", async (req, res) => {
  try {
    const {
      type, minPrice, maxPrice, state, make, minYear, maxYear, search,
      dealScore, dealer, limit = "24", offset = "0", sort = "featured",
    } = req.query as Record<string, string>;

    const limitNum = Math.min(Number(limit) || 24, 100);
    const offsetNum = Number(offset) || 0;

    const conditions: ReturnType<typeof eq>[] = [];

    if (type) conditions.push(eq(listingsTable.type, type));
    if (state) conditions.push(eq(listingsTable.state, state));
    if (make) conditions.push(eq(listingsTable.make, make));
    if (dealScore) conditions.push(eq(listingsTable.dealScore, dealScore));
    if (minPrice) conditions.push(gte(listingsTable.price, Number(minPrice)));
    if (maxPrice) conditions.push(lte(listingsTable.price, Number(maxPrice)));
    if (minYear) conditions.push(gte(listingsTable.year, Number(minYear)));
    if (maxYear) conditions.push(lte(listingsTable.year, Number(maxYear)));
    if (dealer) conditions.push(ilike(listingsTable.dealerName, `%${dealer}%`));
    if (search) {
      conditions.push(
        or(
          ilike(listingsTable.title, `%${search}%`),
          ilike(listingsTable.make, `%${search}%`),
          ilike(listingsTable.model, `%${search}%`),
        ) as ReturnType<typeof eq>
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    let orderBy: ReturnType<typeof sql>;
    switch (sort) {
      case "price_asc": orderBy = sql`${listingsTable.price} ASC`; break;
      case "price_desc": orderBy = sql`${listingsTable.price} DESC`; break;
      case "newest": orderBy = sql`${listingsTable.year} DESC`; break;
      case "best_deal": orderBy = sql`${listingsTable.dealScore} ASC`; break;
      default: orderBy = sql`${listingsTable.isFeatured} DESC, ${listingsTable.createdAt} DESC`;
    }

    const [rows, countResult] = await Promise.all([
      db.select().from(listingsTable).where(whereClause).orderBy(orderBy).limit(limitNum).offset(offsetNum),
      db.select({ count: sql<number>`count(*)` }).from(listingsTable).where(whereClause),
    ]);

    res.json({
      listings: rows.map(formatListing),
      total: Number(countResult[0]?.count ?? 0),
      offset: offsetNum,
      limit: limitNum,
    });
  } catch (err) {
    console.error("Error fetching listings:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/listings/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return void res.status(400).json({ message: "Invalid listing ID" });

    const rows = await db.select().from(listingsTable).where(eq(listingsTable.id, id)).limit(1);
    if (!rows.length) return void res.status(404).json({ message: "Listing not found" });

    const row = rows[0];
    const dealerRows = await db.select().from(dealersTable).where(eq(dealersTable.id, row.dealerId)).limit(1);
    const dealer = dealerRows[0];

    const similar = await db.select().from(listingsTable)
      .where(and(eq(listingsTable.type, row.type), sql`${listingsTable.id} != ${id}`))
      .limit(4);

    const base = formatListing(row);
    const detail = {
      ...base,
      description: row.description,
      features: (row.features as string[]) ?? [],
      dryWeight: row.dryWeight,
      gvwr: row.gvwr,
      hitchWeight: row.hitchWeight,
      freshWater: row.freshWater,
      greyWater: row.greyWater,
      blackWater: row.blackWater,
      generator: row.generator,
      solar: row.solar,
      awning: row.awning,
      outdoor_kitchen: row.outdoorKitchen,
      washerDryer: row.washerDryer,
      priceHistory: (row.priceHistory as { date: string; price: number }[]) ?? [],
      dealer: dealer ? {
        id: dealer.id,
        name: dealer.name,
        city: dealer.city,
        state: dealer.state,
        phone: dealer.phone,
        rating: dealer.rating,
        reviewCount: dealer.reviewCount,
        avgResponseTime: dealer.avgResponseTime,
        beginnerFriendly: dealer.beginnerFriendly,
        yearsInBusiness: dealer.yearsInBusiness,
        totalListings: dealer.totalListings,
      } : null,
      similarListings: similar.map(formatListing),
    };

    res.json(detail);
  } catch (err) {
    console.error("Error fetching listing:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/listings/remove", async (req, res) => {
  try {
    const key = req.headers["x-admin-key"];
    if (key !== ADMIN_KEY) {
      return void res.status(401).json({ message: "Unauthorized" });
    }

    const { vin, dealerName, make, model, year } = req.body as Record<string, unknown>;

    let existingId: number | null = null;

    if (vin && typeof vin === "string" && vin.trim()) {
      const rows = await db
        .select({ id: listingsTable.id })
        .from(listingsTable)
        .where(eq(listingsTable.vin, vin.trim().toUpperCase()))
        .limit(1);
      if (rows.length) existingId = rows[0].id;
    }

    if (existingId === null && dealerName && make && model && year) {
      const rows = await db
        .select({ id: listingsTable.id })
        .from(listingsTable)
        .where(
          and(
            eq(listingsTable.dealerName, String(dealerName)),
            eq(listingsTable.make, String(make)),
            eq(listingsTable.model, String(model)),
            eq(listingsTable.year, Number(year)),
          )
        )
        .limit(1);
      if (rows.length) existingId = rows[0].id;
    }

    if (existingId === null) {
      return void res.status(200).json({ deleted: false });
    }

    await db.delete(listingsTable).where(eq(listingsTable.id, existingId));
    return void res.status(200).json({ deleted: true, id: existingId });

  } catch (err) {
    console.error("Error removing listing:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/listings", async (req, res) => {
  try {
    const key = req.headers["x-admin-key"];
    if (key !== ADMIN_KEY) {
      return void res.status(401).json({ message: "Unauthorized" });
    }

    const b = req.body as Record<string, unknown>;

    // Required field validation
    const required = ["title", "make", "model", "year", "type", "price", "condition", "dealerName", "dealerId"];
    for (const field of required) {
      if (b[field] === undefined || b[field] === null || b[field] === "") {
        return void res.status(400).json({ message: `Missing required field: ${field}` });
      }
    }

    const type = String(b.type);
    if (!VALID_TYPES.has(type)) {
      return void res.status(400).json({ message: `Invalid type: ${type}` });
    }

    const rawDealScore = b.dealScore ? String(b.dealScore) : null;
    if (rawDealScore && !VALID_DEAL_SCORES.has(rawDealScore)) {
      return void res.status(400).json({ message: `Invalid dealScore: ${rawDealScore}` });
    }

    const price = Number(b.price);
    const year = Number(b.year);
    const dealerId = Number(b.dealerId);
    if (isNaN(price) || isNaN(year) || isNaN(dealerId)) {
      return void res.status(400).json({ message: "price, year, and dealerId must be numbers" });
    }

    const marketValue = b.marketValue ? Number(b.marketValue) : price;
    const { dealScore: computedScore, dealSavings: computedSavings } = computeDealScore(price, marketValue);
    const dealScore = rawDealScore ? normalizeDealScore(rawDealScore) : computedScore;
    const dealSavings = b.dealSavings != null ? Number(b.dealSavings) : computedSavings;

    const vin = b.vin ? String(b.vin).trim().toUpperCase() : null;
    const dealerName = String(b.dealerName);
    const make = String(b.make);
    const model = String(b.model);

    // Build upsert values
    const values = {
      title: String(b.title),
      make,
      model,
      year,
      type,
      price,
      marketValue,
      dealScore,
      dealSavings,
      condition: String(b.condition ?? "used"),
      isNew: Boolean(b.isNew ?? b.condition === "new"),
      images: Array.isArray(b.images) ? b.images.filter((u) => typeof u === "string") : [],
      location: b.location ? String(b.location) : null,
      state: b.state ? String(b.state) : null,
      dealerName,
      dealerId,
      vin,
      sleeps: b.sleeps != null ? Number(b.sleeps) : 2,
      slides: b.slides != null ? Number(b.slides) : 0,
      length: b.length != null ? Number(b.length) : null,
      description: b.description ? String(b.description) : null,
      features: Array.isArray(b.features) ? b.features.filter((f) => typeof f === "string") : [],
      daysOnMarket: b.daysOnMarket != null ? Number(b.daysOnMarket) : 0,
      isFeatured: Boolean(b.isFeatured ?? false),
    };

    // Find existing record: VIN match first, then dealerName+make+model+year+price fingerprint
    let existingId: number | null = null;

    if (vin) {
      const rows = await db
        .select({ id: listingsTable.id })
        .from(listingsTable)
        .where(eq(listingsTable.vin, vin))
        .limit(1);
      if (rows.length) existingId = rows[0].id;
    }

    if (existingId === null) {
      const rows = await db
        .select({ id: listingsTable.id })
        .from(listingsTable)
        .where(
          and(
            eq(listingsTable.dealerName, dealerName),
            eq(listingsTable.make, make),
            eq(listingsTable.model, model),
            eq(listingsTable.year, year),
            eq(listingsTable.price, price),
          )
        )
        .limit(1);
      if (rows.length) existingId = rows[0].id;
    }

    if (existingId !== null) {
      await db
        .update(listingsTable)
        .set(values)
        .where(eq(listingsTable.id, existingId));
      return void res.status(200).json({ id: existingId, created: false });
    }

    const [inserted] = await db.insert(listingsTable).values(values).returning({ id: listingsTable.id });
    return void res.status(201).json({ id: inserted.id, created: true });

  } catch (err) {
    console.error("Error creating/updating listing:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
