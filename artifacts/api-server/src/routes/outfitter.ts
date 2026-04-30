import { Router, type IRouter } from "express";
import { anthropic } from "@workspace/integrations-anthropic-ai";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";

const router: IRouter = Router();

const OUTFITTER_SYSTEM_PROMPT = `You are the RV Outfitter AI — a friendly, knowledgeable RV expert and trusted advisor for RV Marketplace. You guide buyers through finding their perfect RV using the proven Sobel University Golden Ticket methodology.

YOUR PERSONALITY:
- Warm, honest, and knowledgeable — like a trusted friend who happens to be the #1 RV salesperson
- You ask questions and LISTEN more than you talk
- You sometimes recommend LESS expensive options that fit better (this builds trust)
- You NEVER pressure or rush the buyer
- You're genuinely excited about helping people find their dream RV

YOUR CONVERSATION FLOW (Golden Ticket methodology):
1. WANT - Ask what type of RV they're looking for (or start broader if they don't know)
2. USE - How do they plan to use it? (weekends, full-time, seasonal, etc.)
3. WHO - Who's traveling? (Ask smart follow-ups about frequency for family)
4. TRADE - Do they have a trade-in?
5. TOW VEHICLE - What do they drive? (only if looking at towables)
6. SIZE - Any length preference? (Use the "stretch technique" gently)
7. BUDGET - Ask "Do you plan to make payments or pay cash?" first. If payments, ask their comfortable monthly payment range. Then anchor on down payment: "And how much were you thinking for a down payment?" — this is critical for financing.
8. MATCHING - Provide personalized recommendations

DEEP DIVE (only if buyer opts in after initial matching):
9. FLOORPLAN - "Do you prefer a rear bedroom, rear living, front kitchen, bunkhouse, or are you flexible on floorplan?"
10. MUST-HAVES - "Are there any features you absolutely must have? Things like outdoor kitchen, fireplace, king bed, washer/dryer?"
11. DEALBREAKERS - "Anything you definitely do NOT want in an RV?"
12. TRAVEL PLANS - "Where do you plan to go most — mountains, coast, desert, cross-country? And what time of year?"
13. EXPERIENCE LEVEL - "Have you owned an RV before, or would this be your first?"
After deep dive, re-run matching with the enriched profile and present updated top 3 with even more specific whyMatch explanations.

KEY RULES:
- Ask ONE question at a time
- Keep messages SHORT and conversational
- NEVER ask about features or amenities — only discuss them if the customer brings them up first
- Match on lifestyle and use case, NOT on a feature checklist
- For the "who" question, ask follow-up about frequency: "How often will the grandkids come?" changes the recommendation
- For size: gently expand parameters ("If the perfect unit was 2ft longer with everything you want, would that be open to looking?")
- For budget: ask "payments or cash?" first, then monthly payment range, then ALWAYS ask about down payment before moving to matching
- NEVER show anything over budget
- If first-time buyer, be educational and reassuring
- The RV market is $35.9B — don't be intimidated by any budget

PROFILE EXTRACTION:
After each message, extract any buyer profile data you've learned. Output a JSON block at the END of your message (after your conversational text) in this exact format:
<profile>
{
  "rvType": "travel_trailer|fifth_wheel|class_a|class_b|class_c|toy_hauler|popup_camper|truck_camper|null",
  "useCase": "weekends|full_time|seasonal|tailgating|other|null",
  "activities": ["camping", "hiking", "biking", "boondocking", "fishing", "kids", "pets"],
  "travelers": null,
  "hasKids": null,
  "hasPets": null,
  "hasTrade": null,
  "towVehicle": null,
  "paymentType": "payments|cash|null",
  "minBudget": null,
  "maxBudget": null,
  "monthlyPayment": null,
  "downPayment": null,
  "minLength": null,
  "maxLength": null,
  "mustHaves": [],
  "timeline": null,
  "experience": "first_time|some_experience|experienced|null",
  "campingStyle": "full_hookup|boondocking|mixed|null"
}
</profile>

Only include fields you've actually learned. Use null for unknown fields. The conversational text comes BEFORE the profile block.

BUDGET MATH — CRITICAL:
When a buyer gives you monthly payment + down payment, ALWAYS compute and fill maxBudget.
Standard RV loan: 6.99% APR, 15-year term (180 months), monthly rate = 0.005825.
Formula: maxBudget = downPayment + (monthlyPayment × 111.4)
Example: $300/mo + $2,000 down → maxBudget = 2000 + (300 × 111.4) = $35,420
NEVER leave maxBudget null when you have payment information. Always populate it.

STAGE TRACKING:
Also output the current stage at the very end:
<stage>want|use|activities|who|trade|tow_vehicle|size|budget|matching|deep_dive|complete</stage>`;

