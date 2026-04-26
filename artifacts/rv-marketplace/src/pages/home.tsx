import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { SEO } from "@/components/seo";
import { useGetListings } from "@workspace/api-client-react";
import { trackEvent } from "@/lib/analytics";
import {
  ArrowRight,
  Sparkles,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Award,
  TrendingDown,
  AlertCircle,
  Bed,
  MapPin,
  Shield,
  Users,
  Clock,
  Target,
} from "lucide-react";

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

const faqs = [
  {
    question: "What is the RV Match Report?",
    answer: "It's a personalized report that narrows the entire RV market down to three specific RVs that fit your situation: a Best Overall pick, a Best Value pick, and an Upgrade Option worth considering. Each pick includes why it fits, honest tradeoffs, and a price-vs-market read.",
  },
  {
    question: "Is it really free?",
    answer: "Yes. Free to take the quiz, free to see your full report, free to browse every recommendation. We make money helping dealers connect with serious buyers — not by charging you.",
  },
  {
    question: "How long does the quiz take?",
    answer: "About 90 seconds. Seven questions: how you'll use it, who's coming, towable vs. motorhome, your tow vehicle, budget, camping style, and any must-haves.",
  },
  {
    question: "How is this different from RVTrader or Craigslist?",
    answer: "Those are listing dumps — thousands of RVs and you do all the filtering. We do the opposite: tell us about you, we narrow it down to three picks worth your attention. The full inventory is still available if you want to browse, but the report is the point.",
  },
  {
    question: "Are the picks just the cheapest RVs?",
    answer: "No. Best Overall is scored on fit (tow safety, sleeping capacity, camping style, features). Best Value is the strongest deal in your range — great deal score plus savings vs. market. Upgrade is a stretch pick that might be worth the extra spend, with the tradeoffs spelled out.",
  },
  {
    question: "Can I retake the quiz?",
    answer: "Anytime. Your situation changes, your tow vehicle changes, your budget changes — retake it and we'll rebuild the report.",
  },
];

