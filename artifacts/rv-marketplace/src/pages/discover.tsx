import { useState, useEffect, useRef } from "react";
import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { SEO } from "@/components/seo";
import { useGetListings } from "@workspace/api-client-react";
import type { Listing } from "@workspace/api-client-react/src/generated/api.schemas";
import { X, Zap, Heart, SlidersHorizontal, MapPin, RefreshCw, ArrowRight } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { formatCurrency, formatRvType } from "@/lib/utils";
import { useAppAuth } from "@/contexts/auth-context";

const TERRAIN_VIBES = [
  { label: "Off-Grid", emoji: "🌲" },
  { label: "Coastal", emoji: "🌊" },
  { label: "Alpine", emoji: "❄️" },
  { label: "Desert", emoji: "☀️" },
];

function buildMatchRationale(listing: Listing, vibe: string): string {
  const pctBelowMarket = listing.marketValue && listing.marketValue > listing.price
    ? Math.round(((listing.marketValue - listing.price) / listing.marketValue) * 100)
    : 0;

  const deal = pctBelowMarket >= 10
    ? `Listed ${pctBelowMarket}% below market average — that's ${formatCurrency(listing.dealSavings ?? 0)} in potential savings.`
    : pctBelowMarket >= 5
      ? `Priced ${pctBelowMarket}% under comparable models — a solid value in today's market.`
      : "";

  const vibeMatch: Record<string, string> = {
    "Off-Grid": "Ideal for boondocking and dispersed camping. ",
    "Coastal": "A strong match for coastal driving and beach camping. ",
    "Alpine": "Built for cold climates and high-altitude adventures. ",
    "Desert": "Heat-tolerant setup suited for desert expeditions. ",
  };

  const sizeNote = listing.sleeps && listing.sleeps >= 6
    ? `Sleeps ${listing.sleeps} — great for families or groups. `
    : listing.sleeps && listing.sleeps <= 3
      ? `Compact ${listing.sleeps}-sleeper — easy to maneuver and park. `
      : listing.sleeps
        ? `Sleeps ${listing.sleeps} comfortably. `
        : "";

  const daysNote = listing.daysOnMarket && listing.daysOnMarket > 30
    ? ` Seller has been active for ${listing.daysOnMarket} days — motivated to close.`
    : "";

  return `${vibeMatch[vibe] || ""}${sizeNote}${deal}${daysNote}`.trim() || `${formatRvType(listing.type)} in ${listing.location}. ${listing.year} model year.`;
}

function buildTags(listing: Listing): string[] {
  const tags: string[] = [];
  if (listing.type) tags.push(formatRvType(listing.type));
  if (listing.sleeps) tags.push(`Sleeps ${listing.sleeps}`);
  if (listing.length) tags.push(`${listing.length}' long`);
  if (listing.condition === "new") tags.push("New");
  if (listing.dealScore === "great_deal") tags.push("Great Deal");
  if (listing.dealScore === "good_deal") tags.push("Good Deal");
  if (listing.year >= 2022) tags.push(`${listing.year} Model`);
  return tags.slice(0, 4);
}

function buildMatchScore(listing: Listing, vibe: string): number {
  let score = 70;
  const pct = listing.marketValue && listing.marketValue > listing.price
    ? ((listing.marketValue - listing.price) / listing.marketValue) * 100
    : 0;
  if (pct >= 10) score += 15;
  else if (pct >= 5) score += 8;
  if (listing.year >= 2022) score += 5;
  if (listing.year >= 2023) score += 3;
  const vibeTypeMap: Record<string, string[]> = {
    "Off-Grid": ["class_b", "class_c", "travel_trailer"],
    "Coastal": ["class_a", "class_c", "fifth_wheel"],
    "Alpine": ["class_b", "toy_hauler", "travel_trailer"],
    "Desert": ["class_a", "class_b", "toy_hauler"],
  };
  if (vibeTypeMap[vibe]?.includes(listing.type)) score += 7;
  return Math.min(99, score);
}

