import { Router, type IRouter } from "express";
import { anthropic } from "@workspace/integrations-anthropic-ai";
import { db, listingsTable } from "@workspace/db";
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

STAGE TRACKING:
Also output the current stage at the very end:
<stage>want|use|activities|who|trade|tow_vehicle|size|budget|matching|complete</stage>`;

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
        // Merge: only update non-null values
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

    // If we're in the matching stage, fetch recommendations
    let recommendations: Record<string, unknown>[] = [];
    if ((stage === "matching" || stage === "complete") && updatedProfile) {
      const profile = updatedProfile as Record<string, unknown>;
      const conditions: string[] = [];

      // Safe: rvType is constrained to known enum values from the AI system prompt
      const allowedTypes = ["travel_trailer","fifth_wheel","class_a","class_b","class_c","toy_hauler","popup_camper","truck_camper"];
      if (profile.rvType && allowedTypes.includes(String(profile.rvType))) {
        conditions.push(`type = '${String(profile.rvType).replace(/'/g, "''")}'`);
      }
      if (profile.maxBudget && !isNaN(Number(profile.maxBudget))) {
        conditions.push(`price <= ${Number(profile.maxBudget)}`);
      }
      if (profile.minBudget && !isNaN(Number(profile.minBudget))) {
        conditions.push(`price >= ${Number(profile.minBudget)}`);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
      const recRows = await db.execute(
        sql.raw(`SELECT * FROM listings ${whereClause} ORDER BY is_featured DESC, deal_score ASC LIMIT 3`)
      );

      recommendations = (recRows as { rows?: Record<string, unknown>[] }).rows ?? [];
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

    const conditions: string[] = [];

    const allowedTypes = ["travel_trailer","fifth_wheel","class_a","class_b","class_c","toy_hauler","popup_camper","truck_camper"];
    if (profile.rvType && allowedTypes.includes(String(profile.rvType))) {
      conditions.push(`type = '${String(profile.rvType).replace(/'/g, "''")}'`);
    }
    if (profile.maxBudget && !isNaN(Number(profile.maxBudget))) {
      conditions.push(`price <= ${Number(profile.maxBudget)}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const rows = await db.execute(
      sql.raw(`SELECT * FROM listings ${whereClause} ORDER BY deal_score ASC LIMIT 6`)
    );

    const listings = ((rows as { rows?: Record<string, unknown>[] }).rows ?? []).map((r) => ({
      id: r.id,
      title: r.title,
      make: r.make,
      model: r.model,
      year: r.year,
      type: r.type,
      price: Number(r.price),
      marketValue: Number(r.market_value),
      dealScore: r.deal_score,
      dealSavings: Number(r.deal_savings ?? 0),
      location: r.location,
      state: r.state,
      dealerName: r.dealer_name,
      dealerId: r.dealer_id,
      images: (r.images as string[]) ?? [],
      daysOnMarket: Number(r.days_on_market ?? 0),
      sleeps: Number(r.sleeps ?? 2),
      condition: r.condition,
      isNew: Boolean(r.is_new),
      isFeatured: Boolean(r.is_featured),
    }));

    res.json({ listings, explanation: "Based on your profile, these are your best matches." });
  } catch (err) {
    console.error("Recommendations error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
