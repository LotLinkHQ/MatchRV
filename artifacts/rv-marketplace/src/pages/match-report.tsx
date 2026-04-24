import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { SEO } from "@/components/seo";
import { trackEvent } from "@/lib/analytics";
import {
  ArrowRight, Award, TrendingDown, Sparkles, Check, AlertCircle,
  MapPin, Calendar, Bed, Ruler, FileDown, RefreshCcw, Mail,
} from "lucide-react";

type Pick = {
  tier: "best_overall" | "best_value" | "upgrade";
  whyItFits: string;
  tradeoffs: string[];
  priceContext: string;
  listing: {
    id: number;
    title: string;
    make: string;
    model: string;
    year: number;
    type: string;
    price: number;
    marketValue: number;
    dealScore: string;
    dealSavings: number;
    length: number | null;
    sleeps: number;
    location: string;
    state: string;
    dealerName: string;
    images: string[];
    daysOnMarket: number;
    condition: string;
  };
};

type Report = {
  reportId: string;
  generatedAt: string;
  expertSummary: string;
  picks: Pick[];
  totalConsidered: number;
  quiz?: {
    budgetMax?: number;
    driveType?: string;
    useCase?: string;
    [key: string]: unknown;
  };
};

const TIER_META = {
  best_overall: {
    label: "Best Overall Match",
    icon: Award,
    color: "bg-[#004329] text-[#aff1c8]",
    pillBg: "bg-[#004329]",
    pillText: "text-white",
  },
  best_value: {
    label: "Best Value",
    icon: TrendingDown,
    color: "bg-[#aff1c8] text-[#004329]",
    pillBg: "bg-[#aff1c8]",
    pillText: "text-[#004329]",
  },
  upgrade: {
    label: "Upgrade Option",
    icon: Sparkles,
    color: "bg-[#ffe08b] text-[#241a00]",
    pillBg: "bg-[#ffe08b]",
    pillText: "text-[#241a00]",
  },
} as const;

