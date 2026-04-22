import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { SEO } from "@/components/seo";
import { trackEvent } from "@/lib/analytics";
import { ArrowRight, ArrowLeft, Check, Loader2, Sparkles } from "lucide-react";

type QuizAnswers = {
  useCase?: string;
  travelers?: string;
  hasKids?: boolean;
  hasPets?: boolean;
  driveType?: "towable" | "drivable" | "either";
  rvType?: string | null;
  towVehicle?: string;
  towCapacity?: number;
  budgetMin?: number;
  budgetMax?: number;
  campingStyle?: string;
  mustHaves?: string[];
  experience?: string;
};

const TOW_VEHICLES: { label: string; capacity: number }[] = [
  { label: "Compact SUV (RAV4, CR-V, etc.)", capacity: 3500 },
  { label: "Mid-size SUV (Highlander, Pilot, Explorer)", capacity: 5000 },
  { label: "Full-size SUV (Tahoe, Expedition, Suburban)", capacity: 8000 },
  { label: "Half-ton truck (F-150, Silverado 1500, RAM 1500)", capacity: 9000 },
  { label: "3/4-ton truck (F-250, Silverado 2500, RAM 2500)", capacity: 14000 },
  { label: "1-ton truck (F-350, Silverado 3500, RAM 3500)", capacity: 20000 },
  { label: "I'll buy a tow vehicle later / not sure", capacity: 7500 },
];

const STEPS = [
  "use",
  "travelers",
  "drive",
  "tow",
  "budget",
  "style",
  "musts",
] as const;

