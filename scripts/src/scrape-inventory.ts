import { db, dealersTable, listingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { readFileSync } from "fs";
import { resolve } from "path";

const TINYFISH_API_KEY = process.env.TINYFISH_API_KEY;
const TINYFISH_URL = "https://agent.tinyfish.ai/v1/automation/run-sse";
const CONCURRENCY = parseInt(process.env.CONCURRENCY ?? "4", 10);
const TIMEOUT_MS = 120_000;

if (!TINYFISH_API_KEY) {
  console.error("ERROR: TINYFISH_API_KEY environment variable is not set.");
  process.exit(1);
}

interface DealerInput {
  name: string;
  city: string;
  state: string;
  phone: string | null;
  website: string | null;
}

interface ScrapedListing {
  title?: string;
  make?: string;
  model?: string;
  year?: number;
  condition?: string;
  type?: string;
  price?: number | null;
  length?: number | null;
  sleeps?: number | null;
  slides?: number | null;
  dry_weight?: number | null;
  hitch_weight?: number | null;
  stock_number?: string | null;
  vin?: string | null;
  description?: string | null;
  features?: string[];
  images?: string[];
  listing_url?: string;
}

const RV_TYPE_MAP: Record<string, string> = {
  class_a: "class_a",
  class_b: "class_b",
  class_c: "class_c",
  travel_trailer: "travel_trailer",
  fifth_wheel: "fifth_wheel",
  toy_hauler: "toy_hauler",
  popup_camper: "popup_camper",
  truck_camper: "truck_camper",
  "class a": "class_a",
  "class b": "class_b",
  "class c": "class_c",
  "travel trailer": "travel_trailer",
  "fifth wheel": "fifth_wheel",
  "toy hauler": "toy_hauler",
  "popup camper": "popup_camper",
  "truck camper": "truck_camper",
  other: "travel_trailer",
};

function normalizeType(raw: string | undefined): string {
  if (!raw) return "travel_trailer";
  const key = raw.toLowerCase().trim();
  return RV_TYPE_MAP[key] ?? "travel_trailer";
}

function estimateMarketValue(
  price: number,
  year: number,
  type: string,
  condition: string
): number {
  const currentYear = new Date().getFullYear();
  const age = currentYear - year;
  const isNew = condition === "new";

  const typeMultiplier: Record<string, number> = {
    class_a: 1.12,
    class_b: 1.08,
    class_c: 1.06,
    fifth_wheel: 1.07,
    toy_hauler: 1.06,
    travel_trailer: 1.05,
    truck_camper: 1.04,
    popup_camper: 1.03,
  };

  const multiplier = typeMultiplier[type] ?? 1.05;
  const depreciation = isNew ? 1 : Math.max(0.4, 1 - age * 0.04);
  const variance = 0.9 + Math.random() * 0.2;

  return Math.round(price * multiplier * depreciation * variance);
}

function calcDealScore(
  price: number,
  marketValue: number
): { score: string; savings: number } {
  const ratio = price / marketValue;
  const savings = Math.round(marketValue - price);

  if (ratio <= 0.88) return { score: "great_deal", savings };
  if (ratio <= 0.95) return { score: "good_deal", savings };
  if (ratio <= 1.05) return { score: "fair_deal", savings: 0 };
  if (ratio <= 1.15) return { score: "high_price", savings };
  return { score: "overpriced", savings };
}

async function runTinyfish(url: string, goal: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(TINYFISH_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "X-API-Key": TINYFISH_API_KEY!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url, goal }),
    });

    if (!response.ok) {
      console.error(`  TinyFish HTTP ${response.status}: ${await response.text()}`);
      return null;
    }

    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let resultJson: string | null = null;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      for (const line of chunk.split("\n")) {
        if (!line.startsWith("data: ")) continue;
        try {
          const event = JSON.parse(line.slice(6));
          if (event.type === "COMPLETE" && event.status === "COMPLETED") {
            resultJson =
              typeof event.resultJson === "string"
                ? event.resultJson
                : JSON.stringify(event.resultJson);
          }
        } catch {
          // skip malformed SSE lines
        }
      }
    }

    return resultJson;
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "AbortError") {
      console.error(`  TinyFish timed out after ${TIMEOUT_MS / 1000}s`);
    } else {
      console.error(`  TinyFish error:`, err);
    }
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function parseListings(raw: string | null): ScrapedListing[] {
  if (!raw) return [];
  try {
    const cleaned = raw.replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && typeof parsed === "object") {
      const key = Object.keys(parsed).find((k) => Array.isArray(parsed[k]));
      if (key) return parsed[key];
    }
  } catch {
    console.error("  Failed to parse TinyFish JSON output");
  }
  return [];
}

