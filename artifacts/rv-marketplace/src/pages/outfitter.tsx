import { useState, useEffect } from "react";
import { Layout } from "@/components/layout";
import { SEO } from "@/components/seo";
import { useChatSession } from "@/hooks/use-chat-session";
import { Send, Loader2, Sparkles, Mic, Paperclip, ChevronRight, Heart, Share2, ExternalLink, Search, AlertTriangle, RefreshCw } from "lucide-react";
import { formatCurrency, formatRvType } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";
import { useAppAuth } from "@/contexts/auth-context";
import type { BuyerProfile } from "@workspace/api-client-react/src/generated/api.schemas";
import type { ExpansionSuggestion } from "@/hooks/use-chat-session";

// ── Client-side budget helper (mirrors server formula) ──────────────────────
function computeMaxBudget(prof: BuyerProfile): number | null {
  if (prof.maxBudget) return prof.maxBudget;
  if (prof.monthlyPayment) {
    const r = 0.0699 / 12;
    const n = 180;
    const loan = prof.monthlyPayment * ((1 - Math.pow(1 + r, -n)) / r);
    return Math.round(loan + (prof.downPayment ?? 0));
  }
  return null;
}

// ── Match reason badges for a listing vs buyer profile ──────────────────────
function getMatchBadges(listing: Record<string, unknown>, prof: BuyerProfile): string[] {
  const badges: string[] = [];

  if (prof.rvType && prof.rvType !== "not_sure" && listing.type === prof.rvType) {
    badges.push(`${formatRvType(prof.rvType)} ✓`);
  }

  if (listing.length != null) {
    const l = Number(listing.length);
    const hasRange = prof.minLength || prof.maxLength;
    if (hasRange) {
      const minOk = !prof.minLength || l >= prof.minLength - 1;
      const maxOk = !prof.maxLength || l <= prof.maxLength + 1;
      if (minOk && maxOk) badges.push(`${l.toFixed(0)} ft ✓`);
    }
  }

  const maxB = computeMaxBudget(prof);
  if (maxB && Number(listing.price) <= maxB) badges.push("Within budget ✓");

  const needed = prof.sleepingCapacity ?? prof.travelers;
  if (needed && Number(listing.sleeps) >= Number(needed)) {
    badges.push(`Sleeps ${listing.sleeps} ✓`);
  }

  if (prof.useCase && prof.useCase !== "other") {
    const useCaseLabel: Record<string, string> = {
      weekends: "Weekend-ready ✓",
      full_time: "Full-time ✓",
      seasonal: "Seasonal ✓",
      tailgating: "Tailgating ✓",
    };
    const label = useCaseLabel[prof.useCase];
    if (label) badges.push(label);
  }

  return badges.slice(0, 4);
}

// ── RV type options ──────────────────────────────────────────────────────────
const RV_TYPES = [
  { label: "Class A Motorhome",          value: "class_a",        msg: "I'm looking for a Class A Motorhome" },
  { label: "Class B (Camper Van)",        value: "class_b",        msg: "I'm looking for a Class B Motorhome (Camper Van)" },
  { label: "Class C Motorhome",          value: "class_c",        msg: "I'm looking for a Class C Motorhome" },
  { label: "Travel Trailer",             value: "travel_trailer", msg: "I'm looking for a Travel Trailer" },
  { label: "Fifth Wheel",               value: "fifth_wheel",    msg: "I'm looking for a Fifth Wheel" },
  { label: "Toy Hauler",                value: "toy_hauler",     msg: "I'm looking for a Toy Hauler" },
  { label: "Truck Camper",              value: "truck_camper",   msg: "I'm looking for a Truck Camper" },
  { label: "Not sure yet — help me decide", value: "not_sure",   msg: "I'm not sure yet — help me decide what type is right for me" },
];

// ── Length range options ─────────────────────────────────────────────────────
const LENGTH_RANGES = [
  { label: "Under 25 ft",           msg: "I'm looking for something under 25 ft" },
  { label: "25–30 ft",              msg: "I want something in the 25–30 ft range" },
  { label: "30–35 ft",              msg: "I want something in the 30–35 ft range" },
  { label: "35–40 ft",              msg: "I want something in the 35–40 ft range" },
  { label: "40+ ft",                msg: "I want 40 ft or longer" },
  { label: "Flexible — I'm open",   msg: "I'm flexible on length, I'm open to anything that fits my needs" },
];

