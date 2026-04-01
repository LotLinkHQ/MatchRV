import { db, listingsTable, dealersTable } from "@workspace/db";
import { sql } from "drizzle-orm";
import seedListingsRaw from "./seed-listings.json";
import seedDealersRaw from "./seed-dealers.json";
import seedPoulsboRaw from "./seed-poulsbo.json";
import seedFifeRaw from "./seed-fife.json";
import seedTacomaRaw from "./seed-tacoma.json";
import seedRVCountryRaw from "./seed-rvcountry.json";
import seedTruckCityRaw from "./seed-truckcity.json";

type SeedListing = {
  title: string;
  make: string;
  model: string;
  year: number;
  type: string;
  price: number;
  marketValue: number;
  dealScore: string;
  dealSavings: number;
  mileage: number;
  length: number;
  slides: number;
  sleeps: number;
  location: string;
  state: string;
  dealerName: string;
  dealerId: number;
  images: string[];
  daysOnMarket: number;
  condition: string;
  isNew: boolean;
  isFeatured: boolean;
  widthFt: number;
  heightFt: number;
  dryWeight: number;
  gvwr: number;
  hitchWeight: number;
  freshWater: number;
  greyWater: number;
  blackWater: number;
  generator: boolean;
  solar: boolean;
  awning: boolean;
  outdoorKitchen: boolean;
  washerDryer: boolean;
  features: string[];
  description: string;
};

type SeedDealer = {
  name: string;
  city: string;
  state: string;
  phone?: string;
  rating: string;
  review_count: string;
  avg_response_time: string;
  beginner_friendly: string;
  years_in_business: string;
  total_listings: string;
};

type PoulsboListing = {
  title: string;
  make: string;
  model: string;
  year: number;
  type: string;
  price: number;
  marketValue: number;
  dealScore: string;
  dealSavings: number;
  location: string;
  state: string;
  dealerName: string;
  images: string[];
  daysOnMarket: number;
  condition: string;
  isNew: boolean;
  isFeatured: boolean;
  features: string[];
  description: string | null;
};

type FifeListing = {
  title: string;
  make: string;
  model: string;
  year: number;
  type: string;
  price: number;
  marketValue: number;
  dealScore: string;
  dealSavings: number;
  location: string;
  state: string;
  dealerName: string;
  images: string[];
  daysOnMarket: number;
  condition: string;
  isNew: boolean;
  isFeatured: boolean;
  features: string[];
  description: string;
};

type TacomaListing = FifeListing;

const seedListings = seedListingsRaw as SeedListing[];
const seedDealers = seedDealersRaw as SeedDealer[];
const seedPoulsbo = seedPoulsboRaw as PoulsboListing[];
const seedFife = seedFifeRaw as FifeListing[];
const seedTacoma = seedTacomaRaw as TacomaListing[];
const seedRVCountry = seedRVCountryRaw as FifeListing[];

type TruckCityListing = {
  title: string;
  make: string;
  model: string;
  year: number;
  type: string;
  price: number;
  mileage: number;
  length_ft: number | null;
  slides: number;
  sleeps: number | null;
  vin: string | null;
  stock_number: string | null;
  condition: string;
  description: string | null;
  features: string[];
  images: string[];
};

const seedTruckCity = seedTruckCityRaw as TruckCityListing[];

