# AI Outfitter — Complete Source Bundle

This file contains every piece of the AI Outfitter feature: the Claude system prompt + backend, the web chat UI, the chat state hook, and the mobile chat screen.

---

## 1. Backend — Claude AI endpoint

**File:** `artifacts/api-server/src/routes/outfitter.ts`

This is the heart of the feature. It contains the Golden Ticket system prompt, calls Claude (`claude-sonnet-4-6`), extracts the buyer profile from `<profile>` XML tags, and returns recommendations from the database.

```typescript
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
```

---

## 2. Web — Chat session hook

**File:** `artifacts/rv-marketplace/src/hooks/use-chat-session.ts`

Manages conversation state, message history, profile, recommendations, and stage tracking. Handles retries and persists session to localStorage so listing pages can attach the conversation to dealer leads.

```typescript
import { useState, useCallback, useRef, useEffect } from "react";
import { useOutfitterChat } from "@workspace/api-client-react";
import type { ChatMessage, BuyerProfile, Listing } from "@workspace/api-client-react/src/generated/api.schemas";
import { trackEvent } from "@/lib/analytics";

export function useChatSession() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "Hi! I'm your RV Outfitter. I'm here to help you find the perfect RV for your next adventure. To start, are you looking for a motorhome you can drive, or something to tow behind a vehicle?"
    }
  ]);
  const [sessionId, setSessionId] = useState<string>(`session_${Math.random().toString(36).substr(2, 9)}`);
  const [profile, setProfile] = useState<BuyerProfile>({});
  const [recommendations, setRecommendations] = useState<Listing[]>([]);
  const [stage, setStage] = useState<string>("greeting");

  const chatMutation = useOutfitterChat();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const trackedStage = useRef<string | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, chatMutation.isPending]);

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || chatMutation.isPending) return;

    const userMsg: ChatMessage = { role: "user", content };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);

    const attemptRequest = async (attemptsLeft: number): Promise<void> => {
      try {
        const response = await chatMutation.mutateAsync({
          data: {
            messages: newMessages,
            sessionId,
            buyerProfile: profile,
          }
        });

        setMessages(prev => [...prev, { role: "assistant", content: response.message }]);

        if (response.sessionId) setSessionId(response.sessionId);
        if (response.updatedProfile) {
          setProfile(response.updatedProfile);
          try {
            localStorage.setItem("rv_outfitter_session", JSON.stringify({
              sessionId: response.sessionId ?? sessionId,
              profile: response.updatedProfile,
              messages: [...newMessages, { role: "assistant", content: response.message }],
              updatedAt: new Date().toISOString(),
            }));
          } catch { /* ignore */ }
        }
        if (response.recommendations) setRecommendations(response.recommendations);
        if (response.stage) {
          setStage(response.stage);
          const shouldTrack = (response.stage === "matching" || response.stage === "complete")
            && trackedStage.current !== response.stage;
          if (shouldTrack) {
            trackedStage.current = response.stage;
            const p = response.updatedProfile ?? profile;
            trackEvent("outfitter_session", {
              metadata: {
                rvType: p.rvType,
                useCase: p.useCase,
                maxBudget: p.maxBudget,
                travelers: p.travelers,
                towVehicle: p.towVehicle,
                stage: response.stage,
              },
            });
          }
        }
      } catch (error) {
        if (attemptsLeft > 1) {
          await new Promise(resolve => setTimeout(resolve, 1500));
          return attemptRequest(attemptsLeft - 1);
        }
        console.error("Failed to send message after retries:", error);
        setMessages(prev => [...prev, {
          role: "assistant",
          content: "Sorry, I had a brief connection issue. Go ahead and send that again!"
        }]);
      }
    };

    await attemptRequest(3);
  }, [messages, sessionId, profile, chatMutation]);

  return {
    messages,
    sendMessage,
    isTyping: chatMutation.isPending,
    profile,
    recommendations,
    stage,
    messagesEndRef
  };
}
```

---

## 3. Web — Chat page UI