export function Outfitter() {
  const { messages, sendMessage, isTyping, profile, recommendations, stage, noMatch, noMatchFilters, expansionSuggestions, messagesEndRef } = useChatSession();
  const { isAuthenticated, login, isSaved, toggleSave } = useAppAuth();
  const [input, setInput] = useState("");

  // ── Budget widget state ──────────────────────────────────────────────────
  const [budgetType, setBudgetType] = useState<"finance" | "cash">("finance");
  const [downPayment, setDownPayment] = useState("");
  const [monthlyPayment, setMonthlyPayment] = useState("");
  const [loanTerm, setLoanTerm] = useState(180);
  const [cashBudget, setCashBudget] = useState("");
  const [budgetSubmitted, setBudgetSubmitted] = useState(false);

  // ── RV type & length widget state ────────────────────────────────────────
  const [rvTypeSubmitted, setRvTypeSubmitted] = useState(false);
  const [lengthSubmitted, setLengthSubmitted] = useState(false);
  const [lengthFreeText, setLengthFreeText] = useState("");

  // ── Post-match fork state ────────────────────────────────────────────────
  const [forkChoice, setForkChoice] = useState<"deeper" | "matches" | null>(null);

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

  const STAGES = ["greeting", "want", "use", "activities", "who", "tow_vehicle", "size", "budget", "matching", "deep_dive", "complete"];
  const STAGE_LABELS: Record<string, string> = {
    greeting:    "Getting started",
    want:        "What you want",
    use:         "How you'll use it",
    activities:  "Activities",
    who:         "Who's coming",
    tow_vehicle: "Tow vehicle",
    size:        "Length preference",
    budget:      "Your budget",
    matching:    "Finding matches",
    deep_dive:   "Dialing it in",
    complete:    "Profile complete",
  };
  const userMessageCount = messages.filter(m => m.role === "user").length;
  const stageIdx = STAGES.indexOf(stage);

  // ── Widget visibility ────────────────────────────────────────────────────
  const lastAssistantMsg = [...messages].reverse().find(m => m.role === "assistant")?.content ?? "";

  const showRvTypeWidget =
    !rvTypeSubmitted &&
    !isTyping &&
    !profile.rvType &&
    stage === "want";

  const showLengthWidget =
    !lengthSubmitted &&
    !isTyping &&
    !profile.minLength &&
    !profile.maxLength &&
    !profile.lengthFlexibility &&
    stage === "size";

  const budgetKeywords = /payments or cash|how much|monthly payment|down payment|finance|cash or finance|plan to finance|pay cash/i;
  const showBudgetWidget =
    !budgetSubmitted &&
    !isTyping &&
    !["matching", "complete", "deep_dive"].includes(stage) &&
    (stage === "budget" || budgetKeywords.test(lastAssistantMsg));

  const showMatchFork =
    !forkChoice &&
    !isTyping &&
    !noMatch &&
    recommendations.length > 0 &&
    (stage === "matching" || stage === "complete");

  // ── Handler: RV type pill selection ────────────────────────────────────
  function handleRvTypeSelect(msg: string) {
    setRvTypeSubmitted(true);
    sendMessage(msg);
  }

  // ── Handler: Length selection ───────────────────────────────────────────
  function handleLengthSelect(msg: string) {
    setLengthSubmitted(true);
    sendMessage(msg);
  }

  function handleLengthFreeTextSubmit() {
    if (!lengthFreeText.trim()) return;
    setLengthSubmitted(true);
    sendMessage(lengthFreeText.trim());
    setLengthFreeText("");
  }

  // ── Handler: Budget submit ───────────────────────────────────────────────
  function handleBudgetSubmit() {
    let msg = "";
    if (budgetType === "finance") {
      const dp = parseFloat(downPayment.replace(/,/g, "")) || 0;
      const mp = parseFloat(monthlyPayment.replace(/,/g, "")) || 0;
      if (mp <= 0) return;
      const monthlyRate = 0.0699 / 12;
      const loanAmount = mp * ((1 - Math.pow(1 + monthlyRate, -loanTerm)) / monthlyRate);
      const maxBudget = Math.round(dp + loanAmount);
      msg = `I want to finance. Down payment: $${dp.toLocaleString()}, monthly payment: $${mp.toLocaleString()}/month for ${loanTerm} months — so about $${maxBudget.toLocaleString()} total purchase price.`;
    } else {
      const budget = parseFloat(cashBudget.replace(/,/g, "")) || 0;
      if (budget <= 0) return;
      msg = `I'm paying cash. My total budget is $${budget.toLocaleString()}.`;
    }
    setBudgetSubmitted(true);
    sendMessage(msg);
  }

  // ── Fork handlers ────────────────────────────────────────────────────────
  function handleGoDeeper() {
    setForkChoice("deeper");
    sendMessage("Let's go deeper — I want to make sure you find the absolute perfect match. Ask me your refinement questions.");
  }
  function handleSeeMatches() {
    setForkChoice("matches");
  }

  // ── No-match action handlers — driven by server expansionSuggestions ───────
  function handleExpansionAction(suggestion: ExpansionSuggestion) {
    if (suggestion.action === "start_over") {
      window.location.reload();
      return;
    }
    if (suggestion.action === "change_type") {
      setRvTypeSubmitted(false);
    }
    if (suggestion.message) {
      sendMessage(suggestion.message);
    }
  }

  // Fallback handlers used when expansionSuggestions is empty (no server response yet)
  function handleExpandRange() {
    sendMessage("Please expand the length range by 10 ft on each side and show me the closest available matches.");
  }
  function handleShowClosest() {
    sendMessage("Show me the closest available options even if they don't exactly match my criteria — I'm open to seeing what's near my request.");
  }
  function handleChangeType() {
    setRvTypeSubmitted(false);
    sendMessage("Let me reconsider my RV type. What are my other options given my needs?");
  }

  // ── No-match criteria description ────────────────────────────────────────
  const noMatchDescription = (() => {
    const parts: string[] = [];
    if (noMatchFilters?.rvType) parts.push(formatRvType(noMatchFilters.rvType));
    if (noMatchFilters?.minLength || noMatchFilters?.maxLength) {
      if (noMatchFilters.minLength && noMatchFilters.maxLength)
        parts.push(`${noMatchFilters.minLength}–${noMatchFilters.maxLength} ft`);
      else if (noMatchFilters.minLength) parts.push(`${noMatchFilters.minLength}+ ft`);
      else if (noMatchFilters.maxLength) parts.push(`under ${noMatchFilters.maxLength} ft`);
    }
    return parts.length > 0 ? parts.join(", ") : "your criteria";
  })();

  // ── Recommendations heading ───────────────────────────────────────────────
  const matchHeading = (() => {
    const parts: string[] = [];
    if (profile.rvType && profile.rvType !== "not_sure") parts.push(formatRvType(profile.rvType));
    if (profile.minLength || profile.maxLength) {
      if (profile.minLength && profile.maxLength) parts.push(`${profile.minLength}–${profile.maxLength} ft`);
      else if (profile.minLength) parts.push(`${profile.minLength}+ ft`);
      else if (profile.maxLength) parts.push(`under ${profile.maxLength} ft`);
    }
    return parts.length > 0 ? `Showing ${parts.join(" · ")}` : "Your top matches";
  })();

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
        description="Tell MatchRV's AI Outfitter your adventure style and it will curate the ideal RV, route, and gear. Smart RV matching powered by AI — zero planning fatigue."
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
                  <div
                    key={i}
                    className={`flex items-start gap-4 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
                  >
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
                      <div
                        className={`p-5 rounded-2xl shadow-sm text-sm md:text-base leading-relaxed ${
                          msg.role === "user"
                            ? "bg-[#004329] text-white rounded-tr-none"
                            : "bg-white border border-[#bfc9c0]/20 text-[#1b1c1c] rounded-tl-none"
                        }`}
                      >
                        {msg.content}
                      </div>
                      <span className="text-xs text-[#404942]/60 px-1">
                        {msg.role === "assistant" ? "AI Outfitter" : "You"} · just now
                      </span>
                    </div>
                  </div>
                ))}

                {/* Typing indicator */}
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

                {/* ── RV Type Quick-Select Widget ──────────────────────── */}
                {showRvTypeWidget && (
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-[#004329] flex items-center justify-center text-white flex-shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div className="bg-white border border-[#bfc9c0]/20 rounded-2xl rounded-tl-none p-5 shadow-sm w-full">
                      <p className="text-sm font-semibold text-[#1b1c1c] mb-3">Which type of RV are you interested in?</p>
                      <div className="flex flex-wrap gap-2">
                        {RV_TYPES.map((opt) => (
                          <button
                            key={opt.value}
                            onClick={() => handleRvTypeSelect(opt.msg)}
                            disabled={isTyping}
                            className="px-3 py-2 rounded-full text-xs font-bold border border-[#bfc9c0]/40 bg-[#faf9f8] text-[#404942] hover:border-[#004329] hover:bg-[#004329] hover:text-white transition-colors disabled:opacity-50"
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* ── Length Range Quick-Select Widget ─────────────────── */}
                {showLengthWidget && (
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-[#004329] flex items-center justify-center text-white flex-shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div className="bg-white border border-[#bfc9c0]/20 rounded-2xl rounded-tl-none p-5 shadow-sm w-full">
                      <p className="text-sm font-semibold text-[#1b1c1c] mb-3">What length range are you looking for?</p>
                      <div className="flex flex-wrap gap-2 mb-4">
                        {LENGTH_RANGES.map((opt) => (
                          <button
                            key={opt.label}
                            onClick={() => handleLengthSelect(opt.msg)}
                            disabled={isTyping}
                            className="px-3 py-2 rounded-full text-xs font-bold border border-[#bfc9c0]/40 bg-[#faf9f8] text-[#404942] hover:border-[#004329] hover:bg-[#004329] hover:text-white transition-colors disabled:opacity-50"
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={lengthFreeText}
                          onChange={e => setLengthFreeText(e.target.value)}
                          onKeyDown={e => { if (e.key === "Enter") handleLengthFreeTextSubmit(); }}
                          placeholder='Or type your preference, e.g. "around 38 ft"'
                          className="flex-1 px-3 py-2 rounded-xl border border-[#bfc9c0]/40 text-xs bg-[#faf9f8] focus:outline-none focus:border-[#004329]"
                        />
                        <button
                          onClick={handleLengthFreeTextSubmit}
                          disabled={!lengthFreeText.trim() || isTyping}
                          className="px-3 py-2 rounded-xl bg-[#004329] text-white text-xs font-bold disabled:opacity-50"
                        >
                          Go
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── Budget Widget ─────────────────────────────────────── */}
                {showBudgetWidget && (
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-[#004329] flex items-center justify-center text-white flex-shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div className="bg-white border border-[#bfc9c0]/20 rounded-2xl rounded-tl-none p-5 shadow-sm w-full max-w-sm">
                      <p className="text-sm font-semibold text-[#1b1c1c] mb-4">How would you like to pay?</p>
                      <div className="flex gap-2 mb-4">
                        {(["finance", "cash"] as const).map((type) => (
                          <button
                            key={type}
                            onClick={() => setBudgetType(type)}
                            className={`flex-1 py-2 rounded-full text-sm font-bold transition-colors capitalize ${
                              budgetType === type ? "bg-[#004329] text-white" : "bg-[#f0ede8] text-[#404942] hover:bg-[#e3e2e2]"
                            }`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>
                      {budgetType === "finance" ? (
                        <div className="space-y-3">
                          <div>
                            <label className="text-xs font-bold text-[#404942] uppercase tracking-wide block mb-1">Down Payment</label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#707972] text-sm">$</span>
                              <input type="number" value={downPayment} onChange={e => setDownPayment(e.target.value)} placeholder="10,000"
                                className="w-full pl-7 pr-4 py-2.5 rounded-xl border border-[#bfc9c0]/40 text-sm bg-[#faf9f8] focus:outline-none focus:border-[#004329]" />
                            </div>
                          </div>
                          <div>
                            <label className="text-xs font-bold text-[#404942] uppercase tracking-wide block mb-1">Monthly Payment</label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#707972] text-sm">$</span>
                              <input type="number" value={monthlyPayment} onChange={e => setMonthlyPayment(e.target.value)} placeholder="600"
                                className="w-full pl-7 pr-4 py-2.5 rounded-xl border border-[#bfc9c0]/40 text-sm bg-[#faf9f8] focus:outline-none focus:border-[#004329]" />
                            </div>
                          </div>
                          <div>
                            <label className="text-xs font-bold text-[#404942] uppercase tracking-wide block mb-1">Loan Term</label>
                            <select value={loanTerm} onChange={e => setLoanTerm(Number(e.target.value))}
                              className="w-full px-4 py-2.5 rounded-xl border border-[#bfc9c0]/40 text-sm bg-[#faf9f8] focus:outline-none focus:border-[#004329]">
                              <option value={60}>60 months (5 years)</option>
                              <option value={84}>84 months (7 years)</option>
                              <option value={120}>120 months (10 years)</option>
                              <option value={144}>144 months (12 years)</option>
                              <option value={180}>180 months (15 years) — most common</option>
                              <option value={240}>240 months (20 years)</option>
                            </select>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <label className="text-xs font-bold text-[#404942] uppercase tracking-wide block mb-1">Total Budget</label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#707972] text-sm">$</span>
                            <input type="number" value={cashBudget} onChange={e => setCashBudget(e.target.value)} placeholder="75,000"
                              className="w-full pl-7 pr-4 py-2.5 rounded-xl border border-[#bfc9c0]/40 text-sm bg-[#faf9f8] focus:outline-none focus:border-[#004329]" />
                          </div>
                        </div>
                      )}
                      <button onClick={handleBudgetSubmit} disabled={isTyping}
                        className="mt-4 w-full bg-[#004329] text-white py-3 rounded-full font-bold text-sm hover:bg-[#1a5c3d] transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                        Continue →
                      </button>
                    </div>
                  </div>
                )}

                {/* ── No-Match State ────────────────────────────────────── */}
                {noMatch && (
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-[#924c00]/10 border border-[#924c00]/30 flex items-center justify-center flex-shrink-0">
                      <AlertTriangle className="w-5 h-5 text-[#924c00]" />
                    </div>
                    <div className="bg-[#fffbeb] border border-[#ffe08b] rounded-2xl rounded-tl-none p-5 shadow-sm w-full">
                      <p className="text-sm font-bold text-[#924c00] mb-1">No exact matches found</p>
                      <p className="text-sm text-[#6b4400] mb-4">
                        We couldn't find a <span className="font-semibold">{noMatchDescription}</span> in our current Washington inventory. Let's try adjusting your criteria.
                      </p>
                      {/* Server-driven action buttons — fall back to hardcoded handlers if suggestions not yet loaded */}
                      {expansionSuggestions.length > 0 ? (
                        <div className="grid grid-cols-2 gap-2">
                          {expansionSuggestions.map((s) => (
                            <button
                              key={s.action}
                              onClick={() => handleExpansionAction(s)}
                              className={
                                s.action === "start_over"
                                  ? "flex items-center gap-1.5 justify-center bg-[#924c00] rounded-xl px-3 py-2.5 text-xs font-bold text-white hover:bg-[#7a3e00] transition-colors"
                                  : "flex items-center gap-1.5 justify-center bg-white border border-[#ffe08b] rounded-xl px-3 py-2.5 text-xs font-bold text-[#924c00] hover:bg-[#ffe08b]/30 transition-colors"
                              }
                            >
                              {s.action === "expand_range" && <RefreshCw className="w-3.5 h-3.5" />}
                              {s.action === "show_closest" && <Search className="w-3.5 h-3.5" />}
                              {s.action === "change_type" && <Sparkles className="w-3.5 h-3.5" />}
                              {s.label}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <button onClick={handleExpandRange}
                            className="flex items-center gap-1.5 justify-center bg-white border border-[#ffe08b] rounded-xl px-3 py-2.5 text-xs font-bold text-[#924c00] hover:bg-[#ffe08b]/30 transition-colors">
                            <RefreshCw className="w-3.5 h-3.5" /> Expand range
                          </button>
                          <button onClick={handleShowClosest}
                            className="flex items-center gap-1.5 justify-center bg-white border border-[#ffe08b] rounded-xl px-3 py-2.5 text-xs font-bold text-[#924c00] hover:bg-[#ffe08b]/30 transition-colors">
                            <Search className="w-3.5 h-3.5" /> Show closest
                          </button>
                          <button onClick={handleChangeType}
                            className="flex items-center gap-1.5 justify-center bg-white border border-[#ffe08b] rounded-xl px-3 py-2.5 text-xs font-bold text-[#924c00] hover:bg-[#ffe08b]/30 transition-colors">
                            <Sparkles className="w-3.5 h-3.5" /> Change RV type
                          </button>
                          <button onClick={() => window.location.reload()}
                            className="flex items-center gap-1.5 justify-center bg-[#924c00] rounded-xl px-3 py-2.5 text-xs font-bold text-white hover:bg-[#7a3e00] transition-colors">
                            Start over
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ── Match Fork ────────────────────────────────────────── */}
                {showMatchFork && (
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-[#004329] flex items-center justify-center text-white flex-shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div className="flex flex-col gap-3 w-full max-w-sm">
                      <div className="bg-white border border-[#bfc9c0]/20 rounded-2xl rounded-tl-none p-4 shadow-sm">
                        <p className="text-sm text-[#1b1c1c]">I've found some great matches for you. What would you like to do next?</p>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <button onClick={handleGoDeeper}
                          className="bg-white border border-[#bfc9c0]/30 rounded-2xl p-4 text-left hover:border-[#004329] hover:shadow-md transition-all group">
                          <Search className="w-5 h-5 text-[#004329] mb-2" />
                          <p className="font-bold text-sm text-[#1b1c1c]">Perfect My Match</p>
                          <p className="text-xs text-[#707972] mt-1 leading-snug">Answer a few more questions to dial in the exact RV for you</p>
                        </button>
                        <button onClick={handleSeeMatches}
                          className="bg-[#004329] rounded-2xl p-4 text-left hover:bg-[#1a5c3d] transition-all">
                          <Sparkles className="w-5 h-5 text-[#aff1c8] mb-2" />
                          <p className="font-bold text-sm text-white">Show My Top Picks</p>
                          <p className="text-xs text-[#aff1c8]/80 mt-1 leading-snug">See your personalized RV recommendations now</p>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── Inline Recommendations (after "See My Matches") ── */}
                {forkChoice === "matches" && recommendations.length > 0 && (
                  <div className="space-y-4 w-full">
                    {/* Heading */}
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#004329]" />
                      <p className="text-sm font-bold text-[#004329]">{matchHeading}</p>
                    </div>

                    {!isAuthenticated && (
                      <div className="flex items-center gap-3 bg-[#fffbeb] border border-[#ffe08b] rounded-xl p-3">
                        <span className="text-base">🔔</span>
                        <p className="text-xs text-[#924c00] flex-1">Sign in to save your matches and get notified of price drops</p>
                        <button onClick={login} className="text-xs font-bold text-[#924c00] underline whitespace-nowrap">Sign In</button>
                      </div>
                    )}

                    {recommendations.map((listing, idx) => {
                      const rec = listing as typeof listing & { whyMatch?: string; matchScore?: number };
                      const BADGES = ["Best Match", "Runner Up", "Great Option"];
                      const BADGE_STYLES = ["bg-[#ffe08b] text-[#241a00]", "bg-[#aff1c8] text-[#002111]", "bg-white/90 text-[#1b1c1c]"];
                      const saved = listing.id ? isSaved(listing.id as number) : false;
                      const matchBadges = getMatchBadges(listing as Record<string, unknown>, profile);

                      return (
                        <div key={listing.id} className="bg-white border border-[#bfc9c0]/20 rounded-2xl overflow-hidden shadow-sm">
                          <div className="relative aspect-[16/9] bg-[#bfc9c0]">
                            {listing.images?.[0] && (
                              <img src={listing.images[0]} alt={listing.title ?? ""} className="w-full h-full object-cover" />
                            )}
                            <div className={`absolute top-3 left-3 px-3 py-1 text-[10px] font-bold rounded-full uppercase tracking-widest ${BADGE_STYLES[idx] ?? BADGE_STYLES[2]}`}>
                              {BADGES[idx] ?? "Match"}
                            </div>
                            {rec.matchScore != null && (
                              <div className="absolute top-3 right-3 bg-[#004329]/85 text-[#aff1c8] text-[10px] font-black px-2 py-1 rounded-full">
                                {rec.matchScore}% match
                              </div>
                            )}
                          </div>
                          <div className="p-4">
                            <h4 className="font-bold text-[#1b1c1c] leading-tight mb-1">{listing.title}</h4>
                            {/* Match reason badges */}
                            {matchBadges.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mb-2">
                                {matchBadges.map(b => (
                                  <span key={b} className="px-2 py-0.5 rounded-full bg-[#aff1c8]/40 text-[#002111] text-[10px] font-bold">{b}</span>
                                ))}
                              </div>
                            )}
                            {rec.whyMatch && (
                              <p className="text-xs text-[#707972] leading-relaxed mb-3">{rec.whyMatch}</p>
                            )}
                            <div className="flex items-center gap-3 text-xs text-[#707972] mb-3">
                              {listing.sleeps != null && listing.sleeps > 0 && <span>Sleeps {listing.sleeps}</span>}
                              {listing.length != null && <span>{Number(listing.length).toFixed(0)}ft</span>}
                              <span className="font-bold text-[#004329] ml-auto">{formatRvType(listing.type ?? "")}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-[#924c00]">{formatCurrency(listing.price ?? 0)}</span>
                              <div className="flex items-center gap-1.5">
                                <button onClick={() => { if (!isAuthenticated) { login(); return; } if (listing.id) toggleSave(listing.id as number); }}
                                  className="p-2 rounded-full hover:bg-[#faf9f8] transition-colors" title={saved ? "Saved" : "Save"}>
                                  <Heart className={`w-4 h-4 ${saved ? "fill-red-500 text-red-500" : "text-[#707972]"}`} />
                                </button>
                                <button onClick={() => navigator.clipboard?.writeText(`${window.location.origin}/listing/${listing.id}`).then(() => {})}
                                  className="p-2 rounded-full hover:bg-[#faf9f8] transition-colors" title="Copy link">
                                  <Share2 className="w-4 h-4 text-[#707972]" />
                                </button>
                                <a href={`/listing/${listing.id}`}
                                  className="bg-[#004329] text-white text-xs font-bold px-3 py-2 rounded-full hover:bg-[#1a5c3d] transition-colors flex items-center gap-1">
                                  Details <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    <button
                      onClick={() => navigator.clipboard?.writeText(window.location.href).then(() => {})}
                      className="w-full py-3 rounded-xl border border-[#bfc9c0]/40 text-sm font-bold text-[#404942] hover:bg-[#f5f3f3] transition-colors flex items-center justify-center gap-2">
                      <Share2 className="w-4 h-4" /> Share All Results
                    </button>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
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
                <div
                  className="h-full bg-[#004329] rounded-full transition-all duration-1000 ease-out"
                  style={{ width: `${getStageProgress()}%` }}
                />
              </div>
              <p className="text-[11px] text-[#707972]">{stepLabel}</p>
            </div>
          </div>

          {/* Right: Live Recommendations */}
          <div className="w-full lg:w-1/3 flex flex-col gap-6">
            <div className="bg-[#e3e2e2] rounded-[2rem] p-6 sticky top-24">
              <h3 className="text-xl font-display font-bold text-[#004329] mb-1 flex items-center gap-2">
                <span className="text-[#004329]">✓</span>
                Live Recommendations
              </h3>
              {recommendations.length > 0 && (
                <p className="text-xs text-[#707972] mb-4 font-medium">{matchHeading}</p>
              )}
              
              {recommendations.length === 0 ? (
                <div className="space-y-4">
                  <div className="group cursor-pointer">
                    <div className="relative rounded-xl overflow-hidden mb-3 aspect-[16/10] bg-[#bfc9c0]/30 flex items-center justify-center">
                      <p className="text-xs text-[#404942] text-center px-4">
                        Answer a few questions to see your personalized RV matches.
                      </p>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-[#bfc9c0]/40">
                    <label className="text-xs font-bold uppercase tracking-wider text-[#404942] block mb-4">
                      Purchase Budget
                    </label>
                    <input
                      type="range" min={15000} max={500000} step={5000} defaultValue={100000}
                      className="w-full h-1 bg-[#bfc9c0] rounded-lg appearance-none cursor-pointer accent-[#004329]"
                    />
                    <div className="flex justify-between mt-2 text-xs font-medium text-[#404942]">
                      <span>$15K</span>
                      <span className="text-[#004329] font-bold">Up to $100K</span>
                      <span>$500K+</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  {recommendations.map((listing, idx) => {
                    const rec = listing as typeof listing & { whyMatch?: string; matchScore?: number };
                    const BADGES = ["Best Match", "Runner Up", "Great Option"];
                    const BADGE_STYLES = ["bg-[#ffe08b] text-[#241a00]", "bg-[#aff1c8] text-[#002111]", "bg-white/90 text-[#1b1c1c]"];
                    const matchBadges = getMatchBadges(listing as Record<string, unknown>, profile);

                    return (
                      <div key={listing.id} className="group cursor-pointer">
                        <div className="relative rounded-xl overflow-hidden mb-3 aspect-[16/10] bg-[#bfc9c0]">
                          {listing.images?.[0] && (
                            <img src={listing.images[0]} alt={listing.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                          )}
                          <div className={`absolute top-3 left-3 px-3 py-1 font-bold text-[10px] rounded-full uppercase tracking-widest ${BADGE_STYLES[idx] ?? BADGE_STYLES[2]}`}>
                            {BADGES[idx] ?? "Match"}
                          </div>
                          {rec.matchScore != null && (
                            <div className="absolute top-3 right-3 bg-[#004329]/85 text-[#aff1c8] text-[10px] font-black px-2 py-1 rounded-full">
                              {rec.matchScore}% match
                            </div>
                          )}
                        </div>
                        <h4 className="font-display font-bold text-base text-[#1b1c1c] leading-tight">
                          {listing.title}
                        </h4>
                        {/* Match reason badges */}
                        {matchBadges.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1 mb-1">
                            {matchBadges.map(b => (
                              <span key={b} className="px-2 py-0.5 rounded-full bg-[#aff1c8]/40 text-[#002111] text-[10px] font-bold">{b}</span>
                            ))}
                          </div>
                        )}
                        {rec.whyMatch && (
                          <p className="text-xs text-[#404942] leading-relaxed mt-1 mb-2">{rec.whyMatch}</p>
                        )}
                        <div className="flex items-center gap-3 text-xs text-[#707972] mt-1 mb-1">
                          {listing.sleeps != null && listing.sleeps > 0 && <span>Sleeps {listing.sleeps}</span>}
                          {listing.length != null && <span>{Number(listing.length).toFixed(0)}ft</span>}
                          <span className="ml-auto font-bold text-[#004329]">{formatRvType(listing.type)}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-[#924c00]">
                            {formatCurrency(listing.price)}
                            <span className="text-[#404942] font-normal ml-1 text-xs">asking</span>
                          </span>
                          <ChevronRight className="w-4 h-4 text-[#404942] group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </div>
                    );
                  })}

                  <button className="w-full mt-2 py-4 rounded-full bg-[#004329] text-white font-bold shadow-lg hover:shadow-[#004329]/20 transition-all active:scale-95">
                    View All {recommendations.length} Matches
                  </button>
                </div>
              )}
            </div>

            {/* Info bento card */}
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
