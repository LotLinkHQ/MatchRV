import { Router, type IRouter } from "express";
import { anthropic } from "@workspace/integrations-anthropic-ai";
import { db, listingsTable } from "@workspace/db";
import { and, gte, lte, inArray, isNull, or, sql, desc, asc } from "drizzle-orm";

const router: IRouter = Router();

type QuizAnswers = {
  useCase?: string;
  travelers?: string;
  hasKids?: boolean;
  hasPets?: boolean;
  driveType?: "towable" | "drivable" | "either";
  rvType?: string | null;
  towVehicle?: string;
  towCapacity?: number;
  budgetMin?: number;
  budgetMax?: number;
  campingStyle?: string;
  mustHaves?: string[];
  experience?: string;
};

const TOWABLE_TYPES = ["travel_trailer", "fifth_wheel", "toy_hauler", "popup_camper", "truck_camper"] as const;
const DRIVABLE_TYPES = ["class_a", "class_b", "class_c"] as const;
const ALL_TYPES = [...TOWABLE_TYPES, ...DRIVABLE_TYPES] as const;

type Listing = typeof listingsTable.$inferSelect;

function safeNum(v: unknown, min: number, max: number): number | null {
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
}

function normalize(l: Listing) {
  return {
    id: l.id,
    title: l.title,
    make: l.make,
    model: l.model,
    year: l.year,
    type: l.type,
    price: Number(l.price),
    marketValue: Number(l.marketValue),
    dealScore: l.dealScore,
    dealSavings: Number(l.dealSavings ?? 0),
    length: l.length != null ? Number(l.length) : null,
    sleeps: l.sleeps,
    slides: l.slides ?? 0,
    location: l.location,
    state: l.state,
    dealerName: l.dealerName,
    dealerId: l.dealerId,
    images: l.images ?? [],
    daysOnMarket: l.daysOnMarket ?? 0,
    condition: l.condition,
    isNew: l.isNew,
    isFeatured: l.isFeatured,
    dryWeight: l.dryWeight != null ? Number(l.dryWeight) : null,
    gvwr: l.gvwr != null ? Number(l.gvwr) : null,
    outdoorKitchen: l.outdoorKitchen ?? false,
    washerDryer: l.washerDryer ?? false,
    generator: l.generator ?? false,
    solar: l.solar ?? false,
  };
}

type NormalizedListing = ReturnType<typeof normalize>;

function dealScoreRank(s: string): number {
  return ({ great_deal: 0, good_deal: 1, fair_deal: 2, overpriced: 3 } as Record<string, number>)[s] ?? 2;
}

function scoreFit(l: NormalizedListing, q: QuizAnswers): number {
  let score = 0;
  score += (3 - dealScoreRank(l.dealScore)) * 25;
  if (l.isFeatured) score += 5;
  const desiredSleeps = q.hasKids ? 6 : (q.travelers === "family" ? 5 : q.travelers === "couple" ? 2 : q.travelers === "solo" ? 1 : 4);
  if (l.sleeps >= desiredSleeps) score += 15;
  if (l.sleeps >= desiredSleeps + 2) score += 5;
  if (q.towCapacity && l.dryWeight && l.dryWeight * 1.15 <= q.towCapacity) score += 20;
  if (q.campingStyle === "boondocking" && (l.solar || l.generator)) score += 10;
  if (q.campingStyle === "full_hookup" && l.washerDryer) score += 5;
  if (q.mustHaves?.includes("outdoor_kitchen") && l.outdoorKitchen) score += 8;
  if (q.mustHaves?.includes("washer_dryer") && l.washerDryer) score += 8;
  if (q.mustHaves?.includes("generator") && l.generator) score += 6;
  if (q.mustHaves?.includes("solar") && l.solar) score += 6;
  const ageBonus = Math.max(0, 10 - (new Date().getFullYear() - l.year));
  score += ageBonus;
  return score;
}

function resolveAllowedTypes(q: QuizAnswers): readonly string[] {
  if (q.rvType && (ALL_TYPES as readonly string[]).includes(q.rvType)) return [q.rvType];
  if (q.driveType === "towable") return TOWABLE_TYPES;
  if (q.driveType === "drivable") return DRIVABLE_TYPES;
  return ALL_TYPES; // "either" or unspecified — explicit set, never empty
}