function formatType(t: string): string {
  return t.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function MatchReport() {
  const [, navigate] = useLocation();
  const [report, setReport] = useState<Report | null>(null);
  const [emailSent, setEmailSent] = useState(false);
  const [email, setEmail] = useState("");

  useEffect(() => {
    const raw = sessionStorage.getItem("matchrv_report");
    if (!raw) {
      navigate("/match");
      return;
    }
    try {
      const r = JSON.parse(raw) as Report;
      setReport(r);
      // Fire quiz_complete to GA4 with useful dimensions
      const bestOverall = r.picks.find((p) => p.tier === "best_overall");
      trackEvent("quiz_complete", {
        metadata: {
          report_id: r.reportId,
          picks_count: r.picks.length,
          top_pick_type: bestOverall?.listing?.type ?? null,
          top_pick_price: bestOverall?.listing?.price ?? null,
          budget_max: r.quiz?.budgetMax ?? null,
          drive_type: r.quiz?.driveType ?? null,
          use_case: r.quiz?.useCase ?? null,
          total_considered: r.totalConsidered ?? null,
        },
      });
    } catch {
      navigate("/match");
    }
  }, [navigate]);

  if (!report) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <p className="text-[#707972]">Loading your report…</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEO
        title="Your RV Match Report"
        description="Personalized RV recommendations based on your lifestyle, budget, and tow vehicle."
        canonical="https://matchrv.com/match-report"
      />

      {/* Hero */}
      <section className="bg-[#002111] text-white py-12 sm:py-16 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-5 h-5 text-[#aff1c8]" />
            <span className="text-xs font-black uppercase tracking-widest text-[#aff1c8]">Your Personalized Report</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-display font-black tracking-tighter mb-4">
            Your RV Match Report
          </h1>
          <p className="text-white/80 text-base sm:text-lg leading-relaxed max-w-3xl">
            {report.expertSummary || "Based on your profile, here are the three RVs we think are worth your attention. Each one balances your needs differently — read the tradeoffs honestly before reaching out."}
          </p>
          <div className="flex flex-wrap gap-4 mt-6 text-sm text-white/60">
            <span>Considered <strong className="text-white">{report.totalConsidered}</strong> live listings</span>
            <span>•</span>
            <span>Generated {new Date(report.generatedAt).toLocaleString()}</span>
          </div>
        </div>
      </section>

      {/* Picks */}
      <section className="py-12 px-4 bg-[#faf9f8]">
        <div className="max-w-5xl mx-auto space-y-8">
          {report.picks.map((p) => (
            <PickCard key={p.tier} pick={p} />
          ))}
        </div>
      </section>

      {/* Save / Email Report */}
      <section className="py-12 px-4 bg-white">
        <div className="max-w-3xl mx-auto bg-[#f5f3f3] rounded-3xl p-8 sm:p-10 border border-[#e3e2e2]">
          <div className="flex items-start gap-4 mb-5">
            <div className="w-12 h-12 rounded-xl bg-[#004329] flex items-center justify-center flex-shrink-0">
              <Mail className="w-6 h-6 text-[#aff1c8]" />
            </div>
            <div>
              <h3 className="text-xl font-display font-black text-[#1b1c1c]">Save this report to your inbox</h3>
              <p className="text-sm text-[#707972] mt-1">We'll email you the report plus alert you if any of these picks drop in price.</p>
            </div>
          </div>
          {emailSent ? (
            <div className="flex items-center gap-2 text-[#004329] font-bold">
              <Check className="w-5 h-5" /> Sent. Check your inbox.
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!email) return;
                trackEvent("match_report_email_save", { metadata: { reportId: report.reportId } });
                // TODO: wire to lead endpoint when ready
                setEmailSent(true);
              }}
              className="flex flex-col sm:flex-row gap-3"
            >
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="flex-1 px-5 py-3 rounded-full border border-[#e3e2e2] focus:ring-2 focus:ring-[#004329] outline-none text-sm"
              />
              <button type="submit" className="bg-[#004329] text-white px-7 py-3 rounded-full font-black text-sm hover:bg-[#1a5c3d] transition-colors flex items-center justify-center gap-2">
                <FileDown className="w-4 h-4" /> Email Me This Report
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Next steps */}
      <section className="py-12 px-4 bg-[#faf9f8]">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link href="/match">
            <button className="w-full h-full bg-white border border-[#e3e2e2] rounded-2xl p-6 text-left hover:border-[#004329] transition-colors">
              <RefreshCcw className="w-6 h-6 text-[#004329] mb-3" />
              <div className="font-bold text-[#1b1c1c]">Retake the quiz</div>
              <div className="text-sm text-[#707972] mt-1">Adjust your answers and rebuild the report.</div>
            </button>
          </Link>
          <Link href="/outfitter">
            <button className="w-full h-full bg-white border border-[#e3e2e2] rounded-2xl p-6 text-left hover:border-[#004329] transition-colors">
              <Sparkles className="w-6 h-6 text-[#004329] mb-3" />
              <div className="font-bold text-[#1b1c1c]">Talk to the AI Outfitter</div>
              <div className="text-sm text-[#707972] mt-1">Ask follow-up questions about your picks or anything else.</div>
            </button>
          </Link>
          <Link href="/browse">
            <button className="w-full h-full bg-white border border-[#e3e2e2] rounded-2xl p-6 text-left hover:border-[#004329] transition-colors">
              <ArrowRight className="w-6 h-6 text-[#004329] mb-3" />
              <div className="font-bold text-[#1b1c1c]">Browse all inventory</div>
              <div className="text-sm text-[#707972] mt-1">Already know what you're looking for? See every listing.</div>
            </button>
          </Link>
        </div>
      </section>
    </Layout>
  );
}