export async function bootstrapSeedData(): Promise<void> {
  try {
    const countResult = await db.execute(sql`SELECT COUNT(*) as count FROM listings`);
    const countRows = (countResult as { rows?: Record<string, unknown>[] }).rows ?? [];
    const count = Number(countRows[0]?.count ?? 0);

    if (count > 0) {
      console.log(`[seed] Database already has ${count} listings — skipping seed`);
      return;
    }

    console.log("[seed] Empty database detected — seeding real RV listings...");

    await db.execute(sql`DELETE FROM saved_listings`);
    await db.execute(sql`DELETE FROM listings`);
    await db.execute(sql`DELETE FROM dealers`);

    // Seed dealers first
    console.log(`[seed] Inserting ${seedDealers.length} dealers...`);
    for (const d of seedDealers) {
      await db.insert(dealersTable).values({
        name: d.name,
        city: d.city,
        state: d.state,
        phone: d.phone || null,
        rating: parseFloat(d.rating) || 4.0,
        reviewCount: parseInt(d.review_count) || 0,
        avgResponseTime: d.avg_response_time || "< 2 hours",
        beginnerFriendly: d.beginner_friendly === 't' || d.beginner_friendly === 'true',
        yearsInBusiness: parseInt(d.years_in_business) || 5,
        totalListings: parseInt(d.total_listings) || 0,
      });
    }
    console.log(`[seed] ${seedDealers.length} dealers inserted`);

    // Seed listings in batches
    console.log(`[seed] Inserting ${seedListings.length} listings...`);
    const batchSize = 50;
    let inserted = 0;
    for (let i = 0; i < seedListings.length; i += batchSize) {
      const batch = seedListings.slice(i, i + batchSize);
      for (const l of batch) {
        await db.insert(listingsTable).values({
          title: l.title,
          make: l.make,
          model: l.model,
          year: l.year,
          type: l.type,
          price: l.price,
          marketValue: l.marketValue,
          dealScore: l.dealScore,
          dealSavings: l.dealSavings,
          mileage: l.mileage,
          length: l.length,
          slides: l.slides,
          sleeps: l.sleeps,
          location: l.location,
          state: l.state,
          dealerName: l.dealerName,
          dealerId: l.dealerId,
          images: l.images,
          daysOnMarket: l.daysOnMarket,
          condition: l.condition,
          isNew: l.isNew,
          isFeatured: l.isFeatured,
          widthFt: l.widthFt,
          heightFt: l.heightFt,
          dryWeight: l.dryWeight,
          gvwr: l.gvwr,
          hitchWeight: l.hitchWeight,
          freshWater: l.freshWater,
          greyWater: l.greyWater,
          blackWater: l.blackWater,
          generator: l.generator,
          solar: l.solar,
          awning: l.awning,
          outdoorKitchen: l.outdoorKitchen,
          washerDryer: l.washerDryer,
          features: l.features,
          description: l.description,
        });
        inserted++;
      }
      console.log(`[seed] Inserted ${inserted}/${seedListings.length}`);
    }

    console.log(`[seed] ✓ Seeding complete: ${inserted} real RV listings with dealer photos`);
  } catch (err) {
    console.error("[seed] Seeding failed:", err);
  }
}

export async function bootstrapPoulsboRV(): Promise<void> {
  try {
    const existing = await db.execute(sql`SELECT id FROM dealers WHERE name = 'Poulsbo RV' LIMIT 1`);
    const rows = (existing as { rows?: Record<string, unknown>[] }).rows ?? [];
    if (rows.length > 0) {
      console.log("[seed:poulsbo] Poulsbo RV already seeded — skipping");
      return;
    }

    console.log("[seed:poulsbo] Seeding Poulsbo RV dealer and 145 WA listings...");

    const dealerResult = await db.insert(dealersTable).values({
      name: "Poulsbo RV",
      city: "Poulsbo",
      state: "WA",
      phone: "(360) 697-7157",
      rating: 4.4,
      reviewCount: 2341,
      avgResponseTime: "< 1 hour",
      beginnerFriendly: true,
      yearsInBusiness: 42,
      totalListings: 172,
    }).returning({ id: dealersTable.id });

    const dealerId = dealerResult[0].id;
    let inserted = 0;

    for (const l of seedPoulsbo) {
      await db.insert(listingsTable).values({
        title: l.title,
        make: l.make,
        model: l.model,
        year: l.year,
        type: l.type,
        price: l.price,
        marketValue: l.marketValue,
        dealScore: l.dealScore,
        dealSavings: l.dealSavings,
        location: l.location,
        state: l.state,
        dealerName: l.dealerName,
        dealerId,
        images: l.images,
        daysOnMarket: l.daysOnMarket,
        condition: l.condition,
        isNew: l.isNew,
        isFeatured: l.isFeatured,
        features: l.features,
        description: l.description,
      });
      inserted++;
    }

    console.log(`[seed:poulsbo] ✓ Inserted ${inserted} Poulsbo RV listings (WA)`);
  } catch (err) {
    console.error("[seed:poulsbo] Seeding failed:", err);
  }
}