async function fetchCandidates(q: QuizAnswers, priceMin: number, priceMax: number): Promise<NormalizedListing[]> {
  const allowed = resolveAllowedTypes(q);
  const conds = [
    gte(listingsTable.price, priceMin),
    lte(listingsTable.price, priceMax),
    inArray(listingsTable.type, allowed as string[]),
  ];

  // Apply tow filter only when ALL allowed types are towable AND we have a tow capacity
  const onlyTowable = allowed.every((t) => (TOWABLE_TYPES as readonly string[]).includes(t));
  if (q.towCapacity && onlyTowable) {
    const cap = q.towCapacity;
    conds.push(
      or(
        isNull(listingsTable.dryWeight),
        lte(listingsTable.dryWeight, cap / 1.15),
      )!,
    );
  }

  const rows = await db
    .select()
    .from(listingsTable)
    .where(and(...conds))
    .orderBy(desc(listingsTable.isFeatured), asc(listingsTable.dealScore), asc(listingsTable.price))
    .limit(80);

  return rows.map(normalize);
}

async function generateCopy(
  q: QuizAnswers,
  picks: { tier: string; listing: NormalizedListing }[],
) {
  const profileSummary = JSON.stringify({
    use: q.useCase, travelers: q.travelers, kids: q.hasKids, pets: q.hasPets,
    drive: q.driveType, tow: q.towVehicle, towCapacity: q.towCapacity,
    budget: [q.budgetMin, q.budgetMax], style: q.campingStyle,
    mustHaves: q.mustHaves, experience: q.experience,
  });

  const picksSummary = picks.map((p) => {
    const l = p.listing;
    return `[${p.tier.toUpperCase()}] ${l.year} ${l.make} ${l.model} — ${l.type} | $${l.price.toLocaleString()} | sleeps ${l.sleeps} | ${l.length ? `${l.length}ft | ` : ""}${l.dryWeight ? `${l.dryWeight}lb dry | ` : ""}deal: ${l.dealScore}${l.dealSavings > 0 ? ` ($${l.dealSavings.toLocaleString()} below market)` : ""} | ${l.location}`;
  }).join("\n");

  const prompt = `You are a senior RV expert writing a personalized RV Match Report for a buyer.

BUYER PROFILE:
${profileSummary}

THE 3 PICKS YOU CHOSE FOR THEM:
${picksSummary}

Tier definitions:
- BEST_OVERALL: best balance of fit, value, and quality for this buyer
- BEST_VALUE: most house for the money — strong deal, smart buy
- UPGRADE: stretch option that's worth considering if the budget can flex

For EACH pick, write:
1. "whyItFits" — 2 sentences, opinionated, specific to THEIR profile (mention their use case, travelers, tow vehicle, etc.). Skip generic praise.
2. "tradeoffs" — array of 2-3 honest tradeoffs (downsides or things to consider). Be candid. This builds trust.
3. "priceContext" — 1 sentence about the price vs. market.

Also write an "expertSummary" — 2-3 sentences of opinionated advice tying the report together. Sound like a trusted RV salesperson, not a robot.

Output ONLY valid JSON in this exact shape:
{
  "expertSummary": "...",
  "picks": [
    { "tier": "best_overall", "whyItFits": "...", "tradeoffs": ["...", "..."], "priceContext": "..." },
    { "tier": "best_value", "whyItFits": "...", "tradeoffs": ["...", "..."], "priceContext": "..." },
    { "tier": "upgrade", "whyItFits": "...", "tradeoffs": ["...", "..."], "priceContext": "..." }
  ]
}`;

  try {
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 2000,
      messages: [{ role: "user", content: prompt }],
    });
    const text = response.content[0]?.type === "text" ? response.content[0].text : "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON in response");
    return JSON.parse(jsonMatch[0]);
  } catch (err) {
    console.error("Match report copy generation failed:", err);
    return {
      expertSummary: "Here are RVs we think fit your situation. Each balances your lifestyle, budget, and tow setup differently — read the tradeoffs carefully before reaching out.",
      picks: picks.map((p) => ({
        tier: p.tier,
        whyItFits: `A ${p.listing.year} ${p.listing.make} ${p.listing.model} that fits your profile.`,
        tradeoffs: ["Confirm tow weight with the dealer.", "Inspect the unit in person before committing."],
        priceContext: p.listing.dealSavings > 0
          ? `Priced about $${p.listing.dealSavings.toLocaleString()} below market.`
          : `Priced near market value.`,
      })),
    };
  }
}