function PickCard({ pick }: { pick: Pick }) {
  const meta = TIER_META[pick.tier];
  const Icon = meta.icon;
  const l = pick.listing;
  const img = l.images[0];

  return (
    <article className="bg-white rounded-3xl border border-[#e3e2e2] overflow-hidden shadow-sm">
      {/* Tier banner */}
      <div className={`${meta.color} px-6 py-3 flex items-center gap-3`}>
        <Icon className="w-5 h-5" />
        <span className="font-black uppercase tracking-widest text-sm">{meta.label}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-0">
        {/* Image */}
        <div className="md:col-span-2 bg-[#f5f3f3] aspect-[4/3] md:aspect-auto md:min-h-[280px] relative">
          {img ? (
            <img src={img} alt={l.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#707972] text-sm">No photo</div>
          )}
          {l.dealSavings > 0 && (
            <div className="absolute top-3 left-3 bg-[#004329] text-white px-3 py-1 rounded-full text-xs font-black">
              ${l.dealSavings.toLocaleString()} below market
            </div>
          )}
        </div>

        {/* Body */}
        <div className="md:col-span-3 p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#707972]">{formatType(l.type)} • {l.condition === "new" ? "New" : "Used"}</p>
              <h3 className="text-xl sm:text-2xl font-display font-black text-[#1b1c1c] tracking-tight mt-1">
                {l.year} {l.make} {l.model}
              </h3>
            </div>
            <div className="text-right">
              <div className="text-2xl sm:text-3xl font-black text-[#004329]">${l.price.toLocaleString()}</div>
              <div className="text-xs text-[#707972]">Market: ${l.marketValue.toLocaleString()}</div>
            </div>
          </div>

          {/* Specs */}
          <div className="flex flex-wrap gap-3 mb-5 text-xs text-[#404942]">
            <span className="inline-flex items-center gap-1.5 bg-[#f5f3f3] px-3 py-1.5 rounded-full"><Bed className="w-3.5 h-3.5" /> Sleeps {l.sleeps}</span>
            {l.length && <span className="inline-flex items-center gap-1.5 bg-[#f5f3f3] px-3 py-1.5 rounded-full"><Ruler className="w-3.5 h-3.5" /> {l.length}ft</span>}
            <span className="inline-flex items-center gap-1.5 bg-[#f5f3f3] px-3 py-1.5 rounded-full"><MapPin className="w-3.5 h-3.5" /> {l.location}</span>
            <span className="inline-flex items-center gap-1.5 bg-[#f5f3f3] px-3 py-1.5 rounded-full"><Calendar className="w-3.5 h-3.5" /> {l.daysOnMarket}d on market</span>
          </div>

          {/* Why it fits */}
          {pick.whyItFits && (
            <div className="mb-5">
              <h4 className="text-xs font-black uppercase tracking-widest text-[#004329] mb-2">Why it fits you</h4>
              <p className="text-sm text-[#1b1c1c] leading-relaxed">{pick.whyItFits}</p>
            </div>
          )}

          {/* Tradeoffs */}
          {pick.tradeoffs.length > 0 && (
            <div className="mb-5">
              <h4 className="text-xs font-black uppercase tracking-widest text-[#924c00] mb-2 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" /> Honest tradeoffs
              </h4>
              <ul className="space-y-1.5">
                {pick.tradeoffs.map((t, i) => (
                  <li key={i} className="text-sm text-[#404942] leading-relaxed flex gap-2">
                    <span className="text-[#924c00]">•</span>{t}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Price context */}
          {pick.priceContext && (
            <div className="mb-6 text-xs text-[#707972] italic">{pick.priceContext}</div>
          )}

          {/* CTAs */}
          <div className="flex flex-wrap gap-3">
            <Link href={`/listing/${l.id}`}>
              <button className="bg-[#004329] text-white px-6 py-3 rounded-full font-black text-sm flex items-center gap-2 hover:bg-[#1a5c3d] transition-colors">
                See This RV <ArrowRight className="w-4 h-4" />
              </button>
            </Link>
            <Link href={`/listing/${l.id}#contact`}>
              <button className="bg-white text-[#004329] border-2 border-[#004329] px-6 py-3 rounded-full font-black text-sm hover:bg-[#aff1c8]/20 transition-colors">
                Contact Dealer
              </button>
            </Link>
          </div>

          <p className="text-xs text-[#707972] mt-4">{l.dealerName}</p>
        </div>
      </div>
    </article>
  );
}