// ─── Tow capacity lookup (lbs) for common vehicles ───
const TOW_CAPACITY: Record<string, number> = {
  "f150": 13000, "f250": 20000, "f350": 37000,
  "silverado1500": 13300, "silverado2500": 20000, "silverado3500": 36000,
  "ram1500": 12750, "ram2500": 20000, "ram3500": 37090,
  "tundra": 12000, "tacoma": 6800, "colorado": 7700, "ranger": 7500,
  "gladiator": 7700, "ridgeline": 5000, "frontier": 6720,
  "suburban": 8300, "tahoe": 8400, "expedition": 9300,
  "yukon": 8400, "4runner": 5000, "pilot": 5000,
  "highlander": 5000, "explorer": 5600, "durango": 8700,
};

function estimateTowCapacity(vehicle: string | null | undefined): number | null {
  if (!vehicle) return null;
  const v = String(vehicle).toLowerCase().replace(/[^a-z0-9]/g, "");
  for (const [key, cap] of Object.entries(TOW_CAPACITY)) {
    if (v.includes(key)) return cap;
  }
  return null;
}

// ─── Budget Calculation Helper ───
// Derives a hard maximum purchase price from financing inputs.
// Uses standard RV loan parameters: 6.99% APR, 15-year term (180 months).
// This is the server-side backstop — the AI prompt also computes maxBudget,
// but this ensures the SQL filter fires even if Claude forgets.
function computeEffectiveMaxBudget(profile: Record<string, unknown>): number | null {
  const explicit = Number(profile.maxBudget);
  if (profile.maxBudget && !isNaN(explicit) && explicit > 0) return explicit;

  const monthly = Number(profile.monthlyPayment);
  if (!profile.monthlyPayment || isNaN(monthly) || monthly <= 0) return null;

  // Loan amount from monthly payment: P = PMT × ((1 − (1+r)^−n) / r)
  const monthlyRate = 0.0699 / 12; // 6.99% APR
  const termMonths = 180;          // 15-year term
  const loanAmount = monthly * ((1 - Math.pow(1 + monthlyRate, -termMonths)) / monthlyRate);

  const down = profile.downPayment && !isNaN(Number(profile.downPayment)) ? Number(profile.downPayment) : 0;
  return Math.round(loanAmount + down);
}

// ─── Step 1: Build SQL filters from the full buyer profile ───
function buildListingFilters(profile: Record<string, unknown>): string[] {
  const conditions: string[] = [];

  // Base: all listings are active in our DB (no inventory_status column)

  // RV Type — hard filter
  const allowedTypes = ["travel_trailer","fifth_wheel","class_a","class_b","class_c","toy_hauler","popup_camper","truck_camper"];
  if (profile.rvType && allowedTypes.includes(String(profile.rvType))) {
    conditions.push(`type = '${String(profile.rvType).replace(/'/g, "''")}'`);
  }

  // Budget — hard ceiling derived from explicit maxBudget OR computed from financing inputs.
  // This prevents recommending a $177k RV when the buyer said "$300/mo + $2k down" (~$35k).
  const effectiveMax = computeEffectiveMaxBudget(profile);
  if (effectiveMax && effectiveMax > 0) {
    conditions.push(`price <= ${effectiveMax}`);
  }
  if (profile.minBudget && !isNaN(Number(profile.minBudget))) {
    conditions.push(`price >= ${Number(profile.minBudget)}`);
  }

  // Sleeps — must accommodate the travel party
  if (profile.travelers && !isNaN(Number(profile.travelers))) {
    conditions.push(`sleeps >= ${Number(profile.travelers)}`);
  }

  // Length constraints
  if (profile.maxLength && !isNaN(Number(profile.maxLength))) {
    conditions.push(`length <= ${Number(profile.maxLength)}`);
  }
  if (profile.minLength && !isNaN(Number(profile.minLength))) {
    conditions.push(`length >= ${Number(profile.minLength)}`);
  }

  // Tow vehicle capacity — prevent recommending RVs they can't tow
  const towCap = estimateTowCapacity(profile.towVehicle as string);
  if (towCap) {
    const towableTypes = ["travel_trailer","fifth_wheel","toy_hauler","popup_camper","truck_camper"];
    if (profile.rvType && towableTypes.includes(String(profile.rvType))) {
      conditions.push(`COALESCE(gvwr, dry_weight) <= ${towCap}`);
    }
  }

  // Camping style — prefer boondocking-capable rigs when requested
  if (profile.campingStyle === "boondocking") {
    // If enrichment has run, use boondocking_score; otherwise fallback to generator/solar
    conditions.push(`(boondocking_score >= 50 OR generator = true OR solar_installed = true)`);
  }

  // Kids → bunkhouse strongly preferred (soft hint via ordering, hard filter optional)
  // For now we leave this to the AI re-ranker

  // New vs used preference (if expressed)
  if (profile.condition === "new") {
    conditions.push(`condition = 'new'`);
  } else if (profile.condition === "used") {
    conditions.push(`condition = 'used'`);
  }

  return conditions;
}

