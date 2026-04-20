import { useState, useEffect } from "react";
import { Layout } from "@/components/layout";
import { SEO } from "@/components/seo";
import { LayoutDashboard, Users, BarChart2, Settings, Sparkles, MessageSquare, FileText } from "lucide-react";
import { trackEvent } from "@/lib/analytics";

interface Lead {
  id: string;
  name: string;
  leadId: string;
  readinessScore: number;
  readinessColor: "primary" | "secondary";
  aiProfile: string;
  highlightText: string;
  tags: string[];
  accent: "primary" | "secondary";
  avatarGradient: string;
}

const MOCK_LEADS: Lead[] = [
  {
    id: "1",
    name: "Marcus Thorne",
    leadId: "#EXPL-9922",
    readinessScore: 98,
    readinessColor: "primary",
    aiProfile:
      "Looking for Class A Diesel Pushers, off-grid capability, and seating for 4+ sleepers. High interest in solar-equipped units and 4-season insulation.",
    highlightText: "Class A Diesel Pushers",
    tags: ["Solar Ready", "4-Season", "Ready to Finance"],
    accent: "primary",
    avatarGradient: "linear-gradient(135deg, #004329 0%, #1a5c3d 100%)",
  },
  {
    id: "2",
    name: "Elena Rodriguez",
    leadId: "#EXPL-9854",
    readinessScore: 84,
    readinessColor: "secondary",
    aiProfile:
      "Actively searching for Class B Adventure Vans. Prefers Winnebago Revel or Storyteller Overland models. Focus on 4x4 capability and lithium power systems.",
    highlightText: "Class B Adventure Vans",
    tags: ["4x4 Chassis", "Lithium Power", "Trade-in Pending"],
    accent: "secondary",
    avatarGradient: "linear-gradient(135deg, #924c00 0%, #fe9b49 100%)",
  },
  {
    id: "3",
    name: "Daniel Park",
    leadId: "#EXPL-9801",
    readinessScore: 76,
    readinessColor: "primary",
    aiProfile:
      "Researching Fifth Wheel options for full-time living. Needs residential kitchen, master bedroom slide-out, and 50-amp service. Budget flexible up to $120k.",
    highlightText: "Fifth Wheel options",
    tags: ["Full-Timer", "50-Amp", "Slide-Out"],
    accent: "primary",
    avatarGradient: "linear-gradient(135deg, #2a6a4a 0%, #93d5ad 100%)",
  },
  {
    id: "4",
    name: "Sarah Mitchell",
    leadId: "#EXPL-9768",
    readinessScore: 91,
    readinessColor: "secondary",
    aiProfile:
      "Weekend warrior looking for a compact Travel Trailer to match her Ford F-150. Focused on lightweight options under 7,500 lbs GVWR with outdoor kitchen.",
    highlightText: "Travel Trailer",
    tags: ["Lightweight", "Outdoor Kitchen", "Pre-approved"],
    accent: "secondary",
    avatarGradient: "linear-gradient(135deg, #745b00 0%, #ffe08b 100%)",
  },
];

const SIDEBAR_NAV = [
  { icon: LayoutDashboard, label: "Dashboard", active: true },
  { icon: Users, label: "Active Leads", active: false },
  { icon: BarChart2, label: "Performance", active: false },
  { icon: Settings, label: "Dealer Settings", active: false },
];

