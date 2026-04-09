import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { SEO } from "@/components/seo";
import { useGetListings } from "@workspace/api-client-react";
import { trackEvent } from "@/lib/analytics";
import { ArrowRight, Sparkles } from "lucide-react";

export function Home() {
  const { data: featuredData } = useGetListings({ limit: 550 });
  const { data: totalData } = useGetListings({ limit: 1 });
  const [outfitterInput, setOutfitterInput] = useState("");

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
      {/* Hero Section */}
      <section className="relative min-h-[calc(100vh-80px)] flex items-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src={`${import.meta.env.BASE_URL}images/hero-bg.png`}
            alt="RV parked in a mountain landscape"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#002111]/80 via-[#002111]/40 to-transparent" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 w-full py-24">
          <div className="max-w-2xl space-y-8">
            <span className="inline-block bg-[#ffe08b] text-[#241a00] px-4 py-1.5 rounded-full text-sm font-black tracking-widest uppercase">
              The Pinnacle of Freedom
            </span>
            <h1 className="text-6xl md:text-8xl font-display font-black text-white leading-[0.9] tracking-tighter">
              CHASE THE <br />
              <span className="text-[#aff1c8]">HORIZON.</span>
            </h1>
            <p className="text-xl text-white/90 max-w-lg leading-relaxed">
              Experience the ultimate expedition. Unmatched luxury meets the raw power of the great outdoors.
            </p>
            <div className="flex flex-wrap gap-4 pt-4">
              <div className="group relative">
                <div className="absolute -inset-1 bg-gradient-to-r from-[#924c00] to-[#cda72b] rounded-full blur opacity-25 group-hover:opacity-75 transition duration-1000 group-hover:duration-200" />
                <Link href="/outfitter">
                  <button className="relative bg-[#924c00] text-white px-10 py-5 rounded-full font-black text-lg flex items-center gap-3 transition-transform hover:scale-105 active:scale-95">
                    START EXPEDITION
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </Link>
              </div>
            </div>
          </div>
        </div>

      </section>

      {/* AI Outfitter Bento Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 -mt-24 relative z-20 pb-24">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* AI Outfitter large card */}
          <div className="md:col-span-8 bg-[#004329] rounded-3xl overflow-hidden shadow-2xl relative min-h-[500px] flex flex-col justify-center p-8 md:p-12 text-white">
            <div className="absolute top-0 right-0 w-1/2 h-full opacity-20 mix-blend-overlay">
              <img
                src={`${import.meta.env.BASE_URL}images/hero-bg.png`}
                alt=""
                className="w-full h-full object-cover"
              />
            </div>
            <div className="relative z-10 space-y-6">
              <div className="flex items-center gap-3">
                <Sparkles className="w-8 h-8 text-[#ffe08b]" />
                <span className="text-[#ffe08b] font-black tracking-widest uppercase">Next-Gen Discovery</span>
              </div>
              <h2 className="text-4xl md:text-6xl font-display font-black leading-tight tracking-tighter">
                THE <span className="text-[#aff1c8] italic">AI</span> OUTFITTER.
              </h2>
              <p className="text-lg text-[#aff1c8]/80 max-w-md font-medium leading-relaxed">
                Tell us your vibe. We'll curate the rig, the route, and the gear. Pure adventure, zero planning fatigue.
              </p>
              <div className="flex gap-4 flex-col sm:flex-row">
                <input
                  type="text"
                  value={outfitterInput}
                  onChange={(e) => setOutfitterInput(e.target.value)}
                  className="bg-[#002111]/50 border-none rounded-full px-8 py-4 w-full max-w-sm text-white placeholder-white/40 focus:ring-2 focus:ring-[#aff1c8] outline-none"
                  placeholder="I want a mountain lake retreat for 4..."
                />
                <Link href={`/outfitter${outfitterInput ? `?q=${encodeURIComponent(outfitterInput)}` : ""}`}>
                  <button className="bg-[#aff1c8] text-[#002111] px-8 py-4 rounded-full font-black shadow-lg hover:bg-white transition-colors whitespace-nowrap">
                    GO
                  </button>
                </Link>
              </div>
            </div>
          </div>

          {/* Sell card */}
          <div className="md:col-span-4">
            <div className="bg-[#ffe08b] h-full rounded-3xl p-8 flex flex-col justify-between shadow-xl min-h-[300px]">
              <div className="space-y-4">
                <span className="text-[#241a00] font-black uppercase text-xs tracking-widest">For Sellers</span>
                <h3 className="text-3xl font-display font-black text-[#241a00] leading-none">SELL YOUR RIG FOR MORE.</h3>
              </div>
              <p className="text-[#241a00]/70 font-medium mt-4">List your Class A, Travel Trailer, or Overlander — reach serious buyers fast with AI-powered pricing.</p>
              <Link href="/sell">
                <button className="bg-[#241a00] text-white w-full py-4 rounded-full font-bold mt-4 hover:scale-[1.02] transition-transform">
                  List Your RV
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Shop Inventory CTA */}
      <section className="py-24 md:py-32 bg-[#f5f3f3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 text-center">
          <h2 className="text-4xl md:text-6xl font-display font-black text-[#004329] mb-6 tracking-tighter">
            {inventoryCount !== null ? (
              <>{inventoryCount.toLocaleString()} Premium RVs<br/>Ready for Adventure</>
            ) : (
              <><span className="inline-block w-32 h-14 bg-[#004329]/10 rounded-xl animate-pulse align-middle" />{" "}Premium RVs<br/>Ready for Adventure</>
            )}
          </h2>
          <p className="text-lg text-[#404942] mb-8 max-w-2xl mx-auto">
            Browse our complete inventory with advanced filters, deal scoring, and augmented reality dimension checking.
          </p>
          <Link href="/browse">
            <button className="bg-[#004329] text-white px-12 py-5 rounded-full font-black text-lg hover:scale-105 transition-transform flex items-center gap-3 mx-auto">
              Browse All RVs
              <ArrowRight className="w-5 h-5" />
            </button>
          </Link>
        </div>
      </section>

      {/* Get Off the Grid Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-24 md:py-32">
        <div className="bg-gradient-to-br from-white to-[#f5f3f3] rounded-[3rem] p-8 md:p-16 flex flex-col md:flex-row items-center gap-12 md:gap-20">
          <div className="md:w-1/2 relative">
            <div className="absolute -top-10 -left-10 text-[8rem] md:text-[10rem] font-display font-black text-[#004329]/5 select-none leading-none">
              OFF
            </div>
            <h2 className="text-4xl md:text-6xl font-display font-black text-[#1b1c1c] leading-tight tracking-tighter relative z-10">
              GET OFF THE <br />
              <span className="text-[#924c00] underline decoration-[#924c00]/30 underline-offset-8">GRID.</span>
            </h2>
            <div className="mt-8 space-y-6">
              <div className="flex gap-4">
                <span className="flex-shrink-0 w-12 h-12 bg-[#aff1c8] rounded-full flex items-center justify-center">
                  <span className="text-[#004329] text-lg">🗺</span>
                </span>
                <div>
                  <h5 className="text-xl font-bold">Uncharted Maps</h5>
                  <p className="text-[#404942]">Access exclusive boondocking locations curated by our staff.</p>
                </div>
              </div>
              <div className="flex gap-4">
                <span className="flex-shrink-0 w-12 h-12 bg-[#ffe08b] rounded-full flex items-center justify-center">
                  <span className="text-[#745b00] text-lg">🎯</span>
                </span>
                <div>
                  <h5 className="text-xl font-bold">24/7 Trailside Assist</h5>
                  <p className="text-[#404942]">We're with you from the freeway to the forest floor.</p>
                </div>
              </div>
            </div>
            <Link href="/outfitter">
              <button className="mt-8 bg-[#004329] text-white px-8 py-4 rounded-full font-black hover:scale-[1.02] transition-transform flex items-center gap-2">
                PLAN YOUR EXPEDITION
                <ArrowRight className="w-5 h-5" />
              </button>
            </Link>
          </div>
          <div className="md:w-1/2 grid grid-cols-2 gap-4">
            {listings.slice(0, 4).map((listing, i) => {
              const img = listing?.images?.[0] || `${import.meta.env.BASE_URL}images/hero-bg.png`;
              const offsets = ["", "-mt-8 md:-mt-12", "", "-mt-8 md:-mt-12"];
              const heights = ["h-48 md:h-64", "h-56 md:h-80", "h-56 md:h-80", "h-48 md:h-64"];
              return (
                <img
                  key={listing.id}
                  src={img}
                  alt={listing?.title || "RV listing"}
                  className={`rounded-3xl shadow-xl w-full ${heights[i]} ${offsets[i]} object-cover`}
                />
              );
            })}
          </div>
        </div>
      </section>
    </Layout>
  );
}
