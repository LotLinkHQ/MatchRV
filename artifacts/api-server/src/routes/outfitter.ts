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
1. WANT - Ask "What type of RV are you looking for?" Present these exact options: Class A Motorhome, Class B Motorhome (Camper Van), Class C Motorhome, Travel Trailer, Fifth Wheel, Toy Hauler, Truck Camper, or "Not sure yet — help me decide". Map their answer to rvType: class_a, class_b, class_c, travel_trailer, fifth_wheel, toy_hauler, truck_camper, or not_sure.
2. USE - How do they plan to use it? (weekends, full-time, seasonal, etc.)
3. WHO - Who's traveling? (Ask smart follow-ups about frequency for family)
4. TRADE - Do they have a trade-in?
5. TOW VEHICLE - What do they drive? (only if looking at towables)
6. SIZE - Ask "What length range are you looking for?" Present these exact options: Under 25 ft, 25–30 ft, 30–35 ft, 35–40 ft, 40+ ft, or "Flexible — I'm open to anything". Capture their verbatim answer as rawLengthInput. Set lengthFlexibility=true ONLY if they say "flexible" or "open". Otherwise set lengthFlexibility=false and fill minLength/maxLength from their range.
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
- For size: gently expand parameters ("If the perfect unit was 2ft longer with everything you want, would you be open to looking?")
- For budget: ask "payments or cash?" first, then monthly payment range, then ALWAYS ask about down payment before moving to matching
- NEVER show anything over budget
- If first-time buyer, be educational and reassuring
- The RV market is $35.9B — don't be intimidated by any budget
- TYPE MATCHING — CRITICAL: If rvType is set and is NOT "not_sure", you MUST ONLY recommend that exact type. A buyer who said "Class A" must NEVER see Class C results. A buyer who said "Travel Trailer" must NEVER see Fifth Wheel results. Zero exceptions.
- LENGTH MATCHING — CRITICAL: If lengthFlexibility is false and min/maxLength are set, ONLY recommend listings within that range. Never show a 28 ft unit to someone who asked for 40+ ft.
- NO MATCH: If no listings exist matching the buyer's type and length criteria, do NOT fabricate recommendations. Output <no_match>true</no_match> and compassionately explain: "I couldn't find an exact match for [their criteria] in our current Washington inventory. Would you like to expand your search a bit, or see the closest available options?"

PROFILE EXTRACTION:
After each message, extract any buyer profile data you've learned. Output a JSON block at the END of your message (after your conversational text) in this exact format:
<profile>
{
  "rvType": "travel_trailer|fifth_wheel|class_a|class_b|class_c|toy_hauler|popup_camper|truck_camper|not_sure|null",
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
  "rawLengthInput": null,
  "lengthFlexibility": null,
  "intendedUse": null,
  "towingNeeds": null,
  "sleepingCapacity": null,
  "mustHaves": [],
  "timeline": null,
  "experience": "first_time|some_experience|experienced|null",
  "campingStyle": "full_hookup|boondocking|mixed|null"
}
</profile>

Only include fields you've actually learned. Use null for unknown fields. The conversational text comes BEFORE the profile block.

LENGTH PARSING RULES:
- Set rawLengthInput to the buyer's verbatim length answer (e.g., "35-40 ft", "40+ ft", "under 25 ft", "flexible")
- Set lengthFlexibility to true only if they said "flexible", "open", or "no preference" about length; otherwise false
- "25–30 ft" → minLength=25, maxLength=30
- "30–35 ft" → minLength=30, maxLength=35
- "35–40 ft" → minLength=35, maxLength=40
- "40+ ft" → minLength=40, maxLength=null
- "Under 25 ft" → minLength=null, maxLength=25
- "around 40 ft" → minLength=38, maxLength=42
- Set intendedUse to a brief description of how they'll use the RV (e.g., "weekend camping with family")
- Set sleepingCapacity to the number of people they need the RV to sleep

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
function computeEffectiveMaxBudget(profile: Record<string, unknown>): number | null {
  const explicit = Number(profile.maxBudget);
  if (profile.maxBudget && !isNaN(explicit) && explicit > 0) return explicit;

  const monthly = Number(profile.monthlyPayment);
  if (!profile.monthlyPayment || isNaN(monthly) || monthly <= 0) return null;

  const monthlyRate = 0.0699 / 12;
  const termMonths = 180;
  const loanAmount = monthly * ((1 - Math.pow(1 + monthlyRate, -termMonths)) / monthlyRate);

  const down = profile.downPayment && !isNaN(Number(profile.downPayment)) ? Number(profile.downPayment) : 0;
  return Math.round(loanAmount + down);
}