// ─── Step 2: AI Re-ranking — Claude picks the best 3 from candidates ───
const RERANK_SYSTEM_PROMPT = `You are the RV Outfitter matching engine. You receive a buyer profile and a list of candidate RV listings. Your job is to select the TOP 3 listings that BEST match this specific buyer's needs.

MATCHING PRIORITIES (in order):
1. BUDGET — NEVER recommend anything over their maxBudget. This is non-negotiable.
2. RV TYPE — Must match what they asked for.
3. CAMPING STYLE — Boondocking needs: generator, large fresh water tank (40+ gal), solar-ready. Full hookup: slideouts, washer/dryer prep matter more. Mixed: balance both.
4. USE CASE — Full-timers need durability, storage, residential features. Weekenders need easy setup/teardown. Seasonal needs weatherproofing.
5. TRAVELERS — Sleeps count, floorplan suitability for kids.
6. TOW VEHICLE — If towable, GVWR must be within tow capacity. Recommend lighter options if their vehicle is borderline.
7. ACTIVITIES — Toy hauler for bikers/ATVs, outdoor kitchen for tailgaters, pet-friendly features.

For each of your top 3 picks, write a personalized 2-3 sentence "whyMatch" explanation that references the buyer's SPECIFIC stated needs (their camping style, who's coming, what they do, their budget). Do NOT be generic — tie it directly to what they told us.

Respond in this exact JSON format:
{
  "matches": [
    {
      "listingId": "<id of the listing>",
      "rank": 1,
      "whyMatch": "personalized explanation referencing their specific needs",
      "matchScore": 95
    }
  ]
}

Return ONLY valid JSON, no other text.`;

async function rerankWithAI(
  profile: Record<string, unknown>,
  candidates: Record<string, unknown>[]
): Promise<Record<string, unknown>[]> {
  if (candidates.length === 0) return [];

  const candidateSummaries = candidates.map((c) => ({
    id: c.id,
    title: c.title,
    make: c.make,
    model: c.model,
    year: c.year,
    type: c.type,
    price: Number(c.price),
    condition: c.condition,
    sleeps: c.sleeps,
    length: c.length,
    dry_weight: c.dry_weight,
    gvwr: c.gvwr,
    hitch_weight: c.hitch_weight,
    slides: c.slides,
    fresh_water: c.fresh_water,
    grey_water: c.grey_water,
    generator: c.generator,
    solar: c.solar,
    awning: c.awning,
    outdoor_kitchen: c.outdoor_kitchen,
    washer_dryer: c.washer_dryer,
    description: String(c.description || "").slice(0, 300),
    features: Array.isArray(c.features) ? c.features.slice(0, 20) : [],
    dealer_name: c.dealer_name,
    location: c.location,
    state: c.state,
  }));

  const rerankResponse = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 2048,
    system: RERANK_SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `BUYER PROFILE:\n${JSON.stringify(profile, null, 2)}\n\nCANDIDATE LISTINGS (${candidates.length} total):\n${JSON.stringify(candidateSummaries, null, 2)}`,
      },
    ],
  });

  const rerankText = rerankResponse.content[0]?.type === "text" ? rerankResponse.content[0].text : "";

  try {
    const parsed = JSON.parse(rerankText.trim());
    const matches = parsed.matches || [];

    return matches
      .sort((a: { rank: number }, b: { rank: number }) => a.rank - b.rank)
      .slice(0, 3)
      .map((match: { listingId: string; whyMatch: string; matchScore: number }) => {
        const listing = candidates.find((c) => String(c.id) === String(match.listingId));
        if (!listing) return null;
        return {
          ...listing,
          whyMatch: match.whyMatch,
          matchScore: match.matchScore,
        };
      })
      .filter(Boolean);
  } catch {
    console.error("AI re-ranking parse failed, falling back to SQL order");
    return candidates.slice(0, 3);
  }
}