export function Match() {
  const [, navigate] = useLocation();
  const [stepIdx, setStepIdx] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswers>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    trackEvent("page_view", { metadata: { page: "match_quiz" } });
  }, []);

  useEffect(() => {
    trackEvent("match_quiz_step", { metadata: { step: STEPS[stepIdx] } });
  }, [stepIdx]);

  const step = STEPS[stepIdx];
  const progress = ((stepIdx + 1) / STEPS.length) * 100;

  function next() {
    if (stepIdx < STEPS.length - 1) setStepIdx(stepIdx + 1);
    else submit();
  }
  function back() {
    if (stepIdx > 0) setStepIdx(stepIdx - 1);
  }

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      const res = await fetch(`${base}/api/match-report/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quiz: answers }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || "Could not generate report");
      }
      const report = await res.json();
      sessionStorage.setItem("matchrv_report", JSON.stringify(report));
      trackEvent("match_report_generated", { metadata: { totalConsidered: report.totalConsidered } });
      navigate("/match-report");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setSubmitting(false);
    }
  }

  function canAdvance(): boolean {
    switch (step) {
      case "use": return !!answers.useCase;
      case "travelers": return !!answers.travelers;
      case "drive": return !!answers.driveType;
      case "tow": return answers.driveType === "drivable" || !!answers.towVehicle;
      case "budget": return !!answers.budgetMax;
      case "style": return !!answers.campingStyle;
      case "musts": return true; // optional
      default: return false;
    }
  }

  if (submitting) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex flex-col items-center justify-center px-4">
          <div className="w-16 h-16 rounded-2xl bg-[#004329] flex items-center justify-center mb-6 animate-pulse">
            <Sparkles className="w-7 h-7 text-[#aff1c8]" />
          </div>
          <h2 className="text-2xl font-display font-black text-[#1b1c1c] mb-2">Building your RV Match Report…</h2>
          <p className="text-[#707972] text-center max-w-md">Scoring hundreds of live listings against your profile. This takes about 10-20 seconds.</p>
          <Loader2 className="w-6 h-6 text-[#004329] animate-spin mt-6" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEO
        title="Get Your Free RV Match Report"
        description="Answer 7 quick questions and we'll build a personalized RV Match Report — Best Overall, Best Value, and Upgrade Option, with honest tradeoffs."
        canonical="https://matchrv.com/match"
      />
      <div className="bg-[#faf9f8] min-h-[80vh] py-10 px-4">
        <div className="max-w-2xl mx-auto">
          {/* Progress */}
          <div className="mb-8">
            <div className="flex justify-between text-xs font-bold text-[#707972] uppercase tracking-widest mb-2">
              <span>Step {stepIdx + 1} of {STEPS.length}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="h-2 bg-[#e3e2e2] rounded-full overflow-hidden">
              <div className="h-full bg-[#004329] transition-all duration-300" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-[#e3e2e2] shadow-sm p-6 sm:p-10">
            {step === "use" && <StepUse answers={answers} setAnswers={setAnswers} />}
            {step === "travelers" && <StepTravelers answers={answers} setAnswers={setAnswers} />}
            {step === "drive" && <StepDrive answers={answers} setAnswers={setAnswers} />}
            {step === "tow" && <StepTow answers={answers} setAnswers={setAnswers} />}
            {step === "budget" && <StepBudget answers={answers} setAnswers={setAnswers} />}
            {step === "style" && <StepStyle answers={answers} setAnswers={setAnswers} />}
            {step === "musts" && <StepMusts answers={answers} setAnswers={setAnswers} />}

            {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

            <div className="flex justify-between items-center mt-10 pt-6 border-t border-[#e3e2e2]">
              <button
                onClick={back}
                disabled={stepIdx === 0}
                className="flex items-center gap-2 text-sm font-bold text-[#707972] disabled:opacity-30 hover:text-[#1b1c1c] transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                onClick={next}
                disabled={!canAdvance()}
                className="flex items-center gap-2 bg-[#004329] text-white px-7 py-3 rounded-full font-black text-sm shadow-lg hover:bg-[#1a5c3d] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                {stepIdx === STEPS.length - 1 ? "Get My Match Report" : "Next"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <p className="text-center text-xs text-[#707972] mt-6">
            Free • No signup required to see your report • Takes ~90 seconds
          </p>
        </div>
      </div>
    </Layout>
  );
}

type StepProps = { answers: QuizAnswers; setAnswers: (a: QuizAnswers) => void };

function Heading({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-6">
      <h2 className="text-2xl sm:text-3xl font-display font-black text-[#1b1c1c] tracking-tight">{title}</h2>
      {sub && <p className="text-[#707972] mt-2">{sub}</p>}
    </div>
  );
}

function ChoiceButton({ active, onClick, title, desc }: { active: boolean; onClick: () => void; title: string; desc?: string }) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-5 py-4 rounded-2xl border-2 transition-all flex items-start gap-4 ${
        active
          ? "border-[#004329] bg-[#aff1c8]/20"
          : "border-[#e3e2e2] hover:border-[#707972] bg-white"
      }`}
    >
      <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 ${active ? "border-[#004329] bg-[#004329]" : "border-[#c9c8c8]"}`}>
        {active && <Check className="w-4 h-4 text-white" />}
      </div>
      <div>
        <div className="font-bold text-[#1b1c1c]">{title}</div>
        {desc && <div className="text-sm text-[#707972] mt-0.5">{desc}</div>}
      </div>
    </button>
  );
}

function StepUse({ answers, setAnswers }: StepProps) {
  const opts = [
    { v: "weekends", title: "Weekend trips", desc: "A few times a month, mostly Fri-Sun" },
    { v: "extended", title: "Extended vacations", desc: "Week+ trips, summer escapes, road trips" },
    { v: "seasonal", title: "Seasonal living", desc: "Snowbird, summer-long parked, 3-6 months/yr" },
    { v: "full_time", title: "Full-time living", desc: "This will be home" },
  ];
  return (
    <>
      <Heading title="How will you use your RV?" sub="Pick what fits best — we'll match accordingly." />
      <div className="space-y-3">
        {opts.map((o) => (
          <ChoiceButton
            key={o.v}
            active={answers.useCase === o.v}
            onClick={() => setAnswers({ ...answers, useCase: o.v })}
            title={o.title}
            desc={o.desc}
          />
        ))}
      </div>
    </>
  );
}

function StepTravelers({ answers, setAnswers }: StepProps) {
  const opts = [
    { v: "solo", title: "Just me", k: false },
    { v: "couple", title: "Me + partner", k: false },
    { v: "couple_pets", title: "Couple + pets", k: false, p: true },
    { v: "family", title: "Family with kids", k: true },
    { v: "family_pets", title: "Family with kids + pets", k: true, p: true },
    { v: "grandkids", title: "Couple with grandkids visiting", k: true },
  ];
  return (
    <>
      <Heading title="Who's coming with you?" sub="This drives sleeping capacity and layout." />
      <div className="space-y-3">
        {opts.map((o) => (
          <ChoiceButton
            key={o.v}
            active={answers.travelers === o.v}
            onClick={() => setAnswers({ ...answers, travelers: o.v, hasKids: !!o.k, hasPets: !!o.p })}
            title={o.title}
          />
        ))}
      </div>
    </>
  );
}

function StepDrive({ answers, setAnswers }: StepProps) {
  const opts = [
    { v: "towable", title: "Towable", desc: "Travel trailer, fifth wheel, toy hauler — pulled by your truck/SUV" },
    { v: "drivable", title: "Motorhome", desc: "Class A, B, or C — drives itself" },
    { v: "either", title: "I'm open to either", desc: "Show me both and explain the tradeoffs" },
  ];
  return (
    <>
      <Heading title="Towable or motorhome?" sub="If you're not sure, pick 'open to either' and we'll guide you." />
      <div className="space-y-3">
        {opts.map((o) => (
          <ChoiceButton
            key={o.v}
            active={answers.driveType === o.v}
            onClick={() => setAnswers({ ...answers, driveType: o.v as "towable" | "drivable" | "either" })}
            title={o.title}
            desc={o.desc}
          />
        ))}
      </div>
    </>
  );
}

function StepTow({ answers, setAnswers }: StepProps) {
  if (answers.driveType === "drivable") {
    return (
      <>
        <Heading title="No tow vehicle needed" sub="Since you're going with a motorhome, we'll skip this. Click Next." />
      </>
    );
  }
  return (
    <>
      <Heading title="What will you tow with?" sub="We'll filter to RVs your vehicle can safely pull (with a 15% safety buffer)." />
      <div className="space-y-3">
        {TOW_VEHICLES.map((tv) => (
          <ChoiceButton
            key={tv.label}
            active={answers.towVehicle === tv.label}
            onClick={() => setAnswers({ ...answers, towVehicle: tv.label, towCapacity: tv.capacity })}
            title={tv.label}
            desc={`~${tv.capacity.toLocaleString()} lb tow capacity`}
          />
        ))}
      </div>
    </>
  );
}

function StepBudget({ answers, setAnswers }: StepProps) {
  const ranges = [
    { min: 10000, max: 30000, label: "$10k – $30k", desc: "Entry-level used" },
    { min: 25000, max: 60000, label: "$25k – $60k", desc: "Sweet spot for travel trailers & smaller class C" },
    { min: 50000, max: 100000, label: "$50k – $100k", desc: "Bigger trailers, mid-range fifth wheels, used motorhomes" },
    { min: 90000, max: 180000, label: "$90k – $180k", desc: "New fifth wheels, solid class A/C, premium toy haulers" },
    { min: 150000, max: 350000, label: "$150k – $350k", desc: "High-end class A, luxury fifth wheels" },
    { min: 250000, max: 700000, label: "$250k+", desc: "Top-tier diesel pushers, custom builds" },
  ];
  return (
    <>
      <Heading title="What's your budget?" sub="Total purchase price. We'll show you the best value within range plus one upgrade pick worth considering." />
      <div className="space-y-3">
        {ranges.map((r) => (
          <ChoiceButton
            key={r.label}
            active={answers.budgetMax === r.max}
            onClick={() => setAnswers({ ...answers, budgetMin: r.min, budgetMax: r.max })}
            title={r.label}
            desc={r.desc}
          />
        ))}
      </div>
    </>
  );
}

function StepStyle({ answers, setAnswers }: StepProps) {
  const opts = [
    { v: "full_hookup", title: "RV parks with full hookups", desc: "Power, water, sewer at every site" },
    { v: "boondocking", title: "Boondocking / off-grid", desc: "Dispersed camping, dry camping, BLM land" },
    { v: "mixed", title: "Mix of both", desc: "Sometimes parks, sometimes off-grid" },
  ];
  return (
    <>
      <Heading title="Where will you camp most?" sub="This affects what features actually matter." />
      <div className="space-y-3">
        {opts.map((o) => (
          <ChoiceButton
            key={o.v}
            active={answers.campingStyle === o.v}
            onClick={() => setAnswers({ ...answers, campingStyle: o.v })}
            title={o.title}
            desc={o.desc}
          />
        ))}
      </div>
    </>
  );
}

function StepMusts({ answers, setAnswers }: StepProps) {
  const opts = [
    { v: "outdoor_kitchen", label: "Outdoor kitchen" },
    { v: "washer_dryer", label: "Washer / dryer" },
    { v: "generator", label: "Generator" },
    { v: "solar", label: "Solar power" },
    { v: "bunkhouse", label: "Bunkhouse / kids' room" },
    { v: "big_slides", label: "Multiple slides" },
  ];
  const selected = answers.mustHaves ?? [];
  function toggle(v: string) {
    const next = selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v];
    setAnswers({ ...answers, mustHaves: next });
  }
  return (
    <>
      <Heading title="Any must-haves?" sub="Optional. Pick anything that's non-negotiable. Skip if you're flexible." />
      <div className="grid grid-cols-2 gap-3">
        {opts.map((o) => {
          const active = selected.includes(o.v);
          return (
            <button
              key={o.v}
              onClick={() => toggle(o.v)}
              className={`px-4 py-3.5 rounded-2xl border-2 text-sm font-bold transition-all ${
                active
                  ? "border-[#004329] bg-[#aff1c8]/30 text-[#004329]"
                  : "border-[#e3e2e2] hover:border-[#707972] text-[#1b1c1c]"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </>
  );
}