export function Dealers() {
  const [activeNav, setActiveNav] = useState("Dashboard");

  useEffect(() => {
    trackEvent("page_view", { metadata: { page: "dealers" } });
  }, []);

  return (
    <Layout>
      <SEO
        title="Dealer Portal — RV Lead Management Dashboard"
        description="MatchRV's AI-powered dealer portal gives RV dealerships real-time buyer insights, lead scores, and inventory analytics to close more deals faster."
        canonical="https://matchrv.com/dealers"
      />
      <div className="flex min-h-[calc(100vh-80px)] bg-[#faf9f8]">
        {/* Sidebar */}
        <aside className="hidden md:flex flex-col w-56 lg:w-64 border-r border-[#e3e2e2] bg-white pt-8 pb-6 px-4 shrink-0">
          <div className="mb-8 px-4">
            <p className="text-xs font-bold uppercase tracking-widest text-[#404942] mb-4">
              Lead Management
            </p>
            <nav className="flex flex-col gap-1">
              {SIDEBAR_NAV.map(({ icon: Icon, label }) => (
                <button
                  key={label}
                  onClick={() => setActiveNav(label)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl font-semibold text-sm transition-all w-full text-left ${
                    activeNav === label
                      ? "bg-[#1a5c3d] text-white"
                      : "text-[#404942] hover:bg-[#f5f3f3]"
                  }`}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
          </div>

          {/* AI Strategy Widget */}
          <div className="bg-[#ffdcc4] p-5 rounded-2xl mx-0">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-[#924c00]" />
              <span className="text-[#924c00] font-black text-xs tracking-tight uppercase">AI STRATEGY</span>
            </div>
            <p className="text-[#2f1400] text-sm leading-relaxed mb-4">
              You have 3 leads likely to close within 48 hours. Focus on the "Class A" segment today.
            </p>
            <button className="w-full py-2 bg-[#924c00] text-white text-xs font-black rounded-full hover:opacity-90 transition-opacity">
              VIEW ACTION PLAN
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-8 overflow-y-auto">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <h1 className="text-3xl md:text-4xl font-display font-black tracking-tight text-[#004329] mb-2">
                High-Intent Leads
              </h1>
              <p className="text-[#404942] max-w-xl">
                AI-prioritized prospects based on search behavior, financial readiness, and inventory alignment.
              </p>
            </div>
            <div className="flex gap-3">
              <button className="flex items-center gap-2 px-5 py-3 bg-[#e3e2e2] text-[#1b1c1c] font-semibold rounded-full hover:bg-[#e9e8e7] transition-all text-sm">
                <span className="text-base">⊟</span>
                Filter
              </button>
              <button className="flex items-center gap-2 px-5 py-3 bg-[#004329] text-white font-bold rounded-full shadow-lg shadow-[#004329]/10 hover:opacity-90 transition-all text-sm">
                <span className="text-base">+</span>
                Add New Lead
              </button>
            </div>
          </div>

          {/* Lead Cards Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
            {MOCK_LEADS.map((lead) => (
              <LeadCard key={lead.id} lead={lead} />
            ))}

            {/* Analytics Insight Card — full width */}
            <div className="lg:col-span-2 bg-[#1a5c3d] p-8 md:p-10 rounded-2xl text-white relative overflow-hidden">
              <div className="relative z-10 grid md:grid-cols-2 gap-8 md:gap-12 items-center">
                <div>
                  <h2 className="text-2xl md:text-3xl font-display font-black mb-4 leading-tight">
                    High-Match Inventory Insights
                  </h2>
                  <p className="text-[#91d2ab] text-base md:text-lg mb-6 md:mb-8">
                    Your current stock of{" "}
                    <span className="text-white font-bold underline underline-offset-4">
                      2024 Entegra Coaches
                    </span>{" "}
                    matches 12 high-intent leads in the system.
                  </p>
                  <div className="flex gap-4 flex-wrap">
                    <button className="px-6 py-3 bg-white text-[#004329] font-bold rounded-full hover:bg-[#f5f3f3] transition-all text-sm">
                      Generate Campaign
                    </button>
                    <button className="px-6 py-3 border border-white/20 text-white font-bold rounded-full hover:bg-white/10 transition-all text-sm">
                      View Analytics
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/10 backdrop-blur-md p-5 rounded-2xl">
                    <p className="text-xs uppercase tracking-widest text-[#91d2ab] mb-1">Average Closing</p>
                    <p className="text-3xl font-display font-black">14 Days</p>
                  </div>
                  <div className="bg-white/10 backdrop-blur-md p-5 rounded-2xl">
                    <p className="text-xs uppercase tracking-widest text-[#91d2ab] mb-1">Search Volume</p>
                    <p className="text-3xl font-display font-black">+24%</p>
                  </div>
                  <div className="bg-white/10 backdrop-blur-md p-5 rounded-2xl col-span-2">
                    <p className="text-xs uppercase tracking-widest text-[#91d2ab] mb-1">Top Trending Model</p>
                    <p className="text-xl font-bold">Storyteller Classic 4x4</p>
                  </div>
                </div>
              </div>
              <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-white/5 rounded-full blur-3xl" />
            </div>
          </div>
        </main>
      </div>
    </Layout>
  );
}

function LeadCard({ lead }: { lead: Lead }) {
  const isPrimary = lead.accent === "primary";
  const accentColor = isPrimary ? "#004329" : "#924c00";
  const badgeBg = isPrimary ? "#aff1c8" : "#ffdcc4";
  const badgeText = isPrimary ? "#002111" : "#6f3800";

  const tagBg = (tag: string, idx: number) => {
    if (idx < 2) return { bg: "#ffe08b", text: "#241a00" };
    return { bg: "#e9e8e7", text: "#404942" };
  };

  return (
    <div className="bg-white p-6 md:p-8 rounded-2xl transition-transform hover:scale-[1.01] flex flex-col justify-between group shadow-sm border border-[#e9e8e7]">
      {/* Header */}
      <div className="flex justify-between items-start mb-6">
        <div className="flex items-center gap-4">
          {/* Gradient avatar with initials — styled as a photo placeholder */}
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center text-white font-black text-xl flex-shrink-0 ring-2 ring-white shadow-md"
            style={{ background: lead.avatarGradient }}
          >
            {lead.name.split(" ").map(n => n[0]).join("")}
          </div>
          <div>
            <h3 className="text-xl font-display font-bold text-[#1b1c1c]">{lead.name}</h3>
            <p className="text-sm text-[#404942]">Lead ID: {lead.leadId}</p>
          </div>
        </div>
        <div className="text-right flex-shrink-0">
          <div
            className="px-3 py-1 rounded-full text-xs font-black mb-1"
            style={{ backgroundColor: badgeBg, color: badgeText }}
          >
            {lead.readinessScore}% READY
          </div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#404942]">
            Readiness Score
          </span>
        </div>
      </div>

      {/* AI Preference Profile */}
      <div
        className="p-5 rounded-xl mb-6 border-l-4"
        style={{ backgroundColor: "#f5f3f3", borderLeftColor: accentColor }}
      >
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-4 h-4 flex-shrink-0" style={{ color: accentColor }} />
          <span
            className="text-xs font-black uppercase tracking-tighter"
            style={{ color: accentColor }}
          >
            AI Preference Profile
          </span>
        </div>
        <p className="text-[#1b1c1c] font-medium leading-relaxed text-sm">
          {lead.aiProfile.split(lead.highlightText).map((part, i, arr) =>
            i < arr.length - 1 ? (
              <span key={i}>
                {part}
                <span className="font-bold" style={{ color: accentColor }}>
                  {lead.highlightText}
                </span>
              </span>
            ) : (
              <span key={i}>{part}</span>
            )
          )}
        </p>
      </div>

      {/* Tags */}
      <div className="flex items-center gap-2 mb-6 flex-wrap">
        {lead.tags.map((tag, idx) => {
          const { bg, text } = tagBg(tag, idx);
          return (
            <span
              key={tag}
              className="px-3 py-1 rounded-lg text-xs font-semibold"
              style={{ backgroundColor: bg, color: text }}
            >
              {tag}
            </span>
          );
        })}
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-4">
        <button className="flex items-center justify-center gap-2 py-3 bg-[#efeded] text-[#1b1c1c] font-bold rounded-xl hover:bg-[#e9e8e7] transition-all text-sm">
          <MessageSquare className="w-4 h-4" />
          Contact via AI
        </button>
        <button
          className="flex items-center justify-center gap-2 py-3 text-white font-bold rounded-xl hover:opacity-90 transition-all text-sm"
          style={{ backgroundColor: accentColor }}
        >
          <FileText className="w-4 h-4" />
          Send Custom Quote
        </button>
      </div>
    </div>
  );
}