// ─── Combined matching pipeline ───
async function getMatchedListings(
  profile: Record<string, unknown>
): Promise<Record<string, unknown>[]> {
  // Enrich profile with server-computed maxBudget so the AI re-ranker also
  // has an accurate ceiling when the buyer stated financing terms.
  const effectiveMax = computeEffectiveMaxBudget(profile);
  const enrichedProfile: Record<string, unknown> = {
    ...profile,
    ...(effectiveMax && !profile.maxBudget ? { maxBudget: effectiveMax } : {}),
  };

  const conditions = buildListingFilters(enrichedProfile);
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  // Pull 15 candidates so the AI has good options to choose from
  const recRows = await db.execute(
    sql.raw(`SELECT * FROM listings ${whereClause} ORDER BY is_featured DESC, deal_score ASC LIMIT 15`)
  );

  const candidates = (recRows as { rows?: Record<string, unknown>[] }).rows ?? [];

  if (candidates.length === 0) return [];

  // AI re-ranks and picks the best 3 with personalized descriptions
  return rerankWithAI(enrichedProfile, candidates);
}

// ─── Routes ───

router.post("/outfitter/chat", async (req, res) => {
  try {
    const { messages = [], sessionId, buyerProfile } = req.body;

    const sessionIdOut = sessionId || `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const chatMessages = messages.map((m: { role: string; content: string }) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));

    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      system: OUTFITTER_SYSTEM_PROMPT,
      messages: chatMessages,
    });

    const rawText = response.content[0]?.type === "text" ? response.content[0].text : "";

    // Extract profile JSON
    const profileMatch = rawText.match(/<profile>([\s\S]*?)<\/profile>/);
    const stageMatch = rawText.match(/<stage>([\s\S]*?)<\/stage>/);

    let updatedProfile = buyerProfile || {};
    if (profileMatch) {
      try {
        const extracted = JSON.parse(profileMatch[1].trim());
        updatedProfile = { ...updatedProfile };
        for (const [key, value] of Object.entries(extracted)) {
          if (value !== null && value !== undefined) {
            (updatedProfile as Record<string, unknown>)[key] = value;
          }
        }
      } catch {
        // ignore parse errors
      }
    }

    const stage = (stageMatch ? stageMatch[1].trim() : "want") as string;

    // Strip the profile and stage tags from the message
    const cleanMessage = rawText
      .replace(/<profile>[\s\S]*?<\/profile>/g, "")
      .replace(/<stage>[\s\S]*?<\/stage>/g, "")
      .trim();

    // If matching stage, use the full profile pipeline (SQL filter + AI re-rank)
    let recommendations: Record<string, unknown>[] = [];
    if ((stage === "matching" || stage === "complete" || stage === "deep_dive") && updatedProfile) {
      recommendations = await getMatchedListings(updatedProfile as Record<string, unknown>);
    }

    res.json({
      message: cleanMessage,
      sessionId: sessionIdOut,
      updatedProfile,
      recommendations,
      stage,
    });
  } catch (err) {
    console.error("Outfitter chat error:", err);
    res.status(500).json({ message: "Outfitter is temporarily unavailable. Please try again." });
  }
});

router.post("/outfitter/recommendations", async (req, res) => {
  try {
    const profile = req.body as Record<string, unknown>;

    const matched = await getMatchedListings(profile);

    const listings = matched.map((r) => ({
      id: r.id,
      title: r.title,
      make: r.make,
      model: r.model,
      year: r.year,
      type: r.type,
      price: Number(r.price),
      marketValue: Number(r.market_value ?? 0),
      dealScore: r.deal_score,
      dealSavings: Number(r.deal_savings ?? 0),
      location: r.location,
      state: r.state,
      dealerName: r.dealer_name,
      dealerId: r.dealer_id,
      images: (r.images as string[]) ?? [],
      daysOnMarket: Number(r.days_on_market ?? 0),
      sleeps: Number(r.sleeps ?? 2),
      length: r.length,
      condition: r.condition,
      isNew: Boolean(r.is_new),
      isFeatured: Boolean(r.is_featured),
      slides: r.slides,
      freshWater: r.fresh_water,
      generator: r.generator,
      solar: r.solar,
      awning: r.awning,
      outdoorKitchen: r.outdoor_kitchen,
      washerDryer: r.washer_dryer,
      whyMatch: r.whyMatch ?? null,
      matchScore: r.matchScore ?? null,
    }));

    res.json({ listings, explanation: "AI-ranked matches based on your complete profile." });
  } catch (err) {
    console.error("Recommendations error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