export async function bootstrapFifeRV(): Promise<void> {
  try {
    const existing = await db.execute(sql`SELECT id FROM dealers WHERE name = 'Fife RV Center' LIMIT 1`);
    const rows = (existing as { rows?: Record<string, unknown>[] }).rows ?? [];
    if (rows.length > 0) {
      console.log("[seed:fife] Fife RV Center already seeded — skipping");
      return;
    }

    console.log("[seed:fife] Seeding Fife RV Center dealer and 126 WA listings...");

    const dealerResult = await db.insert(dealersTable).values({
      name: "Fife RV Center",
      city: "Fife",
      state: "WA",
      phone: "(253) 527-6744",
      rating: 4.3,
      reviewCount: 1187,
      avgResponseTime: "< 2 hours",
      beginnerFriendly: true,
      yearsInBusiness: 30,
      totalListings: 164,
    }).returning({ id: dealersTable.id });

    const dealerId = dealerResult[0].id;
    let inserted = 0;

    for (const l of seedFife) {
      await db.insert(listingsTable).values({
        title: l.title,
        make: l.make,
        model: l.model,
        year: l.year,
        type: l.type,
        price: l.price,
        marketValue: l.marketValue,
        dealScore: l.dealScore,
        dealSavings: l.dealSavings,
        location: l.location,
        state: l.state,
        dealerName: l.dealerName,
        dealerId,
        images: l.images,
        daysOnMarket: l.daysOnMarket,
        condition: l.condition,
        isNew: l.isNew,
        isFeatured: l.isFeatured,
        features: l.features,
        description: l.description,
      });
      inserted++;
    }

    console.log(`[seed:fife] ✓ Inserted ${inserted} Fife RV Center listings (WA)`);
  } catch (err) {
    console.error("[seed:fife] Seeding failed:", err);
  }
}

export async function bootstrapTacomaRV(): Promise<void> {
  try {
    const existing = await db.execute(sql`SELECT id FROM dealers WHERE name = 'Tacoma RV' LIMIT 1`);
    const rows = (existing as { rows?: Record<string, unknown>[] }).rows ?? [];
    if (rows.length > 0) {
      console.log("[seed:tacoma] Tacoma RV already seeded — skipping");
      return;
    }

    console.log("[seed:tacoma] Seeding Tacoma RV dealer and 13 WA listings...");

    const dealerResult = await db.insert(dealersTable).values({
      name: "Tacoma RV",
      city: "Fife",
      state: "WA",
      phone: "(253) 922-8777",
      rating: 4.5,
      reviewCount: 412,
      avgResponseTime: "< 1 hour",
      beginnerFriendly: true,
      yearsInBusiness: 25,
      totalListings: 14,
    }).returning({ id: dealersTable.id });

    const dealerId = dealerResult[0].id;
    let inserted = 0;

    for (const l of seedTacoma) {
      await db.insert(listingsTable).values({
        title: l.title,
        make: l.make,
        model: l.model,
        year: l.year,
        type: l.type,
        price: l.price,
        marketValue: l.marketValue,
        dealScore: l.dealScore,
        dealSavings: l.dealSavings,
        location: l.location,
        state: l.state,
        dealerName: l.dealerName,
        dealerId,
        images: l.images,
        daysOnMarket: l.daysOnMarket,
        condition: l.condition,
        isNew: l.isNew,
        isFeatured: l.isFeatured,
        features: l.features,
        description: l.description,
      });
      inserted++;
    }

    console.log(`[seed:tacoma] ✓ Inserted ${inserted} Tacoma RV listings (WA)`);
  } catch (err) {
    console.error("[seed:tacoma] Seeding failed:", err);
  }
}