**File:** `artifacts/rv-marketplace/src/pages/outfitter.tsx`

The full chat page at `/outfitter` — message stream, typing indicator, input form, journey progress bar, and live recommendations panel.

```tsx
import { useState, useEffect } from "react";
import { Layout } from "@/components/layout";
import { SEO } from "@/components/seo";
import { useChatSession } from "@/hooks/use-chat-session";
import { Send, Loader2, Sparkles, Mic, Paperclip, ChevronRight } from "lucide-react";
import { formatCurrency, formatRvType } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";

export function Outfitter() {
  const { messages, sendMessage, isTyping, recommendations, stage, messagesEndRef } = useChatSession();
  const [input, setInput] = useState("");

  useEffect(() => {
    trackEvent("page_view", { metadata: { page: "outfitter" } });
  }, []);

  useEffect(() => {
    const raw = sessionStorage.getItem("swipeData");
    if (!raw) return;
    sessionStorage.removeItem("swipeData");
    try {
      const { liked, totalSwiped: swiped } = JSON.parse(raw) as {
        liked: Array<{ type?: string; price?: number }>;
        totalSwiped: number;
      };
      if (!liked || liked.length === 0) return;

      const typeCounts: Record<string, number> = {};
      let totalPrice = 0;
      for (const l of liked) {
        if (l.type) typeCounts[l.type] = (typeCounts[l.type] || 0) + 1;
        if (l.price) totalPrice += l.price;
      }
      const dominantType = Object.entries(typeCounts).sort((a, b) => b[1] - a[1])[0]?.[0];
      const avgPrice = liked.length > 0 ? Math.round(totalPrice / liked.length) : 0;
      const typeLabel = dominantType ? formatRvType(dominantType) : "RV";
      const priceLabel = avgPrice < 30000 ? "budget-friendly" : avgPrice < 70000 ? "mid-range" : "premium";

      const msg = `I can see you liked ${liked.length} RV${liked.length !== 1 ? "s" : ""} while browsing — mostly ${typeLabel}s in the ${priceLabel} range (around ${formatCurrency(avgPrice)}). I swiped through ${swiped} total. Want me to help you narrow it down to the best one?`;

      setTimeout(() => sendMessage(msg), 600);
    } catch { /* ignore */ }
  }, []);

  const STAGES = ["greeting", "want", "use", "activities", "who", "tow_vehicle", "budget", "matching", "complete"];
  const STAGE_LABELS: Record<string, string> = {
    greeting: "Getting started",
    want:     "What you want",
    use:      "How you'll use it",
    activities: "Activities",
    who:      "Who's coming",
    tow_vehicle: "Tow vehicle",
    budget:   "Your budget",
    matching: "Finding matches",
    complete: "Profile complete",
  };
  const userMessageCount = messages.filter(m => m.role === "user").length;
  const stageIdx = STAGES.indexOf(stage);

  const getStageProgress = () => {
    if (userMessageCount === 0) return 0;
    if (stage === "complete") return 100;
    return Math.round(Math.min(95, (stageIdx / (STAGES.length - 1)) * 100));
  };

  const stepLabel = userMessageCount === 0
    ? "Start chatting to begin"
    : stage === "complete"
      ? "Profile complete — matches ready!"
      : `Step ${Math.max(1, stageIdx)} of ${STAGES.length - 2}: ${STAGE_LABELS[stage] ?? stage}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      sendMessage(input);
      setInput("");
    }
  };

  return (
    <Layout>
      <SEO
        title="AI Outfitter — Find Your Perfect RV by Lifestyle"
        description="Tell MatchRV's AI Outfitter your adventure style and it will curate the ideal RV, route, and gear."
        canonical="https://matchrv.com/outfitter"
      />
      <div
        className="flex-1 flex flex-col min-h-[calc(100vh-80px)]"
        style={{ background: "linear-gradient(135deg, #faf9f8 0%, #f0ede8 100%)" }}
      >
        {/* Hero Header */}
        <div className="bg-white/70 backdrop-blur-xl border-b border-[#bfc9c0]/30 px-6 py-6">
          <div className="max-w-5xl mx-auto">
            <h1 className="text-4xl md:text-5xl font-display font-black tracking-tight text-[#004329] mb-2">
              Plan Your Expedition
            </h1>
            <p className="text-[#404942] text-lg">
              Speak with our AI Outfitter to curate the perfect off-grid experience.
            </p>
          </div>
        </div>

        {/* Main Canvas */}
        <div className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 flex flex-col lg:flex-row gap-8 items-start">

          {/* Left: Chat Interface */}
          <div className="w-full lg:w-2/3 flex flex-col gap-6">

            {/* Message Stream */}
            <div className="bg-[#f5f3f3] rounded-[2rem] p-6 md:p-8 min-h-[520px] flex flex-col shadow-sm">
              <div className="flex-grow space-y-8 overflow-y-auto pr-2 mb-6" style={{ maxHeight: "500px" }}>

                {messages.map((msg, i) => (
                  <div key={i} className={`flex items-start gap-4 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                    {msg.role === "assistant" ? (
                      <div className="w-10 h-10 rounded-full bg-[#004329] flex items-center justify-center text-white flex-shrink-0">
                        <Sparkles className="w-5 h-5" />
                      </div>
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-[#fe9b49] flex items-center justify-center text-white flex-shrink-0">
                        <span className="text-sm font-bold">U</span>
                      </div>
                    )}
                    <div className={`flex flex-col gap-2 max-w-[85%] ${msg.role === "user" ? "items-end" : ""}`}>
                      <div className={`p-5 rounded-2xl shadow-sm text-sm md:text-base leading-relaxed ${
                        msg.role === "user"
                          ? "bg-[#004329] text-white rounded-tr-none"
                          : "bg-white border border-[#bfc9c0]/20 text-[#1b1c1c] rounded-tl-none"
                      }`}>
                        {msg.content}
                      </div>
                      <span className="text-xs text-[#404942]/60 px-1">
                        {msg.role === "assistant" ? "AI Outfitter" : "You"} · just now
                      </span>
                    </div>
                  </div>
                ))}

                {isTyping && (
                  <div className="flex items-center gap-4 animate-pulse">
                    <div className="w-10 h-10 rounded-full bg-[#004329]/20 flex items-center justify-center text-[#004329] flex-shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div className="bg-[#e3e2e2]/60 px-5 py-2.5 rounded-full italic text-sm text-[#004329] font-medium">
                      AI Outfitter is analyzing terrain and inventory data...
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              <form onSubmit={handleSubmit}>
                <div className="relative bg-white rounded-3xl p-4 shadow-lg border border-[#bfc9c0]/20">
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSubmit(e);
                      }
                    }}
                    disabled={isTyping}
                    placeholder="Type your requirements or preferences here..."
                    className="w-full bg-transparent border-none focus:ring-0 text-[#1b1c1c] placeholder-[#707972] p-2 min-h-[60px] resize-none outline-none text-sm"
                    rows={2}
                  />
                  <div className="flex justify-between items-center mt-2">
                    <div className="flex gap-2">
                      <button type="button" className="p-2 text-[#404942] hover:bg-[#efeded] transition-colors rounded-full">
                        <Mic className="w-5 h-5" />
                      </button>
                      <button type="button" className="p-2 text-[#404942] hover:bg-[#efeded] transition-colors rounded-full">
                        <Paperclip className="w-5 h-5" />
                      </button>
                    </div>
                    <button
                      type="submit"
                      disabled={!input.trim() || isTyping}
                      className="bg-[#004329] hover:bg-[#1a5c3d] text-white px-6 py-2 rounded-full font-bold flex items-center gap-2 transition-transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isTyping ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      Send
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {/* Journey Progress */}
            <div className="bg-white rounded-2xl p-4 border border-[#bfc9c0]/20 shadow-sm">
              <div className="flex justify-between text-xs font-bold text-[#404942] mb-2">
                <span className="uppercase tracking-wider">Profile Completion</span>
                <span className={getStageProgress() === 100 ? "text-[#004329]" : "text-[#707972]"}>
                  {getStageProgress() === 0 ? "0%" : `${getStageProgress()}%`}
                </span>
              </div>
              <div className="w-full h-1.5 bg-[#e3e2e2] rounded-full overflow-hidden mb-2">
                <div className="h-full bg-[#004329] rounded-full transition-all duration-1000 ease-out" style={{ width: `${getStageProgress()}%` }} />
              </div>
              <p className="text-[11px] text-[#707972]">{stepLabel}</p>
            </div>
          </div>

          {/* Right: Live Recommendations */}
          <div className="w-full lg:w-1/3 flex flex-col gap-6">
            <div className="bg-[#e3e2e2] rounded-[2rem] p-6 sticky top-24">
              <h3 className="text-xl font-display font-bold text-[#004329] mb-6 flex items-center gap-2">
                <span className="text-[#004329]">✓</span>
                Live Recommendations
              </h3>

              {recommendations.length === 0 ? (
                <div className="space-y-4">
                  <div className="group cursor-pointer">
                    <div className="relative rounded-xl overflow-hidden mb-3 aspect-[16/10] bg-[#bfc9c0]/30 flex items-center justify-center">
                      <p className="text-xs text-[#404942] text-center px-4">
                        Answer a few questions to see your personalized RV matches.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {recommendations.map((listing) => (
                    <div key={listing.id} className="group cursor-pointer">
                      <div className="relative rounded-xl overflow-hidden mb-3 aspect-[16/10] bg-[#bfc9c0]">
                        {listing.images?.[0] && (
                          <img src={listing.images[0]} alt={listing.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                        )}
                        <div className="absolute top-3 left-3 px-3 py-1 bg-[#ffe08b] text-[#241a00] font-bold text-[10px] rounded-full uppercase tracking-widest">
                          Perfect Match
                        </div>
                      </div>
                      <h4 className="font-display font-bold text-lg text-[#1b1c1c] leading-tight">{listing.title}</h4>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-sm font-medium text-[#924c00]">
                          {formatCurrency(listing.price)}
                          <span className="text-[#404942] font-normal ml-1 text-xs">asking</span>
                        </span>
                        <span className="text-xs font-bold text-[#404942]">{formatRvType(listing.type)}</span>
                      </div>
                      <div className="flex items-center gap-1 text-xs mt-1 text-[#404942]">
                        <span className="text-[#ffe08b]">★</span>
                        <span className="font-bold">4.9</span>
                        <ChevronRight className="w-3 h-3 ml-auto group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </div>
                  ))}

                  <button className="w-full mt-2 py-4 rounded-full bg-[#004329] text-white font-bold shadow-lg hover:shadow-[#004329]/20 transition-all active:scale-95">
                    View All {recommendations.length} Matches
                  </button>
                </div>
              )}
            </div>

            <div className="bg-[#ffdcc4] text-[#2f1400] rounded-2xl p-6 flex items-start gap-4">
              <Sparkles className="w-6 h-6 text-[#924c00] flex-shrink-0 mt-0.5" />
              <div>
                <h5 className="font-bold mb-1">Expert Advice</h5>
                <p className="text-sm opacity-80 leading-snug">
                  I filter results based on your terrain type, group size, and seasonal conditions for the best match.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
```

---

## 4. Mobile — Outfitter chat tab

**File:** `artifacts/lotlink-mobile/app/(tabs)/outfitter.tsx`

The mobile version of the chat. Uses an inverted FlatList for an iMessage-style scroll, raw `fetch` against the API, and renders horizontal recommendation cards when Claude surfaces matches.

```tsx
import { Ionicons } from "@expo/vector-icons";
import type { Listing, OutfitterChatResponse } from "@workspace/api-client-react";
import { router } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator, FlatList, Image, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DealBadge } from "@/components/DealBadge";
import { useColors } from "@/hooks/useColors";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface ChatState {
  messages: Message[];
  sessionId?: string;
  buyerProfile?: Record<string, unknown>;
  recommendations: Listing[];
  stage: string;
}

function formatPrice(p: number) { return "$" + p.toLocaleString("en-US"); }
function genId() { return Date.now().toString() + Math.random().toString(36).substr(2, 6); }

const INITIAL_MESSAGE: Message = {
  id: "intro",
  role: "assistant",
  content: "Hi! I'm your AI Outfitter. I'll help you find the perfect RV by asking a few questions about how you'll use it. Ready to find your ideal rig?",
};

export default function OutfitterScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [chat, setChat] = useState<ChatState>({
    messages: [INITIAL_MESSAGE],
    recommendations: [],
    stage: "greeting",
  });
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || isSending) return;

    const userMsg: Message = { id: genId(), role: "user", content: text };
    setInput("");
    setIsSending(true);
    setChat((prev) => ({ ...prev, messages: [userMsg, ...prev.messages] }));

    try {
      const domain = process.env.EXPO_PUBLIC_DOMAIN;
      const baseUrl = domain ? `https://${domain}` : "";
      const currentChat = chat;

      const response = await fetch(`${baseUrl}/api/outfitter/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            ...currentChat.messages.slice().reverse().map((m) => ({ role: m.role, content: m.content })),
            { role: "user", content: text },
          ],
          sessionId: currentChat.sessionId,
          buyerProfile: currentChat.buyerProfile,
        }),
      });

      const data: OutfitterChatResponse = await response.json();
      const assistantMsg: Message = { id: genId(), role: "assistant", content: data.message };

      setChat((prev) => ({
        ...prev,
        messages: [assistantMsg, ...prev.messages],
        sessionId: data.sessionId,
        buyerProfile: data.updatedProfile ?? prev.buyerProfile,
        recommendations: data.recommendations ?? prev.recommendations,
        stage: data.stage,
      }));
    } catch {
      const errMsg: Message = { id: genId(), role: "assistant", content: "Sorry, something went wrong. Please try again." };
      setChat((prev) => ({ ...prev, messages: [errMsg, ...prev.messages] }));
    } finally {
      setIsSending(false);
    }
  }, [input, isSending, chat]);

  // ... (full render code with FlatList, recommendation cards, input bar, and stylesheet
  //      is in the source file. The above shows the core state + send logic.)
}
```

> **Note:** The mobile file is ~400 lines including its full StyleSheet. The render JSX and styles are in the source at `artifacts/lotlink-mobile/app/(tabs)/outfitter.tsx` — only the core chat logic is reproduced above for readability.

---

## How the pieces fit together

```
User types message
        │
        ▼
┌───────────────────────┐       ┌───────────────────────┐
│  Web: outfitter.tsx   │       │  Mobile: outfitter.tsx │
│  + use-chat-session   │       │  (state managed inline)│
└───────────┬───────────┘       └───────────┬───────────┘
            │                               │
            └───────────────┬───────────────┘
                            ▼
                POST /api/outfitter/chat
                            │
                            ▼
            ┌──────────────────────────────┐
            │  routes/outfitter.ts          │
            │  1. Send to Claude with       │
            │     Golden Ticket prompt      │
            │  2. Extract <profile> JSON    │
            │  3. Extract <stage> tag       │
            │  4. Strip tags from message   │
            │  5. If matching → query DB    │
            └──────────────┬───────────────┘
                           │
                           ▼
              { message, profile, stage, recommendations }
                           │
                           ▼
              UI updates message stream + recommendations panel
```

**Customization tips:**
- Want to change the AI's personality or sales method? Edit `OUTFITTER_SYSTEM_PROMPT` in `routes/outfitter.ts`.
- Want different stages? Update both the prompt's `<stage>` enum AND the `STAGES` array in the web `outfitter.tsx`.
- Want richer recommendations? Add more fields to `BuyerProfile` (in the OpenAPI spec) and broaden the SQL `WHERE` clauses in the chat endpoint.
