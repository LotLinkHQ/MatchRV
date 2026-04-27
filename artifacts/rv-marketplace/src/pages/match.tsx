import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { SEO } from "@/components/seo";
import { trackEvent } from "@/lib/analytics";
import { Send, Loader2, Sparkles, ArrowRight } from "lucide-react";

type QuizAnswers = {
  driveType?: string;
  useCase?: string;
  who?: string;
  hasTrade?: string;
  towVehicle?: string;
  size?: string;
  budgetStyle?: string;
  budget?: string;
};

type ChatMsg = {
  role: "assistant" | "user";
  text: string;
};

const GOLDEN_TICKET: { key: keyof QuizAnswers; question: string; skip?: (a: QuizAnswers) => boolean }[] = [
  {
    key: "driveType",
    question: "Are you looking for a motorhome you can drive, or something to tow behind your vehicle?",
  },
  {
    key: "useCase",
    question: "How do you plan to use it? Weekend trips, extended vacations, seasonal living, or full-time?",
  },
  {
    key: "who",
    question: "Who's coming with you? Tell me about your crew — solo, couple, kids, pets?",
  },
  {
    key: "hasTrade",
    question: "Do you have an RV you'd want to trade in toward this one?",
  },
  {
    key: "towVehicle",
    question: "What vehicle are you driving? Year, make, and model if you have it — this lets us make sure everything you look at can be safely towed.",
    skip: (a) => {
      const v = (a.driveType ?? "").toLowerCase();
      return v.includes("motor") || v.includes("drive") || v.includes("class");
    },
  },
  {
    key: "size",
    question: "Any preference on length or size? Or are you open to whatever fits best?",
  },
  {
    key: "budgetStyle",
    question: "Do you plan to finance or pay cash?",
  },
  {
    key: "budget",
    question: "Great — and what range are you working with? If financing, a comfortable monthly payment works too.",
  },
];

function buildSummary(answers: QuizAnswers): string {
  const parts: string[] = [];
  if (answers.driveType) parts.push(`RV type: ${answers.driveType}`);
  if (answers.useCase) parts.push(`Use: ${answers.useCase}`);
  if (answers.who) parts.push(`Travelers: ${answers.who}`);
  if (answers.hasTrade) parts.push(`Trade-in: ${answers.hasTrade}`);
  if (answers.towVehicle) parts.push(`Tow vehicle: ${answers.towVehicle}`);
  if (answers.size) parts.push(`Size preference: ${answers.size}`);
  if (answers.budgetStyle) parts.push(`Financing: ${answers.budgetStyle}`);
  if (answers.budget) parts.push(`Budget: ${answers.budget}`);
  return parts.join(" | ");
}

function parseAnswersForApi(answers: QuizAnswers) {
  const raw = JSON.stringify(answers).toLowerCase();
  const driveV = (answers.driveType ?? "").toLowerCase();
  const driveType: "towable" | "drivable" | "either" =
    driveV.includes("tow") || driveV.includes("trail") || driveV.includes("fifth") || driveV.includes("pull")
      ? "towable"
      : driveV.includes("motor") || driveV.includes("drive") || driveV.includes("class")
      ? "drivable"
      : "either";

  const useCaseV = (answers.useCase ?? "").toLowerCase();
  const useCase =
    useCaseV.includes("full") ? "full_time"
    : useCaseV.includes("season") ? "seasonal"
    : useCaseV.includes("extend") || useCaseV.includes("vacation") ? "extended"
    : "weekends";

  const hasKids = raw.includes("kid") || raw.includes("child") || raw.includes("son") || raw.includes("daughter");
  const hasPets = raw.includes("pet") || raw.includes("dog") || raw.includes("cat");

  const travelers =
    raw.includes("solo") || raw.includes("just me") || raw.includes("myself") ? "solo"
    : hasKids ? (hasPets ? "family_pets" : "family")
    : hasPets ? "couple_pets"
    : "couple";

  const budgetV = (answers.budget ?? "").replace(/[^0-9kKmM.]/g, "");
  const parseNum = (s: string) => {
    const n = parseFloat(s.replace(/[kK]/, "")) * (s.toLowerCase().includes("k") ? 1000 : 1);
    return isNaN(n) ? null : n;
  };
  const budgetNum = parseNum(budgetV);

  return {
    driveType,
    useCase,
    travelers,
    hasKids,
    hasPets,
    towVehicle: answers.towVehicle ?? undefined,
    budgetMin: budgetNum ? Math.round(budgetNum * 0.7) : undefined,
    budgetMax: budgetNum || undefined,
    campingStyle: "mixed" as const,
  };
}