export async function bootstrapRVCountry(): Promise<void> {
  try {
    const existing = await db.execute(sql`SELECT id FROM dealers WHERE name = 'RV Country' LIMIT 1`);
    const rows = (existing as { rows?: Record<string, unknown>[] }).rows ?? [];
    if (rows.length > 0) {
      console.log("[seed:rvcountry] RV Country already seeded — skipping");
      return;
    }

    console.log("[seed:rvcountry] Seeding RV Country dealer and 253 WA listings...");

    const dealerResult = await db.insert(dealersTable).values({
      name: "RV Country",
      city: "Fife",
      state: "WA",
      phone: "(253) 922-9100",
      rating: 4.4,
      reviewCount: 1853,
      avgResponseTime: "< 2 hours",
      beginnerFriendly: true,
      yearsInBusiness: 35,
      totalListings: 283,
    }).returning({ id: dealersTable.id });

    const dealerId = dealerResult[0].id;
    let inserted = 0;

    for (const l of seedRVCountry) {
      await db.insert(listingsTable).values({
        title: l.title,
        make: l.make,
        model: l.model,
        year: l.year,
        type: l.type,
        price: l.price,
        marketValue: l.marketValue,
        dealScore: l.dealScore,
        dealSavings: l.dealSavings,
        location: l.location,
        state: l.state,
        dealerName: l.dealerName,
        dealerId,
        images: l.images,
        daysOnMarket: l.daysOnMarket,
        condition: l.condition,
        isNew: l.isNew,
        isFeatured: l.isFeatured,
        features: l.features,
        description: l.description,
      });
      inserted++;
    }

    console.log(`[seed:rvcountry] ✓ Inserted ${inserted} RV Country listings (WA)`);
  } catch (err) {
    console.error("[seed:rvcountry] Seeding failed:", err);
  }
}

export async function bootstrapTruckCityRV(): Promise<void> {
  try {
    const existing = await db.execute(sql`SELECT id FROM dealers WHERE name = 'Truck City RV' AND city = 'Sumner' LIMIT 1`);
    const rows = (existing as { rows?: Record<string, unknown>[] }).rows ?? [];
    if (rows.length > 0) {
      console.log("[seed:truckcity] Truck City RV already seeded — skipping");
      return;
    }

    console.log("[seed:truckcity] Seeding Truck City RV dealer and listings...");

    const dealerResult = await db.insert(dealersTable).values({
      name: "Truck City RV",
      city: "Sumner",
      state: "WA",
      phone: "(253) 863-5900",
      rating: 4.3,
      reviewCount: 87,
      avgResponseTime: "< 2 hours",
      beginnerFriendly: false,
      yearsInBusiness: 25,
      totalListings: seedTruckCity.length,
    }).returning({ id: dealersTable.id });

    const dealerId = dealerResult[0].id;
    let inserted = 0;

    for (const l of seedTruckCity) {
      const price = l.price ?? 0;
      const marketValue = Math.round(price * 1.08);
      const dealSavings = Math.round(marketValue - price);

      await db.insert(listingsTable).values({
        title: l.title,
        make: l.make,
        model: l.model,
        year: l.year,
        type: l.type,
        price,
        marketValue,
        dealScore: "good_deal",
        dealSavings,
        mileage: l.mileage ?? 0,
        length: l.length_ft ?? undefined,
        slides: l.slides ?? 0,
        sleeps: l.sleeps ?? 2,
        location: "Sumner, WA",
        state: "WA",
        dealerName: "Truck City RV",
        dealerId,
        vin: l.vin ?? undefined,
        condition: l.condition ?? "used",
        isNew: l.condition === "new",
        isFeatured: false,
        description: l.description ?? undefined,
        features: l.features ?? [],
        images: l.images ?? [],
        daysOnMarket: 0,
      });
      inserted++;
    }

    console.log(`[seed:truckcity] ✓ Inserted ${inserted} Truck City RV listings (Sumner, WA)`);
  } catch (err) {
    console.error("[seed:truckcity] Seeding failed:", err);
  }
}