export function Discover() {
  const { isSaved, toggleSave, isAuthenticated, login } = useAppAuth();
  const [vibeFilter, setVibeFilter] = useState("Off-Grid");
  const [terrainMode, setTerrainMode] = useState(80);
  const [seenIds, setSeenIds] = useState<Set<number>>(new Set());
  const [swipeState, setSwipeState] = useState<"none" | "left" | "right" | "up">("none");
  const [currentIdx, setCurrentIdx] = useState(0);
  const cardRef = useRef<HTMLDivElement>(null);

  const { data: listingsData, isLoading } = useGetListings({ limit: "50", sort: "best_deal" });
  const allListings = (listingsData?.listings ?? []) as Listing[];
  const pool = allListings.filter(l => !seenIds.has(l.id));
  const card = pool[currentIdx % Math.max(pool.length, 1)];
  const nextCard = pool[(currentIdx + 1) % Math.max(pool.length, 1)];

  useEffect(() => {
    trackEvent("page_view", { metadata: { page: "discover" } });
  }, []);

  const handleSwipe = (direction: "left" | "right" | "up") => {
    if (!card) return;
    setSwipeState(direction);
    if (direction === "right" || direction === "up") {
      if (!isAuthenticated) { login(); return; }
      toggleSave(card.id);
    }
    setTimeout(() => {
      setSwipeState("none");
      setSeenIds(prev => new Set([...prev, card.id]));
      setCurrentIdx(prev => prev + 1);
    }, 350);
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") handleSwipe("left");
      if (e.key === "ArrowRight") handleSwipe("right");
      if (e.key === "ArrowUp") handleSwipe("up");
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [card]);

  const swipeClass =
    swipeState === "left"
      ? "-translate-x-[120%] rotate-[-15deg] opacity-0"
      : swipeState === "right"
        ? "translate-x-[120%] rotate-[15deg] opacity-0"
        : swipeState === "up"
          ? "-translate-y-[120%] scale-[0.8] opacity-0"
          : "";

  const handleReset = () => {
    setSeenIds(new Set());
    setCurrentIdx(0);
  };

  return (
    <Layout>
      <SEO
        title="Discover RVs — Swipe-Style RV Matching"
        description="Swipe through curated RV listings matched to your adventure vibe on LotLink. Filter by terrain, lifestyle, and budget — and find your perfect rig fast."
        canonical="https://lotlink.com/discover"
      />
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-br from-[#004329]/5 via-[#faf9f8] to-[#924c00]/5" />
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#004329]/10 rounded-full blur-[120px]" style={{ animation: "float 3s ease-in-out infinite" }} />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#924c00]/10 rounded-full blur-[120px]" style={{ animation: "float 3s ease-in-out infinite", animationDelay: "-1.5s" }} />
      </div>

      <style>{`
        @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        @keyframes pop { 0% { transform: scale(0.9); } 100% { transform: scale(1); } }
        .glimmer-badge { background: linear-gradient(90deg, #ffe08b 0%, #ffffff 50%, #ffe08b 100%); background-size: 200% 100%; animation: glimmer 2s linear infinite; }
        @keyframes glimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
      `}</style>

      <div className="min-h-[calc(100vh-80px)] px-4 sm:px-8 py-6 max-w-[1440px] mx-auto flex flex-col lg:flex-row gap-8 lg:gap-12 overflow-hidden">

        {/* Sidebar: AI Tuner */}
        <aside className="hidden lg:flex w-72 xl:w-80 shrink-0 flex-col gap-6 pb-8 overflow-y-auto">
          <section className="bg-white/60 backdrop-blur-xl p-6 rounded-2xl border border-white/60 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-display font-black text-xl flex items-center gap-2 text-[#004329]">
                <SlidersHorizontal className="w-5 h-5" /> AI Tuner
              </h3>
              <span className="text-[10px] font-black bg-[#004329]/10 text-[#004329] px-2 py-1 rounded">ACTIVE</span>
            </div>

            <div className="space-y-8">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold uppercase tracking-widest text-[#404942]">Terrain Mode</label>
                  <span className="text-[10px] font-bold text-[#004329]">
                    {terrainMode >= 80 ? "4x4 Extreme" : terrainMode >= 50 ? "Trail Ready" : "Paved Roads"}
                  </span>
                </div>
                <div className="relative h-2 w-full bg-[#e3e2e2] rounded-full">
                  <div className="absolute h-full bg-[#004329] rounded-full" style={{ width: `${terrainMode}%` }} />
                  <input type="range" min={0} max={100} value={terrainMode} onChange={(e) => setTerrainMode(Number(e.target.value))} className="absolute inset-0 opacity-0 cursor-pointer w-full" />
                  <div className="absolute top-1/2 -translate-y-1/2 w-5 h-5 bg-white border-4 border-[#004329] rounded-full shadow-lg" style={{ left: `calc(${terrainMode}% - 10px)` }} />
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-widest text-[#404942]">Expedition Vibes</label>
                <div className="grid grid-cols-2 gap-2">
                  {TERRAIN_VIBES.map(({ label, emoji }) => (
                    <button
                      key={label}
                      onClick={() => setVibeFilter(label)}
                      className={`flex items-center justify-center gap-2 p-3 rounded-xl border-2 text-xs font-bold transition-all ${
                        vibeFilter === label
                          ? "border-[#004329] bg-[#004329]/5 text-[#004329]"
                          : "border-transparent bg-white/60 text-[#404942] hover:border-[#bfc9c0]"
                      }`}
                    >
                      <span>{emoji}</span> {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <div className="bg-[#004329] p-6 rounded-2xl text-white shadow-xl relative overflow-hidden">
            <div className="absolute -right-6 -bottom-6 opacity-10"><MapPin className="w-24 h-24" /></div>
            <div className="relative z-10">
              <div className="text-3xl font-display font-black mb-1">{pool.length}</div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-[#93d5ad]">RVs Ready to Match</div>
              <div className="mt-3 text-xs text-white/60">{seenIds.size} reviewed · {allListings.length} total</div>
            </div>
          </div>
        </aside>

        {/* Main: Card Stack */}
        <div className="flex-1 flex flex-col min-h-0">
          <header className="mb-4 flex justify-between items-center px-2">
            <div>
              <h1 className="font-display text-3xl md:text-4xl font-black tracking-tight text-[#004329]">Discover</h1>
              <p className="text-[#404942] text-sm font-medium">Swipe through AI-matched RVs for sale</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => handleSwipe("left")} className="w-12 h-12 rounded-full border border-[#bfc9c0] flex items-center justify-center hover:bg-white transition-colors" title="Skip (←)">
                <X className="w-5 h-5 text-[#707972]" />
              </button>
              <button onClick={() => handleSwipe("up")} className="w-12 h-12 rounded-full border border-[#bfc9c0] flex items-center justify-center hover:bg-white transition-colors" title="Super Like (↑)">
                <Zap className="w-5 h-5 text-[#004329]" />
              </button>
              <button onClick={() => handleSwipe("right")} className="w-12 h-12 rounded-full bg-[#004329] text-white flex items-center justify-center shadow-lg shadow-[#004329]/20 hover:scale-105 active:scale-95 transition-all" title="Save (→)">
                <Heart className="w-5 h-5 fill-white" />
              </button>
            </div>
          </header>

          {/* Mobile vibes strip */}
          <div className="flex gap-2 mb-4 lg:hidden px-2 overflow-x-auto pb-1">
            {TERRAIN_VIBES.map(({ label, emoji }) => (
              <button key={label} onClick={() => setVibeFilter(label)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                  vibeFilter === label ? "bg-[#004329] text-white" : "bg-white border border-[#e3e2e2] text-[#404942]"
                }`}>
                {emoji} {label}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="w-10 h-10 border-4 border-[#004329] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : pool.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-20 text-center px-4">
              <div className="w-20 h-20 rounded-2xl bg-[#f0ede8] flex items-center justify-center mx-auto mb-6">
                <Heart className="w-10 h-10 text-[#bfc9c0]" />
              </div>
              <h3 className="font-display font-black text-2xl text-[#1b1c1c] mb-2">You've seen them all!</h3>
              <p className="text-[#707972] mb-6">You've reviewed {seenIds.size} listings. Reset to see them again or browse the full inventory.</p>
              <div className="flex flex-col sm:flex-row gap-3">
                <button onClick={handleReset} className="flex items-center gap-2 px-6 py-3 rounded-2xl border-2 border-[#004329] text-[#004329] font-bold text-sm hover:bg-[#004329] hover:text-white transition-colors">
                  <RefreshCw className="w-4 h-4" /> Start Over
                </button>
                <Link href="/browse">
                  <span className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#004329] text-white font-bold text-sm hover:bg-[#1a5c3d] transition-colors cursor-pointer">
                    Browse All RVs <ArrowRight className="w-4 h-4" />
                  </span>
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="flex-1 relative flex items-start justify-center" style={{ perspective: "1000px" }}>
                {/* Stack decorators */}
                {nextCard && (
                  <div className="absolute w-full max-w-2xl top-0 h-[92%] bg-[#e9e8e7] border border-[#bfc9c0]/30 rounded-[2rem] rotate-1 -translate-y-2 opacity-60" />
                )}
                <div className="absolute w-full max-w-2xl top-0 h-[85%] bg-[#efeded] border border-[#bfc9c0]/30 rounded-[2rem] -rotate-2 -translate-y-4 opacity-40" />

                {card && (
                  <div
                    ref={cardRef}
                    className={`relative w-full max-w-2xl bg-white rounded-[2rem] shadow-[0_32px_64px_rgba(0,0,0,0.12)] border border-white/50 overflow-hidden flex flex-col transition-all duration-350 ease-out ${swipeClass}`}
                    style={{ minHeight: "560px", animation: swipeState === "none" ? "pop 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)" : undefined }}
                  >
                    {/* Image area */}
                    <div className="relative overflow-hidden bg-gradient-to-br from-[#004329]/20 to-[#1a5c3d]/10 min-h-[280px] md:min-h-[320px]">
                      {card.images?.[0] ? (
                        <img src={card.images[0]} alt={card.title} className="w-full h-full object-cover absolute inset-0" loading="lazy" />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-6xl">🏕</div>
                      )}
                      {/* Badges */}
                      <div className="absolute top-6 left-6">
                        <div className="glimmer-badge text-[#241a00] px-4 py-2 rounded-full flex items-center gap-2 shadow-xl border border-white/40">
                          <span className="text-sm">✨</span>
                          <span className="text-[11px] font-black uppercase tracking-tighter">{buildMatchScore(card, vibeFilter)}% Match</span>
                        </div>
                      </div>
                      {/* Save indicator */}
                      {isSaved(card.id) && (
                        <div className="absolute top-6 right-6 bg-red-500 text-white px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-lg">
                          <Heart className="w-3 h-3 fill-white" /> Saved
                        </div>
                      )}
                      {/* Title overlay */}
                      <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8 bg-gradient-to-t from-black/80 via-black/40 to-transparent">
                        <div className="flex justify-between items-end">
                          <div>
                            <h3 className="font-display font-black text-2xl md:text-3xl text-white mb-1 tracking-tight">{card.title}</h3>
                            <div className="flex gap-3 text-xs font-bold text-white/80 uppercase tracking-widest flex-wrap">
                              <span>Sleeps {card.sleeps}</span>
                              <span>•</span>
                              <span>{formatRvType(card.type)}</span>
                              {card.length && <><span>•</span><span>{card.length}'</span></>}
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-white/60 text-xs font-bold uppercase tracking-widest">Asking</p>
                            <p className="text-2xl md:text-3xl font-display font-black text-white">{formatCurrency(card.price)}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Card body */}
                    <div className="p-6 md:p-8 flex-1 flex flex-col">
                      <div className="flex gap-2 mb-5 flex-wrap">
                        {buildTags(card).map(tag => (
                          <span key={tag} className="px-3 py-1 bg-[#e9e8e7] rounded-full text-[10px] font-bold uppercase text-[#404942]">{tag}</span>
                        ))}
                      </div>

                      <div className="flex-1 bg-[#004329]/5 rounded-2xl p-5 border-l-4 border-[#004329]/40">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-sm">🧠</span>
                          <span className="text-[10px] font-black uppercase tracking-widest text-[#004329]">AI Rationale</span>
                        </div>
                        <p className="text-sm italic text-[#404942] leading-relaxed">"{buildMatchRationale(card, vibeFilter)}"</p>
                      </div>

                      <div className="flex items-center gap-1 mt-4 text-xs text-[#404942]">
                        <MapPin className="w-3.5 h-3.5" />
                        {card.location}
                      </div>

                      <div className="mt-5 flex gap-3">
                        <Link href={`/listing/${card.id}`} className="flex-1">
                          <span className="flex items-center justify-center gap-2 w-full py-4 bg-[#004329] text-white font-black uppercase tracking-widest text-xs rounded-2xl shadow-xl shadow-[#004329]/20 hover:shadow-[#004329]/30 active:scale-95 transition-all cursor-pointer">
                            View Listing <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </Link>
                        <button onClick={() => handleSwipe("right")} className="w-14 h-14 border-2 border-[#bfc9c0] flex items-center justify-center rounded-2xl hover:bg-[#f5f3f3] transition-all active:scale-95" title="Save">
                          <Heart className={`w-5 h-5 ${isSaved(card.id) ? "fill-red-500 text-red-500" : "text-[#004329]"}`} />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 hidden md:flex justify-center gap-8 text-[#404942]/40 font-bold text-[10px] uppercase tracking-widest pb-4">
                <span className="flex items-center gap-2"><span className="px-2 py-1 bg-white border border-[#bfc9c0]/30 rounded text-xs">←</span> Pass</span>
                <span className="flex items-center gap-2"><span className="px-2 py-1 bg-white border border-[#bfc9c0]/30 rounded text-xs">↑</span> Super Like</span>
                <span className="flex items-center gap-2"><span className="px-2 py-1 bg-white border border-[#bfc9c0]/30 rounded text-xs">→</span> Save</span>
              </div>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}