router.post("/match-report/generate", async (req, res) => {
  try {
    const raw = (req.body?.quiz ?? {}) as Record<string, unknown>;

    // Validate & sanitize inputs
    const driveType = raw.driveType === "towable" || raw.driveType === "drivable" || raw.driveType === "either"
      ? raw.driveType
      : "either";
    const rvType = typeof raw.rvType === "string" && (ALL_TYPES as readonly string[]).includes(raw.rvType)
      ? raw.rvType
      : null;
    const budgetMax = safeNum(raw.budgetMax, 5000, 2_000_000) ?? 100000;
    const budgetMin = safeNum(raw.budgetMin, 1000, budgetMax) ?? Math.max(10000, Math.floor(budgetMax * 0.3));
    const towCapacity = safeNum(raw.towCapacity, 1000, 50000) ?? undefined;
    const mustHaves = Array.isArray(raw.mustHaves)
      ? raw.mustHaves.filter((x): x is string => typeof x === "string").slice(0, 12)
      : [];

    const quiz: QuizAnswers = {
      useCase: typeof raw.useCase === "string" ? raw.useCase : undefined,
      travelers: typeof raw.travelers === "string" ? raw.travelers : undefined,
      hasKids: typeof raw.hasKids === "boolean" ? raw.hasKids : undefined,
      hasPets: typeof raw.hasPets === "boolean" ? raw.hasPets : undefined,
      driveType,
      rvType,
      towVehicle: typeof raw.towVehicle === "string" ? raw.towVehicle.slice(0, 200) : undefined,
      towCapacity,
      budgetMin,
      budgetMax,
      campingStyle: typeof raw.campingStyle === "string" ? raw.campingStyle : undefined,
      mustHaves,
      experience: typeof raw.experience === "string" ? raw.experience : undefined,
    };

    const inBudget = await fetchCandidates(quiz, budgetMin, budgetMax);

    if (inBudget.length === 0) {
      res.status(404).json({
        error: "no_matches",
        message: "We couldn't find RVs matching your criteria. Try widening your budget or RV type.",
      });
      return;
    }

    // Build pool of upgrade candidates (above budget)
    const upMin = Math.floor(budgetMax * 1.15);
    const upMax = Math.floor(Math.min(budgetMax * 1.5, 2_000_000));
    const upgradeCands = upMin < upMax ? await fetchCandidates(quiz, upMin, upMax) : [];

    // Pick distinct listings across tiers
    const usedIds = new Set<number>();

    // 1) Best overall — highest fit
    const scored = [...inBudget]
      .map((l) => ({ listing: l, score: scoreFit(l, quiz) }))
      .sort((a, b) => b.score - a.score);
    const bestOverall = scored[0]?.listing;
    if (bestOverall) usedIds.add(bestOverall.id);

    // 2) Best value — best deal score / highest savings, distinct from best overall
    const valueRanked = inBudget
      .filter((l) => !usedIds.has(l.id))
      .filter((l) => ["great_deal", "good_deal"].includes(l.dealScore) || l.dealSavings > 1000)
      .sort((a, b) => {
        const r = dealScoreRank(a.dealScore) - dealScoreRank(b.dealScore);
        if (r !== 0) return r;
        return b.dealSavings - a.dealSavings;
      });
    const bestValue = valueRanked[0]
      ?? scored.find((s) => !usedIds.has(s.listing.id))?.listing;
    if (bestValue) usedIds.add(bestValue.id);

    // 3) Upgrade — prefer above-budget pool, fallback to next-best in-budget, distinct
    const upgradeRanked = upgradeCands
      .filter((l) => !usedIds.has(l.id))
      .map((l) => ({ listing: l, score: scoreFit(l, { ...quiz, budgetMax: upMax }) }))
      .sort((a, b) => b.score - a.score);
    const upgrade = upgradeRanked[0]?.listing
      ?? scored.find((s) => !usedIds.has(s.listing.id))?.listing;
    if (upgrade) usedIds.add(upgrade.id);

    // Build picks list, only including tiers we actually have a distinct listing for
    const picks: { tier: string; listing: NormalizedListing }[] = [];
    if (bestOverall) picks.push({ tier: "best_overall", listing: bestOverall });
    if (bestValue && bestValue.id !== bestOverall?.id) picks.push({ tier: "best_value", listing: bestValue });
    if (upgrade && upgrade.id !== bestOverall?.id && upgrade.id !== bestValue?.id) {
      picks.push({ tier: "upgrade", listing: upgrade });
    }

    if (picks.length === 0) {
      res.status(404).json({
        error: "no_matches",
        message: "We couldn't find RVs matching your criteria. Try widening your budget or RV type.",
      });
      return;
    }

    const copy = await generateCopy(quiz, picks);

    const enrichedPicks = picks.map((p) => {
      const c = (copy.picks ?? []).find((x: { tier: string }) => x.tier === p.tier) ?? {};
      return {
        tier: p.tier,
        listing: p.listing,
        whyItFits: c.whyItFits ?? "",
        tradeoffs: c.tradeoffs ?? [],
        priceContext: c.priceContext ?? "",
      };
    });

    res.json({
      reportId: `report_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      generatedAt: new Date().toISOString(),
      quiz,
      expertSummary: copy.expertSummary ?? "",
      picks: enrichedPicks,
      totalConsidered: inBudget.length,
    });
  } catch (err) {
    console.error("Match report error:", err);
    res.status(500).json({ message: "Could not generate match report. Please try again." });
  }
});

export default router;