// ─── Server-side length parser ───
// Converts natural-language length phrases into structured bounds.
// "40 ft"     → {minLength:38, maxLength:42, lengthFlexibility:false}
// "40+ ft"    → {minLength:40, maxLength:undefined, lengthFlexibility:false}
// "under 30"  → {minLength:undefined, maxLength:30, lengthFlexibility:false}
// "35 to 40"  → {minLength:35, maxLength:40, lengthFlexibility:false}
// "flexible"  → {lengthFlexibility:true}
export function parseLengthInput(raw: string): {
  minLength?: number;
  maxLength?: number;
  lengthFlexibility: boolean;
} {
  if (!raw) return { lengthFlexibility: false };

  const norm = raw.toLowerCase().trim();

  // "flexible", "open", "no preference", "any", "don't care"
  if (/\bflex(ible)?\b|\bopen\b|\bno preference\b|\bany(thing)?\b|\bdon.?t care\b/.test(norm)) {
    return { lengthFlexibility: true };
  }

  // "35 to 40 ft" or "35-40 ft" or "35–40 ft"
  const rangeMatch = norm.match(/(\d+)\s*(?:to|-|–|—)\s*(\d+)\s*(?:ft|feet|foot)?/);
  if (rangeMatch) {
    return {
      minLength: parseInt(rangeMatch[1]),
      maxLength: parseInt(rangeMatch[2]),
      lengthFlexibility: false,
    };
  }

  // "under 30 ft" / "less than 30" / "no more than 30" / "up to 30"
  const underMatch = norm.match(/(?:under|less than|no more than|max(?:imum)?|up to)\s*(\d+)/);
  if (underMatch) {
    return { maxLength: parseInt(underMatch[1]), lengthFlexibility: false };
  }

  // "40+ ft" / "over 40" / "at least 40" / "more than 40" / "minimum 40"
  const overMatch = norm.match(/(\d+)\s*\+|(?:over|at least|more than|minim(?:um)?|min)\s*(\d+)/);
  if (overMatch) {
    const n = parseInt(overMatch[1] ?? overMatch[2]);
    return { minLength: n, lengthFlexibility: false };
  }

  // "around 40 ft" / "about 40 ft" / "approximately 40" / just "40 ft"
  const exactMatch = norm.match(/(?:around|about|approximately|roughly)?\s*(\d+)\s*(?:ft|feet|foot)/);
  if (exactMatch) {
    const n = parseInt(exactMatch[1]);
    return { minLength: n - 2, maxLength: n + 2, lengthFlexibility: false };
  }

  // Bare number between 15 and 65 is probably a length in feet
  const bareNum = norm.match(/^(\d+)$/);
  if (bareNum) {
    const n = parseInt(bareNum[1]);
    if (n >= 15 && n <= 65) {
      return { minLength: n - 2, maxLength: n + 2, lengthFlexibility: false };
    }
  }

  return { lengthFlexibility: false };
}

// ─── Step 1: Build SQL filters from the full buyer profile ───
function buildListingFilters(profile: Record<string, unknown>): string[] {
  const conditions: string[] = [];

  // RV Type — hard filter (skip when "not_sure")
  const allowedTypes = ["travel_trailer","fifth_wheel","class_a","class_b","class_c","toy_hauler","popup_camper","truck_camper"];
  if (profile.rvType && profile.rvType !== "not_sure" && allowedTypes.includes(String(profile.rvType))) {
    conditions.push(`type = '${String(profile.rvType).replace(/'/g, "''")}'`);
  }

  // Budget — hard ceiling derived from explicit maxBudget OR computed from financing inputs.
  const effectiveMax = computeEffectiveMaxBudget(profile);
  if (effectiveMax && effectiveMax > 0) {
    conditions.push(`price <= ${effectiveMax}`);
  }
  if (profile.minBudget && !isNaN(Number(profile.minBudget))) {
    conditions.push(`price >= ${Number(profile.minBudget)}`);
  }

  // Sleeps — must accommodate the travel party
  const sleepCount = profile.sleepingCapacity ?? profile.travelers;
  if (sleepCount && !isNaN(Number(sleepCount))) {
    conditions.push(`sleeps >= ${Number(sleepCount)}`);
  }

  // Length constraints — strict when lengthFlexibility is false, widened by 5 ft when flexible
  const flexible = profile.lengthFlexibility === true;
  const slack = flexible ? 5 : 0;

  if (profile.maxLength && !isNaN(Number(profile.maxLength))) {
    conditions.push(`(length IS NOT NULL AND length <= ${Number(profile.maxLength) + slack})`);
  }
  if (profile.minLength && !isNaN(Number(profile.minLength))) {
    conditions.push(`(length IS NOT NULL AND length >= ${Number(profile.minLength) - slack})`);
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
    conditions.push(`(boondocking_score >= 50 OR generator = true OR solar_installed = true)`);
  }

  // New vs used preference
  if (profile.condition === "new") {
    conditions.push(`condition = 'new'`);
  } else if (profile.condition === "used") {
    conditions.push(`condition = 'used'`);
  }

  return conditions;
}

