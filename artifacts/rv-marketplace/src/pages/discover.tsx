import { useState, useEffect, useRef } from "react";
import { Layout } from "@/components/layout";
import { X, Zap, Heart, SlidersHorizontal, MapPin } from "lucide-react";
import { trackEvent } from "@/lib/analytics";

const TERRAIN_VIBES = [
  { label: "Off-Grid", emoji: "🌲" },
  { label: "Coastal", emoji: "🌊" },
  { label: "Alpine", emoji: "❄️" },
  { label: "Desert", emoji: "☀️" },
];

const SAMPLE_CARDS = [
  {
    id: 1,
    name: "2024 Winnebago Revel 44E",
    image: null,
    sleeps: 4,
    drivetrain: "Diesel 4x4",
    length: "19.5 FT",
    price: 189500,
    matchScore: 98,
    tags: ["Solar Ready", "Winterized", "Starlink"],
    aiRationale:
      "Matches your 'Off-Grid' preference. The 600Ah lithium array and high-gain antenna are perfect for dispersed camping — and the 4x4 gets you there.",
    location: "Portland, OR",
  },
  {
    id: 2,
    name: "2023 Airstream Classic 28RB",
    image: null,
    sleeps: 4,
    drivetrain: "Travel Trailer",
    length: "28 FT",
    price: 164900,
    matchScore: 91,
    tags: ["King Bed", "Full Kitchen", "Coastal Build"],
    aiRationale:
      "Iconic aluminum construction with modern luxury. Priced 8% below market average — a genuinely good deal for this trim level.",
    location: "Seattle, WA",
  },
  {
    id: 3,
    name: "2022 Tiffin Allegro Bus 45OPP",
    image: null,
    sleeps: 8,
    drivetrain: "Class A Diesel",
    length: "45 FT",
    price: 485000,
    matchScore: 87,
    tags: ["4-Season", "3 Slide-Outs", "Washer/Dryer"],
    aiRationale:
      "Resort-level amenities for your group of 8. Seller is motivated — listed 22% below similar builds sold in the last 90 days.",
    location: "Bend, OR",
  },
];

