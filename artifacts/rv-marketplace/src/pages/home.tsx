import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { SEO } from "@/components/seo";
import { ListingCard } from "@/components/listing-card";
import { useGetListings } from "@workspace/api-client-react";
import { trackEvent } from "@/lib/analytics";
import {
  ArrowRight,
  Sparkles,
  Search,
  MessageSquare,
  CheckCircle2,
  X as XIcon,
  Zap,
  Shield,
  TrendingDown,
  ChevronDown,
  ChevronUp,
  Users,
  BarChart3,
  Clock,
  Star,
} from "lucide-react";

function StatChip({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-center px-6 py-4 bg-white/10 backdrop-blur rounded-2xl border border-white/20 min-w-[130px]">
      <span className="text-2xl font-black text-white leading-none">{value}</span>
      <span className="text-xs text-white/70 font-medium mt-1 text-center">{label}</span>
    </div>
  );
}

function TrustChip({ icon: Icon, value, label, color }: { icon: React.ElementType; value: string; label: string; color: string }) {
  return (
    <div className="flex items-center gap-4 bg-white rounded-2xl px-6 py-5 shadow-sm border border-[#e3e2e2] flex-1 min-w-[180px]">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <div className="text-xl font-black text-[#1b1c1c]">{value}</div>
        <div className="text-sm text-[#707972] font-medium">{label}</div>
      </div>
    </div>
  );
}

function HowItWorksStep({ number, title, description, icon: Icon }: { number: number; title: string; description: string; icon: React.ElementType }) {
  return (
    <div className="flex flex-col items-center text-center gap-4">
      <div className="relative">
        <div className="w-16 h-16 bg-[#004329] rounded-2xl flex items-center justify-center shadow-lg">
          <Icon className="w-7 h-7 text-[#aff1c8]" />
        </div>
        <div className="absolute -top-2 -right-2 w-6 h-6 bg-[#ffe08b] rounded-full flex items-center justify-center text-[#241a00] text-xs font-black">
          {number}
        </div>
      </div>
      <h4 className="text-lg font-bold text-[#1b1c1c]">{title}</h4>
      <p className="text-sm text-[#707972] leading-relaxed max-w-[220px]">{description}</p>
    </div>
  );
}