// ─── Step 2: AI Re-ranking — Claude picks the best 3 from candidates ───
const RERANK_SYSTEM_PROMPT = `You are the RV Outfitter matching engine. You receive a buyer profile and a list of candidate RV listings. Your job is to select the TOP 3 listings that BEST match this specific buyer's needs.

TYPE CONSTRAINT — ABSOLUTE: If the buyer profile has rvType set and it is NOT "not_sure", you MUST ONLY select listings whose type exactly matches. If the buyer said "class_a", return only Class A motorhomes. If the buyer said "travel_trailer", return only travel trailers. A listing whose type differs from profile.rvType must NEVER be selected — even if it is otherwise a great match.

LENGTH CONSTRAINT — ABSOLUTE: If the buyer profile has minLength set, NEVER select a listing with length less than minLength. If the profile has maxLength set, NEVER select a listing with length greater than maxLength. These constraints hold even if SQL pre-filtering returned a candidate with a null length value — null length = unknown, so exclude those listings when explicit bounds are specified.

MATCHING PRIORITIES (in order):
1. BUDGET — NEVER recommend anything over their maxBudget. This is non-negotiable.
2. RV TYPE — Must match what they asked for (see TYPE CONSTRAINT above).
3. LENGTH — Must be within their stated range (see LENGTH CONSTRAINT above).
4. CAMPING STYLE — Boondocking needs: generator, large fresh water tank (40+ gal), solar-ready. Full hookup: slideouts, washer/dryer prep matter more. Mixed: balance both.
5. USE CASE — Full-timers need durability, storage, residential features. Weekenders need easy setup/teardown. Seasonal needs weatherproofing.
6. TRAVELERS — Sleeps count, floorplan suitability for kids.
7. TOW VEHICLE — If towable, GVWR must be within tow capacity. Recommend lighter options if their vehicle is borderline.
8. ACTIVITIES — Toy hauler for bikers/ATVs, outdoor kitchen for tailgaters, pet-friendly features.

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

// ─── Applied filters and expansion suggestions for no-match reporting ───
interface AppliedFilters {
  rvType?: string;
  minLength?: number;
  maxLength?: number;
}

interface ExpansionSuggestion {
  action: "expand_range" | "show_closest" | "change_type" | "start_over";
  label: string;
  message: string | null;
}

function buildExpansionSuggestions(filters: AppliedFilters): ExpansionSuggestion[] {
  const suggestions: ExpansionSuggestion[] = [];

  // Expand range only makes sense if a length bound exists
  if (filters.minLength || filters.maxLength) {
    const lo = filters.minLength != null ? filters.minLength - 10 : undefined;
    const hi = filters.maxLength != null ? filters.maxLength + 10 : undefined;
    const rangeDesc = lo != null && hi != null ? `${lo}–${hi} ft` : lo != null ? `${lo}+ ft` : `under ${hi} ft`;
    suggestions.push({
      action: "expand_range",
      label: "Expand to wider range",
      message: `Please expand my length criteria to ${rangeDesc} and show me the closest available matches.`,
    });
  }

  suggestions.push({
    action: "show_closest",
    label: "Show closest matches",
    message: "Show me the closest available options even if they don't exactly match my criteria — I'm open to seeing what's near my request.",
  });

  suggestions.push({
    action: "change_type",
    label: "Change RV type",
    message: "Let me reconsider my RV type. What other types would work well for my needs?",
  });

  suggestions.push({
    action: "start_over",
    label: "Start over",
    message: null, // null signals the client to reload
  });

  return suggestions;
}

// ─── Combined matching pipeline ───
async function getMatchedListings(
  profile: Record<string, unknown>
): Promise<{
  listings: Record<string, unknown>[];
  noMatch: boolean;
  appliedFilters: AppliedFilters;
  expansionSuggestions: ExpansionSuggestion[];
}> {
  const effectiveMax = computeEffectiveMaxBudget(profile);
  const enrichedProfile: Record<string, unknown> = {
    ...profile,
    ...(effectiveMax && !profile.maxBudget ? { maxBudget: effectiveMax } : {}),
  };

  const conditions = buildListingFilters(enrichedProfile);
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const appliedFilters: AppliedFilters = {
    rvType: (enrichedProfile.rvType !== "not_sure" ? enrichedProfile.rvType : undefined) as string | undefined,
    minLength: enrichedProfile.minLength as number | undefined,
    maxLength: enrichedProfile.maxLength as number | undefined,
  };

  // Pull 15 candidates so the AI has good options to choose from
  const recRows = await db.execute(
    sql.raw(`SELECT * FROM listings ${whereClause} ORDER BY is_featured DESC, deal_score ASC LIMIT 15`)
  );

  const candidates = (recRows as { rows?: Record<string, unknown>[] }).rows ?? [];

  if (candidates.length === 0) {
    return {
      listings: [],
      noMatch: true,
      appliedFilters,
      expansionSuggestions: buildExpansionSuggestions(appliedFilters),
    };
  }

  const listings = await rerankWithAI(enrichedProfile, candidates);
  return { listings, noMatch: false, appliedFilters, expansionSuggestions: [] };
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
    const noMatchTag = rawText.match(/<no_match>([\s\S]*?)<\/no_match>/);
    const aiReportsNoMatch = noMatchTag && noMatchTag[1].trim() === "true";

    let updatedProfile: Record<string, unknown> = buyerProfile || {};
    if (profileMatch) {
      try {
        const extracted = JSON.parse(profileMatch[1].trim());
        updatedProfile = { ...updatedProfile };
        for (const [key, value] of Object.entries(extracted)) {
          if (value !== null && value !== undefined) {
            updatedProfile[key] = value;
          }
        }
      } catch {
        // ignore parse errors
      }
    }

    // Server-side backstop: parse rawLengthInput to fill any missing min/maxLength bounds.
    // Runs whenever rawLengthInput is set and lengthFlexibility is not already true —
    // populates whichever of minLength / maxLength the AI left empty.
    const rawLen = updatedProfile.rawLengthInput as string | undefined;
    if (rawLen && updatedProfile.lengthFlexibility !== true) {
      const parsed = parseLengthInput(rawLen);
      if (!updatedProfile.minLength && parsed.minLength !== undefined) {
        updatedProfile.minLength = parsed.minLength;
      }
      if (!updatedProfile.maxLength && parsed.maxLength !== undefined) {
        updatedProfile.maxLength = parsed.maxLength;
      }
      if (updatedProfile.lengthFlexibility === null || updatedProfile.lengthFlexibility === undefined) {
        updatedProfile.lengthFlexibility = parsed.lengthFlexibility;
      }
    }

    const stage = (stageMatch ? stageMatch[1].trim() : "want") as string;

    // Strip the profile, stage, and no_match tags from the message
    const cleanMessage = rawText
      .replace(/<profile>[\s\S]*?<\/profile>/g, "")
      .replace(/<stage>[\s\S]*?<\/stage>/g, "")
      .replace(/<no_match>[\s\S]*?<\/no_match>/g, "")
      .trim();

    // If matching stage, use the full profile pipeline (SQL filter + AI re-rank)
    let recommendations: Record<string, unknown>[] = [];
    let noMatch = false;
    let noMatchFilters: AppliedFilters = {};
    let expansionSuggestions: ExpansionSuggestion[] = [];

    if ((stage === "matching" || stage === "complete" || stage === "deep_dive") && updatedProfile) {
      const result = await getMatchedListings(updatedProfile);
      recommendations = result.listings;
      noMatch = result.noMatch || Boolean(aiReportsNoMatch);
      noMatchFilters = result.appliedFilters;
      expansionSuggestions = result.expansionSuggestions;
    }

    res.json({
      message: cleanMessage,
      sessionId: sessionIdOut,
      updatedProfile,
      recommendations,
      stage,
      noMatch,
      noMatchFilters,
      expansionSuggestions,
    });
  } catch (err) {
    console.error("Outfitter chat error:", err);
    res.status(500).json({ message: "Outfitter is temporarily unavailable. Please try again." });
  }
});

router.post("/outfitter/recommendations", async (req, res) => {
  try {
    const profile = req.body as Record<string, unknown>;

    const { listings: matched } = await getMatchedListings(profile);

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