export function Match() {
  const [, navigate] = useLocation();
  const [messages, setMessages] = useState<ChatMsg[]>([
    { role: "assistant", text: "Hey! I'm going to help you find your perfect RV. I'll ask a few short questions — just answer in your own words, no pressure. Ready?" },
  ]);
  const [answers, setAnswers] = useState<QuizAnswers>({});
  const [questionIdx, setQuestionIdx] = useState(-1); // -1 = intro, waiting for "ready"
  const [input, setInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const hasInteracted = useRef(false);

  useEffect(() => {
    trackEvent("page_view", { metadata: { page: "match_quiz_chat" } });
  }, []);

  useEffect(() => {
    if (hasInteracted.current && chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  function getNextQuestion(idx: number, currentAnswers: QuizAnswers): number {
    let next = idx + 1;
    while (next < GOLDEN_TICKET.length) {
      const q = GOLDEN_TICKET[next];
      if (!q.skip || !q.skip(currentAnswers)) return next;
      next++;
    }
    return next;
  }

  function handleSend(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const text = input.trim();
    if (!text || submitting || done) return;
    setInput("");
    hasInteracted.current = true;

    const userMsg: ChatMsg = { role: "user", text };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);

    if (questionIdx === -1) {
      // Intro response — jump to first question
      const first = getNextQuestion(-1, answers);
      if (first < GOLDEN_TICKET.length) {
        const q = GOLDEN_TICKET[first];
        setTimeout(() => {
          setMessages(prev => [...prev, { role: "assistant", text: q.question }]);
          setQuestionIdx(first);
        }, 400);
      }
      return;
    }

    // Record the answer
    const current = GOLDEN_TICKET[questionIdx];
    const newAnswers = { ...answers, [current.key]: text };
    setAnswers(newAnswers);

    const nextIdx = getNextQuestion(questionIdx, newAnswers);
    if (nextIdx < GOLDEN_TICKET.length) {
      const q = GOLDEN_TICKET[nextIdx];
      const bridgePhrases = [
        "Got it.", "Perfect.", "Makes sense.", "Noted.", "Good to know.", "Appreciate that.",
      ];
      const bridge = bridgePhrases[nextIdx % bridgePhrases.length];
      setTimeout(() => {
        setMessages(prev => [...prev, { role: "assistant", text: `${bridge} ${q.question}` }]);
        setQuestionIdx(nextIdx);
      }, 400);
    } else {
      // All questions answered
      setDone(true);
      setTimeout(() => {
        setMessages(prev => [...prev, {
          role: "assistant",
          text: "That's everything I need. Building your personalized RV Match Report now — this takes about 15-20 seconds while I score the live inventory against your profile.",
        }]);
        submitReport(newAnswers);
      }, 400);
    }
  }

  async function submitReport(finalAnswers: QuizAnswers) {
    setSubmitting(true);
    setError(null);
    try {
      const quiz = parseAnswersForApi(finalAnswers);
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      const res = await fetch(`${base}/api/match-report/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quiz, rawAnswers: buildSummary(finalAnswers) }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as { message?: string }).message || "Could not generate report");
      }
      const report = await res.json();
      sessionStorage.setItem("matchrv_report", JSON.stringify(report));
      trackEvent("match_report_generated", { metadata: { totalConsidered: report.totalConsidered } });
      navigate("/match-report");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setSubmitting(false);
      setDone(false);
      setMessages(prev => [...prev, {
        role: "assistant",
        text: "Sorry, something went wrong generating your report. Want to try again?",
      }]);
    }
  }

  const totalVisible = GOLDEN_TICKET.filter((q) => !q.skip || !q.skip(answers)).length;
  const answeredCount = Object.keys(answers).length;
  const progress = questionIdx === -1 ? 0 : Math.round(Math.min(95, (answeredCount / totalVisible) * 100));

  return (
    <Layout>
      <SEO
        title="Get Your Free RV Match Report"
        description="Answer a few questions in your own words and we'll build a personalized RV Match Report — Best Overall, Best Value, and an Upgrade Option."
        canonical="https://matchrv.com/match"
      />
      <div className="bg-[#faf9f8] min-h-[80vh] py-10 px-4">
        <div className="max-w-2xl mx-auto flex flex-col gap-6">

          {/* Header */}
          <div className="text-center">
            <div className="inline-flex items-center gap-2 bg-[#004329] text-[#aff1c8] px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              Free RV Match Report
            </div>
            <h1 className="text-3xl sm:text-4xl font-display font-black text-[#1b1c1c] tracking-tight mb-2">
              Find the Right RV the First Time
            </h1>
            <p className="text-[#707972] text-sm">Just answer in your own words — no checkboxes, no dropdowns.</p>
          </div>

          {/* Progress */}
          {questionIdx >= 0 && (
            <div>
              <div className="flex justify-between text-xs font-bold text-[#707972] uppercase tracking-widest mb-2">
                <span>{done ? "All done!" : `Question ${Math.min(answeredCount + 1, totalVisible)} of ${totalVisible}`}</span>
                <span>{progress}%</span>
              </div>
              <div className="h-1.5 bg-[#e3e2e2] rounded-full overflow-hidden">
                <div className="h-full bg-[#004329] transition-all duration-500" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {/* Chat window */}
          <div className="bg-white rounded-3xl border border-[#e3e2e2] shadow-sm overflow-hidden flex flex-col">
            <div ref={chatContainerRef} className="flex-1 p-6 space-y-5 overflow-y-auto" style={{ maxHeight: "420px" }}>
              {messages.map((msg, i) => (
                <div key={i} className={`flex items-start gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                  {msg.role === "assistant" ? (
                    <div className="w-9 h-9 rounded-full bg-[#004329] flex items-center justify-center flex-shrink-0">
                      <Sparkles className="w-4 h-4 text-[#aff1c8]" />
                    </div>
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-[#fe9b49] flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-black text-white">You</span>
                    </div>
                  )}
                  <div
                    className={`px-4 py-3 rounded-2xl text-sm leading-relaxed max-w-[80%] ${
                      msg.role === "assistant"
                        ? "bg-[#f5f3f3] text-[#1b1c1c] rounded-tl-none"
                        : "bg-[#004329] text-white rounded-tr-none"
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}

              {submitting && (
                <div className="flex items-center gap-3 animate-pulse">
                  <div className="w-9 h-9 rounded-full bg-[#004329]/20 flex items-center justify-center flex-shrink-0">
                    <Sparkles className="w-4 h-4 text-[#004329]" />
                  </div>
                  <div className="bg-[#e3e2e2]/60 px-4 py-2.5 rounded-full italic text-xs text-[#004329] font-medium">
                    Scoring live inventory against your profile…
                  </div>
                </div>
              )}

            </div>

            {/* Input */}
            {!done && (
              <form onSubmit={handleSend} className="border-t border-[#e3e2e2] p-4 flex gap-3 items-end">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  disabled={submitting}
                  placeholder={questionIdx === -1 ? "Type 'ready' or just say yes to start…" : "Type your answer here…"}
                  className="flex-1 bg-[#faf9f8] border border-[#e3e2e2] rounded-2xl px-4 py-3 text-sm text-[#1b1c1c] placeholder-[#9c9b9a] resize-none outline-none focus:border-[#004329] transition-colors"
                  rows={2}
                />
                <button
                  type="submit"
                  disabled={!input.trim() || submitting}
                  className="bg-[#004329] hover:bg-[#1a5c3d] text-white w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 transition-colors disabled:opacity-30 disabled:cursor-not-allowed active:scale-95"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </form>
            )}

            {done && !submitting && !error && (
              <div className="border-t border-[#e3e2e2] p-4 flex items-center gap-2 text-[#004329]">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm font-medium">Building your report…</span>
              </div>
            )}
          </div>

          {error && (
            <div className="text-center">
              <p className="text-red-600 text-sm mb-3">{error}</p>
              <button
                onClick={() => submitReport(answers)}
                className="flex items-center gap-2 mx-auto bg-[#004329] text-white px-6 py-3 rounded-full font-bold text-sm"
              >
                Try again <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <p className="text-center text-xs text-[#707972]">
            Free · No signup required · Takes about 2 minutes
          </p>
        </div>
      </div>
    </Layout>
  );
}