function BenefitCard({ icon: Icon, title, description, accent }: { icon: React.ElementType; title: string; description: string; accent: string }) {
  return (
    <div className="bg-white rounded-3xl p-8 border border-[#e3e2e2] shadow-sm hover:shadow-md transition-shadow">
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-5 ${accent}`}>
        <Icon className="w-6 h-6" />
      </div>
      <h4 className="text-xl font-bold text-[#1b1c1c] mb-3">{title}</h4>
      <p className="text-[#707972] leading-relaxed text-sm">{description}</p>
    </div>
  );
}

function FAQItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-[#e3e2e2] last:border-0">
      <button
        className="w-full flex items-center justify-between py-5 text-left gap-4"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <span className="font-semibold text-[#1b1c1c] text-base">{question}</span>
        {open ? (
          <ChevronUp className="w-5 h-5 text-[#004329] flex-shrink-0" />
        ) : (
          <ChevronDown className="w-5 h-5 text-[#707972] flex-shrink-0" />
        )}
      </button>
      {open && (
        <div className="pb-5 text-[#404942] text-sm leading-relaxed">
          {answer}
        </div>
      )}
    </div>
  );
}

const CHECK = <CheckCircle2 className="w-5 h-5 text-[#004329]" />;
const CROSS = <XIcon className="w-5 h-5 text-[#d04040]" />;

const comparisonRows = [
  { feature: "Real-time listing freshness", lotlink: CHECK, traditional: CROSS },
  { feature: "AI deal scoring on every RV", lotlink: CHECK, traditional: CROSS },
  { feature: "Tow capacity compatibility check", lotlink: CHECK, traditional: CROSS },
  { feature: "AI-powered personalized matching", lotlink: CHECK, traditional: CROSS },
  { feature: "Integrated trip planning", lotlink: CHECK, traditional: CROSS },
  { feature: "Free to browse", lotlink: CHECK, traditional: CHECK },
];

const faqs = [
  {
    question: "How does LotLink find RVs?",
    answer: "LotLink aggregates inventory from verified dealers and private sellers across the country in real time. Our system continuously refreshes listings so you never see a sold or stale unit — every listing you browse is live and available."
  },
  {
    question: "Is browsing free?",
    answer: "Yes, browsing LotLink is completely free. You can search thousands of listings, view deal scores, check tow compatibility, and use the AI Outfitter at no cost. Creating an account is also free and unlocks saved searches, price alerts, and more."
  },
  {
    question: "How does AI matching work?",
    answer: "Our AI Outfitter asks you a few questions about how you plan to use your RV — who's coming, what terrain you want to explore, and what your tow vehicle can handle. It then returns a ranked shortlist of specific listings that match your situation, not just your keyword search."
  },
  {
    question: "Do listings go stale on LotLink?",
    answer: "No. That's one of the core problems we solve. Traditional RV sites can show listings that sold weeks ago. LotLink syncs with dealer inventory systems and validates private listings regularly, so what you see is what's actually available."
  },
  {
    question: "Can I sell my RV on LotLink?",
    answer: "Yes. Private sellers can list their RV through our self-serve listing flow. We provide AI-powered pricing guidance based on market comps so you can list at the right price from day one. Dealers can also connect their inventory feed for automatic syncing."
  },
  {
    question: "What types of RVs are listed on LotLink?",
    answer: "LotLink carries Class A, Class B, and Class C motorhomes, fifth wheels, travel trailers, toy haulers, pop-up campers, and truck campers. We also include expandable hybrids and high-end overlanding builds."
  },
  {
    question: "What states are covered?",
    answer: "LotLink has listings across all 50 states. Inventory density is highest in the Sun Belt, Pacific Northwest, Mountain West, and Great Lakes region — areas with strong RV culture and dealer networks."
  },
  {
    question: "What is deal scoring?",
    answer: "Every listing on LotLink gets a Deal Score — Great Deal, Good Deal, Fair Deal, or Overpriced — based on how its price compares to the estimated market value for that year, make, model, length, and condition. We surface potential savings so you can negotiate with confidence."
  },
];

export function Home() {
  const { data: featuredData } = useGetListings({ limit: 6, sort: "best_deal" });
  const { data: totalData } = useGetListings({ limit: 1 });
  const [outfitterInput, setOutfitterInput] = useState("");
  const [, navigate] = useLocation();

  useEffect(() => {
    trackEvent("page_view", { metadata: { page: "home" } });
  }, []);

  const listings = featuredData?.listings ?? [];
  const inventoryCount = totalData?.total ?? null;

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "LotLink",
    "url": "https://lotlink.com",
    "logo": "https://lotlink.com/opengraph.jpg",
    "description": "LotLink is the AI-powered RV marketplace connecting buyers with dealers through intelligent deal scoring and tow matching.",
    "sameAs": []
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "LotLink",
    "url": "https://lotlink.com",
    "potentialAction": {
      "@type": "SearchAction",
      "target": {
        "@type": "EntryPoint",
        "urlTemplate": "https://lotlink.com/browse?q={search_term_string}"
      },
      "query-input": "required name=search_term_string"
    }
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "How does LotLink's AI deal scoring work?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "LotLink analyzes real-time market data to compare each RV listing against similar vehicles, giving every listing a deal score from Great Deal to Overpriced so you know exactly how a price stacks up."
        }
      },
      {
        "@type": "Question",
        "name": "Can I list my RV for sale on LotLink?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes. Sellers can list any RV — Class A, Travel Trailer, Overlander, and more — and reach serious buyers with AI-powered pricing recommendations."
        }
      },
      {
        "@type": "Question",
        "name": "What is the tow matching feature?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Tow matching lets you enter your tow vehicle's make, model, and year to instantly verify whether your vehicle can safely tow a specific RV listing based on weight ratings."
        }
      }
    ]
  };

  return (
    <Layout>
      <SEO
        title="Buy & Sell RVs with AI Deal Scoring"
        description="Find your perfect RV on LotLink — the AI-powered marketplace with real-time deal scoring, tow matching, and thousands of Class A, B, C, and trailer listings nationwide."
        canonical="https://lotlink.com/"
        jsonLd={[organizationSchema, websiteSchema, faqSchema]}
      />
      {/* ── Hero ─────────────────────────────────────────────────── */}
      <section className="relative min-h-[calc(100vh-80px)] flex items-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src={`${import.meta.env.BASE_URL}images/hero-bg.png`}
            alt="RV parked in a mountain landscape"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#002111]/85 via-[#002111]/50 to-transparent" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 w-full py-24">
          <div className="max-w-2xl space-y-6">
            <span className="inline-block bg-[#ffe08b] text-[#241a00] px-4 py-1.5 rounded-full text-sm font-black tracking-widest uppercase">
              AI-Powered RV Marketplace
            </span>
            <h1 className="text-5xl md:text-7xl font-display font-black text-white leading-[1.0] tracking-tighter">
              Find the Right RV.<br />
              <span className="text-[#aff1c8]">Skip the Guesswork.</span>
            </h1>
            <p className="text-lg text-white/85 max-w-xl leading-relaxed">
              LotLink connects buyers with real, fresh inventory — scored for deal quality, matched to your tow vehicle, and filtered by how you actually camp. No stale listings, no dealer runaround.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link href="/browse">
                <button className="bg-[#004329] text-white px-8 py-4 rounded-full font-black text-base flex items-center gap-2 hover:bg-[#1a5c3d] transition-colors shadow-lg">
                  Browse RVs
                  <ArrowRight className="w-5 h-5" />
                </button>
              </Link>
              <Link href="/outfitter">
                <button className="bg-white/15 backdrop-blur text-white px-8 py-4 rounded-full font-black text-base flex items-center gap-2 border border-white/30 hover:bg-white/25 transition-colors">
                  <Sparkles className="w-5 h-5 text-[#ffe08b]" />
                  Try AI Outfitter
                </button>
              </Link>
            </div>
            <div className="flex flex-wrap gap-3 pt-4">
              <StatChip value={inventoryCount ? `${inventoryCount.toLocaleString()}+` : "10,000+"} label="Live Listings" />
              <StatChip value="48,000+" label="AI Matches Made" />
              <StatChip value="$4,200" label="Avg. Deal Savings Found" />
            </div>
          </div>
        </div>
      </section>

      {/* ── Trust Strip ──────────────────────────────────────────── */}
      <section className="bg-[#f5f3f3] py-10 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex flex-wrap gap-4 justify-center">
          <TrustChip icon={BarChart3} value={inventoryCount ? `${inventoryCount.toLocaleString()}+` : "10,000+"} label="Live RV Listings" color="bg-[#aff1c8] text-[#004329]" />
          <TrustChip icon={Users} value="1,200+" label="Verified Dealers" color="bg-[#ffe08b] text-[#241a00]" />
          <TrustChip icon={Sparkles} value="120,000+" label="Buyer Sessions" color="bg-[#004329]/10 text-[#004329]" />
          <TrustChip icon={TrendingDown} value="$4,200" label="Avg. Savings Surfaced" color="bg-orange-100 text-orange-700" />
        </div>
      </section>

      {/* ── How It Works ─────────────────────────────────────────── */}
      <section className="py-20 md:py-28 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <span className="text-sm font-black uppercase tracking-widest text-[#924c00]">Simple process</span>
            <h2 className="text-4xl md:text-5xl font-display font-black text-[#1b1c1c] mt-3 mb-4 tracking-tighter">
              How LotLink Works
            </h2>
            <p className="text-[#707972] max-w-xl mx-auto">
              From first search to keys in hand — here's how buyers and dealers get the most out of LotLink.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-20">
            {/* Buyers */}
            <div>
              <h3 className="text-sm font-black uppercase tracking-widest text-[#004329] mb-8 text-center">For Buyers</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <HowItWorksStep number={1} icon={Search} title="Search & Filter" description="Browse real, live inventory with advanced filters — type, price, length, sleeps, location." />
                <HowItWorksStep number={2} icon={Sparkles} title="AI Matches You" description="Tell the AI Outfitter your travel style and it ranks the listings that actually fit your life." />
                <HowItWorksStep number={3} icon={MessageSquare} title="Connect & Buy" description="Contact the dealer or seller directly. No middlemen. No guessing on price." />
              </div>
            </div>

            {/* Dealers */}
            <div>
              <h3 className="text-sm font-black uppercase tracking-widest text-[#924c00] mb-8 text-center">For Dealers</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-sm mx-auto sm:max-w-none">
                <HowItWorksStep number={1} icon={Zap} title="Connect Inventory" description="Sync your lot in minutes via our dealer feed. Every unit goes live with deal scoring automatically." />
                <HowItWorksStep number={2} icon={Users} title="Get Qualified Leads" description="Buyers matched to your listings by AI are serious shoppers — not window browsers." />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Shopper Benefits ─────────────────────────────────────── */}
      <section className="py-20 md:py-28 px-4 sm:px-8 bg-[#f5f3f3]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <span className="text-sm font-black uppercase tracking-widest text-[#924c00]">Why buyers choose LotLink</span>
            <h2 className="text-4xl md:text-5xl font-display font-black text-[#1b1c1c] mt-3 mb-4 tracking-tighter">
              Shop Smarter, Not Harder
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <BenefitCard
              icon={Clock}
              title="No Stale Listings"
              description="Every listing on LotLink is live and verified. We sync with dealer inventory systems in real time so you never waste time on a unit that sold last month."
              accent="bg-[#aff1c8] text-[#004329]"
            />
            <BenefitCard
              icon={TrendingDown}
              title="Deal Score on Every RV"
              description="Each listing is compared against thousands of recent sales to give you a clear Deal Score — Great Deal to Overpriced — so you know exactly what you're looking at before you call."
              accent="bg-[#ffe08b] text-[#241a00]"
            />
            <BenefitCard
              icon={Shield}
              title="Tow, Fit & Trip Planning"
              description="Enter your tow vehicle and LotLink flags which RVs you can actually pull. Then plan your first trip without leaving the app — campgrounds, routes, and gear all included."
              accent="bg-[#004329]/10 text-[#004329]"
            />
          </div>
        </div>
      </section>

      {/* ── Featured Inventory ───────────────────────────────────── */}
      <section className="py-20 md:py-28 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
            <div>
              <span className="text-sm font-black uppercase tracking-widest text-[#924c00]">Best deals right now</span>
              <h2 className="text-4xl font-display font-black text-[#1b1c1c] mt-2 tracking-tighter">
                Featured Inventory
              </h2>
            </div>
            <Link href="/browse">
              <button className="flex items-center gap-2 text-[#004329] font-bold hover:underline text-sm">
                Browse all {inventoryCount ? `${inventoryCount.toLocaleString()} RVs` : "RVs"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </Link>
          </div>

          {listings.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {listings.slice(0, 6).map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-[#f5f3f3] rounded-[1.5rem] aspect-[4/3] animate-pulse" />
              ))}
            </div>
          )}

          <div className="mt-10 text-center">
            <Link href="/browse">
              <button className="bg-[#004329] text-white px-10 py-4 rounded-full font-black text-base flex items-center gap-3 mx-auto hover:bg-[#1a5c3d] transition-colors">
                Browse All RVs
                <ArrowRight className="w-5 h-5" />
              </button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── AI Outfitter Section ─────────────────────────────────── */}
      <section className="py-20 md:py-28 px-4 sm:px-8 bg-[#004329]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-20 items-center">
          <div className="text-white space-y-6">
            <div className="flex items-center gap-3">
              <Sparkles className="w-7 h-7 text-[#ffe08b]" />
              <span className="text-sm font-black uppercase tracking-widest text-[#ffe08b]">AI Outfitter</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-display font-black leading-tight tracking-tighter">
              Describe your trip.<br />
              <span className="text-[#aff1c8]">We'll find the rig.</span>
            </h2>
            <p className="text-white/80 text-base leading-relaxed">
              Instead of guessing at keywords, tell the AI Outfitter how you camp. It asks the right questions — group size, terrain, tow vehicle, trip length — and returns a ranked shortlist of real listings with a plain-English explanation of why each one fits.
            </p>
            <ul className="space-y-3">
              {[
                "Matches listings to your tow vehicle and trip style",
                "Explains why each RV made the list",
                "Links directly to live inventory you can buy today",
                "Better than keyword search — no manual filtering needed",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-white/90">
                  <CheckCircle2 className="w-5 h-5 text-[#aff1c8] flex-shrink-0 mt-0.5" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[#002111] rounded-3xl p-8 space-y-6 shadow-2xl">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-full bg-[#aff1c8]/20 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-[#aff1c8]" />
              </div>
              <span className="text-white font-bold text-sm">LotLink AI Outfitter</span>
              <span className="ml-auto text-[#aff1c8] text-xs font-semibold bg-[#aff1c8]/10 px-2 py-0.5 rounded-full">Online</span>
            </div>
            <div className="bg-[#004329]/40 rounded-2xl p-4 text-sm text-white/80 leading-relaxed">
              "I'm looking for something to tow with my F-150 for weekend trips — me, my partner, and our dog. We like dispersed camping so hookups aren't required."
            </div>
            <div className="bg-[#aff1c8]/10 rounded-2xl p-4 text-sm text-[#aff1c8] leading-relaxed">
              "Great fit for a payload-limited F-150! Here are 3 travel trailers under 7,500 lbs that sleep 2 comfortably and have solid dry-camping setups — all priced below market value..."
            </div>
            <div className="flex gap-3">
              <input
                type="text"
                value={outfitterInput}
                onChange={(e) => setOutfitterInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && outfitterInput.trim()) {
                    navigate(`/outfitter?q=${encodeURIComponent(outfitterInput)}`);
                  }
                }}
                className="bg-[#004329]/50 border border-[#aff1c8]/20 rounded-full px-5 py-3 w-full text-white placeholder-white/30 focus:ring-2 focus:ring-[#aff1c8] outline-none text-sm"
                placeholder="Describe your ideal RV trip..."
              />
              <Link href={`/outfitter${outfitterInput ? `?q=${encodeURIComponent(outfitterInput)}` : ""}`}>
                <button className="bg-[#aff1c8] text-[#002111] px-5 py-3 rounded-full font-black shadow-lg hover:bg-white transition-colors whitespace-nowrap text-sm">
                  Ask AI
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Comparison Table ─────────────────────────────────────── */}
      <section className="py-20 md:py-28 px-4 sm:px-8 bg-[#f5f3f3]">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <span className="text-sm font-black uppercase tracking-widest text-[#924c00]">See the difference</span>
            <h2 className="text-4xl md:text-5xl font-display font-black text-[#1b1c1c] mt-3 mb-4 tracking-tighter">
              LotLink vs. Traditional RV Shopping
            </h2>
            <p className="text-[#707972] max-w-lg mx-auto">
              Most RV search sites are digital classifieds with a search bar. LotLink is a marketplace built for how buyers actually make decisions.
            </p>
          </div>
          <div className="bg-white rounded-3xl overflow-hidden shadow-sm border border-[#e3e2e2]">
            <div className="grid grid-cols-3 bg-[#f5f3f3] border-b border-[#e3e2e2]">
              <div className="px-6 py-4 font-bold text-[#707972] text-sm">Feature</div>
              <div className="px-6 py-4 font-black text-[#004329] text-sm text-center">LotLink</div>
              <div className="px-6 py-4 font-semibold text-[#707972] text-sm text-center">Traditional Sites</div>
            </div>
            {comparisonRows.map((row, i) => (
              <div key={i} className={`grid grid-cols-3 border-b border-[#e3e2e2] last:border-0 ${i % 2 === 1 ? "bg-[#f5f3f3]/50" : ""}`}>
                <div className="px-6 py-4 text-sm text-[#1b1c1c] font-medium">{row.feature}</div>
                <div className="px-6 py-4 flex justify-center items-center">{row.lotlink}</div>
                <div className="px-6 py-4 flex justify-center items-center">{row.traditional}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Dealer Section ───────────────────────────────────────── */}
      <section className="py-20 md:py-28 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="bg-gradient-to-br from-[#004329] to-[#002111] rounded-3xl p-10 md:p-16 flex flex-col md:flex-row items-start md:items-center gap-10 md:gap-16">
            <div className="flex-1 space-y-6 text-white">
              <div>
                <span className="text-sm font-black uppercase tracking-widest text-[#ffe08b]">For Dealers</span>
                <h2 className="text-4xl md:text-5xl font-display font-black mt-3 leading-tight tracking-tighter">
                  Get in Front of<br />
                  <span className="text-[#aff1c8]">Serious Buyers.</span>
                </h2>
              </div>
              <p className="text-white/80 text-base leading-relaxed max-w-md">
                LotLink's AI matches your listings to buyers who are ready to act — not window shoppers. Less wasted time, lower cost per lead, fresher exposure.
              </p>
              <ul className="space-y-3">
                {[
                  "AI-driven lead qualification — buyers matched to your exact inventory",
                  "Real-time inventory syncing — no manual re-uploads",
                  "Deal scoring builds buyer confidence and accelerates decisions",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-white/90">
                    <Star className="w-4 h-4 text-[#ffe08b] flex-shrink-0 mt-0.5" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-4 md:items-center">
              <Link href="/dealers">
                <button className="bg-[#ffe08b] text-[#241a00] px-10 py-5 rounded-full font-black text-base hover:bg-white transition-colors shadow-lg whitespace-nowrap">
                  Get Started as a Dealer
                </button>
              </Link>
              <p className="text-white/50 text-xs text-center">No setup fees. Inventory live in minutes.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── FAQ Section ──────────────────────────────────────────── */}
      <section className="py-20 md:py-28 px-4 sm:px-8 bg-[#f5f3f3]">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <span className="text-sm font-black uppercase tracking-widest text-[#924c00]">Common questions</span>
            <h2 className="text-4xl md:text-5xl font-display font-black text-[#1b1c1c] mt-3 tracking-tighter">
              Frequently Asked Questions
            </h2>
          </div>
          <div className="bg-white rounded-3xl px-8 py-2 shadow-sm border border-[#e3e2e2]">
            {faqs.map((faq) => (
              <FAQItem key={faq.question} question={faq.question} answer={faq.answer} />
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA Block ──────────────────────────────────────── */}
      <section className="py-20 md:py-32 px-4 sm:px-8 bg-[#004329]">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <h2 className="text-4xl md:text-6xl font-display font-black text-white tracking-tighter leading-tight">
            Ready to Find Your<br />
            <span className="text-[#aff1c8]">Perfect RV?</span>
          </h2>
          <p className="text-white/75 text-lg max-w-xl mx-auto leading-relaxed">
            Browse thousands of live listings with AI deal scoring, or let our AI Outfitter do the work for you — it's free either way.
          </p>
          <div className="flex flex-wrap gap-4 justify-center pt-2">
            <Link href="/browse">
              <button className="bg-[#ffe08b] text-[#241a00] px-10 py-5 rounded-full font-black text-base flex items-center gap-2 hover:bg-white transition-colors shadow-xl">
                Browse RVs
                <ArrowRight className="w-5 h-5" />
              </button>
            </Link>
            <Link href="/outfitter">
              <button className="bg-white/15 backdrop-blur text-white px-10 py-5 rounded-full font-black text-base flex items-center gap-2 border border-white/30 hover:bg-white/25 transition-colors">
                <Sparkles className="w-5 h-5 text-[#ffe08b]" />
                Talk to the AI Outfitter
              </button>
            </Link>
          </div>
        </div>
      </section>
    </Layout>
  );
}