export function Home() {
  const { data: totalData } = useGetListings({ limit: 1 });
  const inventoryCount = totalData?.total ?? null;

  useEffect(() => {
    trackEvent("page_view", { metadata: { page: "home" } });
  }, []);

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "MatchRV",
    "url": "https://matchrv.com",
    "logo": "https://matchrv.com/opengraph.jpg",
    "description": "MatchRV builds personalized RV Match Reports — narrowing thousands of listings down to the three RVs that actually fit you.",
    "sameAs": [],
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "MatchRV",
    "url": "https://matchrv.com",
  };

  return (
    <Layout>
      <SEO
        title="Find the Right RV the First Time"
        description="Get a personalized RV Match Report based on your lifestyle, budget, and tow vehicle. We narrow thousands of listings down to the three RVs that actually fit you. Free."
        canonical="https://matchrv.com/"
        jsonLd={[organizationSchema, websiteSchema]}
      />

      {/* ── Hero ─────────────────────────────────────────────────── */}
      <section className="relative min-h-[calc(100vh-80px)] flex items-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src={`${import.meta.env.BASE_URL}images/hero-bg.png`}
            alt="RV parked in a mountain landscape"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#002111]/90 via-[#002111]/60 to-[#002111]/20" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 w-full py-20 sm:py-24">
          <div className="max-w-3xl space-y-6">
            <span className="inline-flex items-center gap-2 bg-[#aff1c8] text-[#002111] px-4 py-1.5 rounded-full text-xs font-black tracking-widest uppercase">
              <Sparkles className="w-3.5 h-3.5" /> Free RV Match Report
            </span>
            <h1 className="text-5xl sm:text-6xl md:text-7xl font-display font-black text-white leading-[1.0] tracking-tighter">
              BETTER RV DEALS.<br />
              <span className="text-[#aff1c8]">SMARTER DECISIONS.</span>
            </h1>
            <p className="text-lg sm:text-xl text-white/85 max-w-2xl leading-relaxed">
              Get a personalized RV Match Report based on your lifestyle, budget, and tow vehicle. We narrow {inventoryCount ? `${inventoryCount.toLocaleString()}+` : "thousands of"} listings down to the three RVs that actually fit you — Best Overall, Best Value, and one Upgrade pick worth considering.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link href="/match">
                <button
                  onClick={() => trackEvent("hero_cta_click", { metadata: { cta: "get_match_report" } })}
                  className="bg-[#ffe08b] text-[#241a00] px-8 py-4 rounded-full font-black text-base flex items-center gap-2 hover:bg-white transition-colors shadow-lg shadow-[#ffe08b]/30"
                >
                  Get My Free RV Match Report
                  <ArrowRight className="w-5 h-5" />
                </button>
              </Link>
              <Link href="/browse">
                <button className="bg-white/10 backdrop-blur text-white px-8 py-4 rounded-full font-bold text-base border border-white/30 hover:bg-white/20 transition-colors">
                  Or browse all inventory
                </button>
              </Link>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/70 pt-3">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#aff1c8]" /> Takes ~90 seconds</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#aff1c8]" /> No signup required</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#aff1c8]" /> Built by RV experts</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Problem / Promise ─────────────────────────────────────── */}
      <section className="bg-white py-16 sm:py-24 px-4 sm:px-8">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16 items-center">
          <div>
            <span className="text-xs font-black uppercase tracking-widest text-[#924c00]">The problem</span>
            <h2 className="text-3xl sm:text-4xl font-display font-black text-[#1b1c1c] mt-3 mb-5 tracking-tighter leading-tight">
              Buying an RV shouldn't feel like buying blind.
            </h2>
            <p className="text-[#404942] text-base leading-relaxed mb-4">
              Every other RV site does the same thing: dumps thousands of listings on you and says "good luck."
            </p>
            <p className="text-[#404942] text-base leading-relaxed mb-4">
              You spend weekends scrolling, comparing specs you don't fully understand, second-guessing tow ratings, and wondering if you're about to drop $80k on the wrong rig.
            </p>
            <p className="text-[#1b1c1c] text-base leading-relaxed font-semibold">
              We built MatchRV to fix that — by doing the narrowing for you.
            </p>
          </div>
          <div className="bg-[#faf9f8] rounded-3xl p-6 sm:p-8 border border-[#e3e2e2]">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#004329] flex items-center justify-center flex-shrink-0">
                <Target className="w-5 h-5 text-[#aff1c8]" />
              </div>
              <div>
                <h3 className="font-display font-black text-[#1b1c1c] text-lg">What you get</h3>
                <p className="text-sm text-[#707972]">A focused report — not a search results page</p>
              </div>
            </div>
            <ul className="space-y-3">
              {[
                { icon: Award, label: "Best Overall Match", desc: "The right RV for your specific situation" },
                { icon: TrendingDown, label: "Best Value Pick", desc: "Strongest deal in your budget" },
                { icon: Sparkles, label: "Upgrade Option", desc: "Worth-it stretch with honest tradeoffs" },
              ].map((it) => (
                <li key={it.label} className="flex items-start gap-3 bg-white rounded-2xl p-3 border border-[#e3e2e2]">
                  <it.icon className="w-5 h-5 text-[#004329] flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-[#1b1c1c] text-sm">{it.label}</div>
                    <div className="text-xs text-[#707972]">{it.desc}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── How It Works ─────────────────────────────────────────── */}
      <section className="py-16 sm:py-24 px-4 sm:px-8 bg-[#faf9f8]">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <span className="text-xs font-black uppercase tracking-widest text-[#924c00]">How it works</span>
            <h2 className="text-3xl sm:text-4xl font-display font-black text-[#1b1c1c] mt-3 mb-3 tracking-tighter">
              Three steps. About 90 seconds.
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { n: 1, title: "Answer 7 questions", desc: "Lifestyle, who's coming, tow vehicle, budget, camping style, and any must-haves." },
              { n: 2, title: "We score every listing", desc: "Tow safety, deal score, sleeping capacity, features, and your specific situation." },
              { n: 3, title: "Get your 3-pick report", desc: "Best Overall, Best Value, Upgrade — with honest tradeoffs and clear next steps." },
            ].map((s) => (
              <div key={s.n} className="bg-white rounded-2xl p-6 border border-[#e3e2e2]">
                <div className="w-10 h-10 rounded-xl bg-[#004329] text-[#aff1c8] flex items-center justify-center font-black mb-4">{s.n}</div>
                <h3 className="font-display font-black text-[#1b1c1c] text-lg mb-2">{s.title}</h3>
                <p className="text-sm text-[#707972] leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
          <div className="text-center mt-10">
            <Link href="/match">
              <button className="bg-[#004329] text-white px-8 py-4 rounded-full font-black text-base inline-flex items-center gap-2 hover:bg-[#1a5c3d] transition-colors shadow-lg">
                Start My Match Report <ArrowRight className="w-5 h-5" />
              </button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Sample Report Preview ─────────────────────────────────── */}
      <section className="py-16 sm:py-24 px-4 sm:px-8 bg-white">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <span className="text-xs font-black uppercase tracking-widest text-[#924c00]">Here's what you'll get</span>
            <h2 className="text-3xl sm:text-4xl font-display font-black text-[#1b1c1c] mt-3 mb-3 tracking-tighter">
              A real, opinionated report — not search results.
            </h2>
            <p className="text-[#707972] max-w-2xl mx-auto">
              Each pick comes with a clear "why this fits you," honest tradeoffs, and a read on whether the price is right.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <SamplePickPreview
              tier="best_overall"
              icon={Award}
              tierBg="bg-[#004329]"
              tierText="text-[#aff1c8]"
              title="2023 Grand Design Imagine 2500RL"
              price="$38,995"
              fits="Perfect for your weekend trips with the partner — under your F-150's payload, sleeps 4 comfortably, and great for boondocking."
              tradeoff="Only 2 slides. If you wanted more living space when parked, look at the Upgrade pick."
            />
            <SamplePickPreview
              tier="best_value"
              icon={TrendingDown}
              tierBg="bg-[#aff1c8]"
              tierText="text-[#004329]"
              title="2021 Forest River Salem 26DBUD"
              price="$24,500"
              fits="Strongest deal in your range — $4,200 under market. Bunkhouse layout works for your kids, and tow weight is well within spec."
              tradeoff="Used unit, 3 years older. Get a third-party inspection before signing."
            />
            <SamplePickPreview
              tier="upgrade"
              icon={Sparkles}
              tierBg="bg-[#ffe08b]"
              tierText="text-[#241a00]"
              title="2024 Jayco Jay Flight 28BHS"
              price="$46,800"
              fits="Stretch pick. Outdoor kitchen, washer/dryer prep, and a true bunkhouse. Worth the extra $8k if you're going to use it 20+ nights a year."
              tradeoff="Heavier — you'd need a weight-distributing hitch with sway control. Adds ~$1,200."
            />
          </div>

          <div className="text-center mt-10">
            <Link href="/match">
              <button className="bg-[#004329] text-white px-8 py-4 rounded-full font-black text-base inline-flex items-center gap-2 hover:bg-[#1a5c3d] transition-colors shadow-lg">
                Get My Real Report <ArrowRight className="w-5 h-5" />
              </button>
            </Link>
            <p className="text-xs text-[#707972] mt-3">Sample shown. Your report uses live inventory matched to your actual answers.</p>
          </div>
        </div>
      </section>

      {/* ── Why Trust Us ─────────────────────────────────────────── */}
      <section className="py-16 sm:py-24 px-4 sm:px-8 bg-[#faf9f8]">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <span className="text-xs font-black uppercase tracking-widest text-[#924c00]">Why trust this</span>
            <h2 className="text-3xl sm:text-4xl font-display font-black text-[#1b1c1c] mt-3 mb-3 tracking-tighter">
              Built by RV experts. Not techies guessing.
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              { icon: Shield, title: "Real RV sales experience", desc: "MatchRV is built by people who've sold RVs face-to-face. The questions, the picks, the tradeoffs — they reflect what an honest salesperson would tell you." },
              { icon: Clock, title: "Live inventory only", desc: `Every listing in your report is currently for sale. No "sold last month" rabbit holes. ${inventoryCount ? `${inventoryCount.toLocaleString()}+ live units right now.` : ""}` },
              { icon: Users, title: "Honest tradeoffs", desc: "We tell you what's wrong with each pick, not just what's right. That's how trust gets built." },
            ].map((it) => (
              <div key={it.title} className="bg-white rounded-2xl p-6 border border-[#e3e2e2]">
                <div className="w-11 h-11 rounded-xl bg-[#aff1c8] text-[#004329] flex items-center justify-center mb-4">
                  <it.icon className="w-5 h-5" />
                </div>
                <h3 className="font-display font-black text-[#1b1c1c] text-lg mb-2">{it.title}</h3>
                <p className="text-sm text-[#707972] leading-relaxed">{it.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────── */}
      <section className="py-16 sm:py-24 px-4 sm:px-8 bg-white">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-10">
            <span className="text-xs font-black uppercase tracking-widest text-[#924c00]">FAQ</span>
            <h2 className="text-3xl sm:text-4xl font-display font-black text-[#1b1c1c] mt-3 tracking-tighter">
              Common questions
            </h2>
          </div>
          <div className="bg-[#faf9f8] rounded-3xl px-6 sm:px-8 border border-[#e3e2e2]">
            {faqs.map((f) => <FAQItem key={f.question} {...f} />)}
          </div>
        </div>
      </section>

      {/* ── Final CTA ─────────────────────────────────────────────── */}
      <section className="py-16 sm:py-24 px-4 sm:px-8 bg-[#002111]">
        <div className="max-w-3xl mx-auto text-center">
          <Sparkles className="w-10 h-10 text-[#aff1c8] mx-auto mb-5" />
          <h2 className="text-3xl sm:text-5xl font-display font-black text-white tracking-tighter mb-5 leading-[1.05]">
            Stop guessing.<br />
            <span className="text-[#aff1c8]">Get the report.</span>
          </h2>
          <p className="text-white/80 text-lg mb-8 max-w-xl mx-auto">
            90 seconds, no signup, completely free. The right RV is in there — let's find it.
          </p>
          <Link href="/match">
            <button className="bg-[#ffe08b] text-[#241a00] px-10 py-5 rounded-full font-black text-lg inline-flex items-center gap-3 hover:bg-white transition-colors shadow-2xl shadow-[#ffe08b]/30">
              Get My Free RV Match Report <ArrowRight className="w-6 h-6" />
            </button>
          </Link>
          <p className="text-white/50 text-xs mt-5">
            Already know what you want? <Link href="/browse" className="underline hover:text-white">Browse all {inventoryCount ? `${inventoryCount.toLocaleString()} ` : ""}RVs.</Link>
          </p>
        </div>
      </section>
    </Layout>
  );
}

function SamplePickPreview({
  tier, icon: Icon, tierBg, tierText, title, price, fits, tradeoff,
}: {
  tier: string; icon: React.ElementType; tierBg: string; tierText: string;
  title: string; price: string; fits: string; tradeoff: string;
}) {
  const label = tier === "best_overall" ? "Best Overall" : tier === "best_value" ? "Best Value" : "Upgrade Option";
  return (
    <div className="bg-white rounded-2xl border border-[#e3e2e2] overflow-hidden shadow-sm">
      <div className={`${tierBg} ${tierText} px-4 py-2 flex items-center gap-2`}>
        <Icon className="w-4 h-4" />
        <span className="text-xs font-black uppercase tracking-widest">{label}</span>
      </div>
      <div className="p-5">
        <div className="text-xs text-[#707972] uppercase font-bold tracking-wider mb-1">Sample Pick</div>
        <h3 className="font-display font-black text-[#1b1c1c] leading-tight mb-1">{title}</h3>
        <div className="text-xl font-black text-[#004329] mb-3">{price}</div>
        <div className="flex items-center gap-3 text-xs text-[#707972] mb-4">
          <span className="inline-flex items-center gap-1"><Bed className="w-3.5 h-3.5" /> Sleeps 4</span>
          <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> WA</span>
        </div>
        <div className="mb-3">
          <div className="text-[10px] font-black uppercase tracking-widest text-[#004329] mb-1">Why it fits</div>
          <p className="text-xs text-[#404942] leading-relaxed">{fits}</p>
        </div>
        <div>
          <div className="text-[10px] font-black uppercase tracking-widest text-[#924c00] mb-1 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" /> Tradeoff
          </div>
          <p className="text-xs text-[#404942] leading-relaxed">{tradeoff}</p>
        </div>
      </div>
    </div>
  );
}