export function Discover() {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [swipeState, setSwipeState] = useState<"none" | "left" | "right" | "up">("none");
  const [terrainMode, setTerrainMode] = useState(80);
  const [selectedVibe, setSelectedVibe] = useState("Off-Grid");
  const [journeyProgress] = useState(65);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    trackEvent("page_view", { metadata: { page: "discover" } });
  }, []);

  const handleSwipe = (direction: "left" | "right" | "up") => {
    setSwipeState(direction);
    setTimeout(() => {
      setSwipeState("none");
      setCurrentIdx((prev) => (prev + 1) % SAMPLE_CARDS.length);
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
  }, []);

  const card = SAMPLE_CARDS[currentIdx];
  const nextCard = SAMPLE_CARDS[(currentIdx + 1) % SAMPLE_CARDS.length];

  const swipeClass =
    swipeState === "left"
      ? "-translate-x-[120%] rotate-[-15deg] opacity-0"
      : swipeState === "right"
        ? "translate-x-[120%] rotate-[15deg] opacity-0"
        : swipeState === "up"
          ? "-translate-y-[120%] scale-[0.8] opacity-0"
          : "";

  return (
    <Layout>
      {/* Animated blob background */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-br from-[#004329]/5 via-[#faf9f8] to-[#924c00]/5" />
        <div
          className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#004329]/10 rounded-full blur-[120px]"
          style={{ animation: "float 3s ease-in-out infinite" }}
        />
        <div
          className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#924c00]/10 rounded-full blur-[120px]"
          style={{ animation: "float 3s ease-in-out infinite", animationDelay: "-1.5s" }}
        />
      </div>

      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        @keyframes pop {
          0% { transform: scale(0.9); }
          100% { transform: scale(1); }
        }
        .glimmer-badge {
          background: linear-gradient(90deg, #ffe08b 0%, #ffffff 50%, #ffe08b 100%);
          background-size: 200% 100%;
          animation: glimmer 2s linear infinite;
        }
        @keyframes glimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
      `}</style>

      <div className="min-h-[calc(100vh-80px)] px-4 sm:px-8 py-6 max-w-[1440px] mx-auto flex flex-col lg:flex-row gap-8 lg:gap-12 overflow-hidden">
        
        {/* Sidebar: AI Tuner */}
        <aside className="hidden lg:flex w-72 xl:w-80 shrink-0 flex-col gap-6 pb-8 overflow-y-auto">
          {/* Tuner Card */}
          <section className="bg-white/60 backdrop-blur-xl p-6 rounded-2xl border border-white/60 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-display font-black text-xl flex items-center gap-2 text-[#004329]">
                <SlidersHorizontal className="w-5 h-5" /> AI Tuner
              </h3>
              <span className="text-[10px] font-black bg-[#004329]/10 text-[#004329] px-2 py-1 rounded">
                ACTIVE
              </span>
            </div>

            <div className="space-y-8">
              {/* Terrain Mode Slider */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold uppercase tracking-widest text-[#404942]">
                    Terrain Mode
                  </label>
                  <span className="text-[10px] font-bold text-[#004329]">
                    {terrainMode >= 80 ? "4x4 Extreme" : terrainMode >= 50 ? "Trail Ready" : "Paved Roads"}
                  </span>
                </div>
                <div className="relative h-2 w-full bg-[#e3e2e2] rounded-full">
                  <div
                    className="absolute h-full bg-[#004329] rounded-full"
                    style={{ width: `${terrainMode}%` }}
                  />
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={terrainMode}
                    onChange={(e) => setTerrainMode(Number(e.target.value))}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full"
                  />
                  <div
                    className="absolute top-1/2 -translate-y-1/2 w-5 h-5 bg-white border-4 border-[#004329] rounded-full shadow-lg cursor-pointer"
                    style={{ left: `calc(${terrainMode}% - 10px)` }}
                  />
                </div>
              </div>

              {/* Expedition Vibes */}
              <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-widest text-[#404942]">
                  Expedition Vibes
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {TERRAIN_VIBES.map(({ label, emoji }) => (
                    <button
                      key={label}
                      onClick={() => setSelectedVibe(label)}
                      className={`flex items-center justify-center gap-2 p-3 rounded-xl border-2 text-xs font-bold transition-all ${
                        selectedVibe === label
                          ? "border-[#004329] bg-[#004329]/5 text-[#004329]"
                          : "border-transparent bg-white/60 text-[#404942] hover:border-[#bfc9c0]"
                      }`}
                    >
                      <span>{emoji}</span> {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Privacy Shield toggle */}
              <div className="pt-4 border-t border-[#bfc9c0]/30">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-widest text-[#404942]">
                    Privacy Shield
                  </span>
                  <div className="relative w-11 h-6 bg-[#004329] rounded-full cursor-pointer">
                    <div className="absolute top-1 right-1 w-4 h-4 bg-white rounded-full shadow-md" />
                  </div>
                </div>
                <p className="text-[10px] text-[#404942] leading-relaxed">
                  AI is refining matches based on your "{selectedVibe}" preferences.
                </p>
              </div>
            </div>
          </section>

          {/* Match Stats Card */}
          <div className="bg-[#004329] p-6 rounded-2xl text-white shadow-xl relative overflow-hidden">
            <div className="absolute -right-6 -bottom-6 opacity-10">
              <MapPin className="w-24 h-24" />
            </div>
            <div className="relative z-10">
              <div className="text-3xl font-display font-black mb-1">12</div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-[#93d5ad]">
                Perfect Matches Found
              </div>
              <div className="mt-4 flex items-center gap-1">
                <div className="w-7 h-7 rounded-full bg-[#1a5c3d] border-2 border-[#004329] flex items-center justify-center text-[10px] font-bold">
                  M
                </div>
                <div className="w-7 h-7 rounded-full bg-[#1a5c3d] border-2 border-[#004329] -ml-2 flex items-center justify-center text-[10px] font-bold">
                  E
                </div>
                <div className="w-7 h-7 rounded-full bg-[#1a5c3d] border-2 border-[#004329] -ml-2 flex items-center justify-center text-[10px] font-bold">
                  +10
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Main: Card Stack */}
        <div className="flex-1 flex flex-col min-h-0">
          {/* Header */}
          <header className="mb-6 flex justify-between items-center px-2">
            <div>
              <h1 className="font-display text-3xl md:text-4xl font-black tracking-tight text-[#004329]">
                Discover
              </h1>
              <p className="text-[#404942] text-sm font-medium">Swipe through AI-matched RVs for sale</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleSwipe("left")}
                className="w-12 h-12 rounded-full border border-[#bfc9c0] flex items-center justify-center hover:bg-white transition-colors"
                title="Skip (←)"
              >
                <X className="w-5 h-5 text-[#707972]" />
              </button>
              <button
                onClick={() => handleSwipe("up")}
                className="w-12 h-12 rounded-full border border-[#bfc9c0] flex items-center justify-center hover:bg-white transition-colors"
                title="Super Like (↑)"
              >
                <Zap className="w-5 h-5 text-[#004329]" />
              </button>
              <button
                onClick={() => handleSwipe("right")}
                className="w-12 h-12 rounded-full bg-[#004329] text-white flex items-center justify-center shadow-lg shadow-[#004329]/20 hover:scale-105 active:scale-95 transition-all"
                title="Save (→)"
              >
                <Heart className="w-5 h-5 fill-white" />
              </button>
            </div>
          </header>

          {/* Journey Progress (mobile) */}
          <div className="flex items-center gap-3 mb-4 lg:hidden px-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#004329]/60">
              Journey Progress
            </span>
            <div className="flex-1 h-1.5 bg-[#e9e8e7] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#004329] rounded-full"
                style={{ width: `${journeyProgress}%` }}
              />
            </div>
            <span className="text-xs font-bold text-[#004329]">{journeyProgress}%</span>
          </div>

          {/* Card Stack */}
          <div className="flex-1 relative flex items-start justify-center" style={{ perspective: "1000px" }}>
            {/* Background decorative cards */}
            <div className="absolute w-full max-w-2xl h-[85%] bg-[#efeded] border border-[#bfc9c0]/30 rounded-2xl -rotate-2 -translate-y-4 opacity-40 top-0" />
            <div className="absolute w-full max-w-2xl h-[92%] bg-[#e9e8e7] border border-[#bfc9c0]/30 rounded-2xl rotate-1 -translate-y-2 opacity-60 top-0" />

            {/* Active Card */}
            <div
              ref={cardRef}
              className={`relative w-full max-w-2xl bg-white rounded-[2rem] shadow-[0_32px_64px_rgba(0,0,0,0.12)] border border-white/50 overflow-hidden flex flex-col transition-all duration-350 ease-out ${swipeClass}`}
              style={{
                minHeight: "560px",
                animation: swipeState === "none" ? "pop 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)" : undefined,
              }}
            >
              {/* Card Image Area */}
              <div className="relative h-[55%] overflow-hidden bg-gradient-to-br from-[#004329]/20 to-[#1a5c3d]/10 min-h-[300px]">
                <div className="w-full h-full flex items-center justify-center">
                  <div className="text-6xl">🏕</div>
                </div>

                {/* Match Badge */}
                <div className="absolute top-6 left-6 flex flex-col gap-3">
                  <div className="glimmer-badge text-[#241a00] px-4 py-2 rounded-full flex items-center gap-2 shadow-xl border border-white/40">
                    <span className="text-sm">✨</span>
                    <span className="text-[11px] font-black uppercase tracking-tighter">
                      {card.matchScore}% Match
                    </span>
                  </div>
                </div>

                {/* Match Ring */}
                <div className="absolute top-6 right-6 w-16 h-16 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center border border-white/30">
                  <svg className="w-14 h-14" viewBox="0 0 100 100">
                    <circle
                      className="text-white/20"
                      cx="50"
                      cy="50"
                      fill="transparent"
                      r="40"
                      stroke="currentColor"
                      strokeWidth="8"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      fill="transparent"
                      r="40"
                      stroke="white"
                      strokeLinecap="round"
                      strokeWidth="8"
                      style={{
                        strokeDasharray: "251.2",
                        strokeDashoffset: `${251.2 * (1 - card.matchScore / 100)}`,
                        transform: "rotate(-90deg)",
                        transformOrigin: "50% 50%",
                        transition: "stroke-dashoffset 0.6s ease-in-out",
                      }}
                    />
                  </svg>
                  <span className="absolute text-[9px] font-black text-white text-center leading-tight">
                    REL
                  </span>
                </div>

                {/* Card Title Overlay */}
                <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8 bg-gradient-to-t from-black/80 via-black/40 to-transparent">
                  <div className="flex justify-between items-end">
                    <div>
                      <h3 className="font-display font-black text-2xl md:text-3xl text-white mb-2 tracking-tight">
                        {card.name}
                      </h3>
                      <div className="flex gap-3 text-xs font-bold text-white/80 uppercase tracking-widest flex-wrap">
                        <span>{card.sleeps} Sleeps</span>
                        <span>•</span>
                        <span>{card.drivetrain}</span>
                        <span>•</span>
                        <span>{card.length}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-white/60 text-xs font-bold uppercase tracking-widest">Asking Price</p>
                      <p className="text-2xl md:text-3xl font-display font-black text-white">
                        ${card.price.toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-6 md:p-8 flex-1 flex flex-col">
                {/* Feature Tags */}
                <div className="flex gap-2 mb-5 flex-wrap">
                  {card.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 bg-[#e9e8e7] rounded-full text-[10px] font-bold uppercase text-[#404942]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                {/* AI Rationale */}
                <div className="flex-1 bg-[#004329]/5 rounded-2xl p-5 border-l-4 border-[#004329]/40">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[#004329] text-sm">🧠</span>
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#004329]">
                      AI Rationale
                    </span>
                  </div>
                  <p className="text-sm italic text-[#404942] leading-relaxed">"{card.aiRationale}"</p>
                </div>

                {/* Location */}
                <div className="flex items-center gap-1 mt-4 text-xs text-[#404942]">
                  <MapPin className="w-3.5 h-3.5" />
                  {card.location}
                </div>

                {/* Actions */}
                <div className="mt-5 flex gap-4">
                  <button className="flex-1 py-4 bg-[#004329] text-white font-black uppercase tracking-widest text-xs rounded-2xl shadow-xl shadow-[#004329]/20 hover:shadow-[#004329]/30 active:scale-95 transition-all">
                    View Listing
                  </button>
                  <button className="w-14 h-14 border-2 border-[#bfc9c0] flex items-center justify-center rounded-2xl hover:bg-[#f5f3f3] transition-all active:scale-95">
                    <span className="text-[#004329] text-lg">↗</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Keyboard hints */}
          <div className="mt-4 hidden md:flex justify-center gap-8 text-[#404942]/40 font-bold text-[10px] uppercase tracking-widest pb-4">
            <span className="flex items-center gap-2">
              <span className="px-2 py-1 bg-white border border-[#bfc9c0]/30 rounded text-xs">←</span> Pass
            </span>
            <span className="flex items-center gap-2">
              <span className="px-2 py-1 bg-white border border-[#bfc9c0]/30 rounded text-xs">↑</span> Super Like
            </span>
            <span className="flex items-center gap-2">
              <span className="px-2 py-1 bg-white border border-[#bfc9c0]/30 rounded text-xs">→</span> Save
            </span>
          </div>
        </div>
      </div>
    </Layout>
  );
}