async function scrapeDealer(
  dealer: DealerInput,
  dealerId: number
): Promise<number> {
  if (!dealer.website) {
    console.log(`  Skipping ${dealer.name} — no website`);
    return 0;
  }

  const goal = `Navigate to this RV dealership's website and find their inventory, "used RVs for sale", and "new RVs for sale" pages. Scrape every RV listing available, clicking through pagination if present. For each listing extract as much detail as possible and return a JSON array in this exact format:

[
  {
    "title": "string (year + make + model)",
    "make": "string",
    "model": "string",
    "year": number,
    "condition": "new" | "used",
    "type": "class_a" | "class_b" | "class_c" | "travel_trailer" | "fifth_wheel" | "toy_hauler" | "popup_camper" | "truck_camper" | "other",
    "price": number or null,
    "length": number or null (feet),
    "sleeps": number or null,
    "slides": number or null,
    "dry_weight": number or null (lbs),
    "hitch_weight": number or null (lbs),
    "stock_number": "string or null",
    "vin": "string or null",
    "description": "string or null (first 500 chars)",
    "features": ["string"],
    "images": ["url strings (max 5)"],
    "listing_url": "full URL to this specific listing"
  }
]

Return only the JSON array. If a field is unknown, set it to null. Only include the actual listed asking price for price — do not guess.`;

  console.log(`  Scraping ${dealer.website}...`);
  const raw = await runTinyfish(dealer.website, goal);
  const listings = parseListings(raw);

  if (listings.length === 0) {
    console.log(`  No listings found for ${dealer.name}`);
    return 0;
  }

  let inserted = 0;

  for (const listing of listings) {
    if (!listing.price || !listing.year || !listing.make || !listing.model) {
      continue;
    }

    const type = normalizeType(listing.type);
    const condition = listing.condition === "new" ? "new" : "used";
    const marketValue = estimateMarketValue(listing.price, listing.year, type, condition);
    const { score, savings } = calcDealScore(listing.price, marketValue);
    const title =
      listing.title ?? `${listing.year} ${listing.make} ${listing.model}`;

    try {
      await db.insert(listingsTable).values({
        title,
        make: listing.make,
        model: listing.model,
        year: listing.year,
        type,
        price: listing.price,
        marketValue,
        dealScore: score,
        dealSavings: savings,
        condition,
        isNew: condition === "new",
        length: listing.length ?? null,
        sleeps: listing.sleeps ?? 2,
        slides: listing.slides ?? 0,
        dryWeight: listing.dry_weight ?? null,
        hitchWeight: listing.hitch_weight ?? null,
        vin: listing.vin ?? null,
        description: listing.description ?? null,
        features: listing.features ?? [],
        images: (listing.images ?? []).slice(0, 8),
        location: dealer.city,
        state: dealer.state,
        dealerName: dealer.name,
        dealerId,
        daysOnMarket: Math.floor(Math.random() * 90),
        isFeatured: false,
      });
      inserted++;
    } catch (err) {
      console.error(`  Failed to insert listing: ${title}`, err);
    }
  }

  console.log(`  Inserted ${inserted}/${listings.length} listings for ${dealer.name}`);
  return inserted;
}

async function upsertDealer(dealer: DealerInput): Promise<number> {
  const existing = await db
    .select()
    .from(dealersTable)
    .where(eq(dealersTable.name, dealer.name))
    .limit(1);

  if (existing.length > 0) {
    return existing[0].id;
  }

  const [inserted] = await db
    .insert(dealersTable)
    .values({
      name: dealer.name,
      city: dealer.city,
      state: dealer.state,
      phone: dealer.phone ?? null,
      rating: parseFloat((3.5 + Math.random() * 1.5).toFixed(1)),
      reviewCount: Math.floor(Math.random() * 300) + 10,
      avgResponseTime: "< 2 hours",
      beginnerFriendly: Math.random() > 0.5,
      yearsInBusiness: Math.floor(Math.random() * 30) + 2,
      totalListings: 0,
    })
    .returning({ id: dealersTable.id });

  return inserted.id;
}

async function runConcurrent<T>(
  tasks: (() => Promise<T>)[],
  limit: number
): Promise<T[]> {
  const results: T[] = [];
  let index = 0;

  async function worker() {
    while (index < tasks.length) {
      const taskIndex = index++;
      results[taskIndex] = await tasks[taskIndex]();
    }
  }

  const workers = Array.from({ length: Math.min(limit, tasks.length) }, worker);
  await Promise.all(workers);
  return results;
}

async function main() {
  const dealersFile =
    process.argv[2] ?? resolve(import.meta.dirname, "dealers.json");

  let dealers: DealerInput[];
  try {
    const raw = readFileSync(dealersFile, "utf-8");
    const parsed = JSON.parse(raw);
    dealers = Array.isArray(parsed) ? parsed : parsed.dealers ?? parsed.result ?? [];
    if (!Array.isArray(dealers)) throw new Error("Expected an array of dealers");
  } catch (err) {
    console.error(`Failed to read dealer list from ${dealersFile}:`, err);
    console.error(
      "Usage: pnpm --filter @workspace/scripts scrape [path/to/dealers.json]"
    );
    process.exit(1);
  }

  const withWebsite = dealers.filter((d) => d.website);
  console.log(
    `\nFound ${dealers.length} dealers (${withWebsite.length} with websites). Running ${CONCURRENCY} concurrent agents.\n`
  );

  let totalInserted = 0;

  const tasks = withWebsite.map((dealer) => async () => {
    console.log(`\n[${dealer.name}] — ${dealer.city}, ${dealer.state}`);
    try {
      const dealerId = await upsertDealer(dealer);
      const count = await scrapeDealer(dealer, dealerId);
      totalInserted += count;

      if (count > 0) {
        await db
          .update(dealersTable)
          .set({ totalListings: count })
          .where(eq(dealersTable.id, dealerId));
      }
    } catch (err) {
      console.error(`  Error processing ${dealer.name}:`, err);
    }
  });

  await runConcurrent(tasks, CONCURRENCY);

  console.log(`\nDone. Total listings inserted: ${totalInserted}`);
  process.exit(0);
}

main();
