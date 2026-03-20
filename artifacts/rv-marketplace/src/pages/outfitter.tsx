import { useState, useEffect } from "react";
import { Layout } from "@/components/layout";
import { useChatSession } from "@/hooks/use-chat-session";
import { Send, Loader2, Sparkles, Mic, Paperclip, ChevronRight } from "lucide-react";
import { formatCurrency, formatRvType } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";

const CHIP_OPTIONS = [
  { label: "Off-grid Power", emoji: "⚡" },
  { label: "King Bed", emoji: "🛏" },
  { label: "Starlink Internet", emoji: "🛰" },
  { label: "Chef's Kitchen", emoji: "🍳" },
  { label: "4x4 Capability", emoji: "🏔" },
  { label: "Solar Ready", emoji: "☀️" },
];

export function Outfitter() {
  const { messages, sendMessage, isTyping, recommendations, stage, messagesEndRef } = useChatSession();
  const [input, setInput] = useState("");
  const [selectedChips, setSelectedChips] = useState<string[]>([]);

  useEffect(() => {
    trackEvent("page_view", { metadata: { page: "outfitter" } });
  }, []);

  const getStageProgress = () => {
    const stages = ["greeting", "want", "use", "activities", "who", "tow_vehicle", "budget", "matching", "complete"];
    const idx = stages.indexOf(stage);
    return Math.max(5, Math.min(100, ((idx + 1) / stages.length) * 100));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      sendMessage(input);
      setInput("");
    }
  };

  const handleChipToggle = (label: string) => {
    setSelectedChips((prev) =>
      prev.includes(label) ? prev.filter((c) => c !== label) : [...prev, label]
    );
  };

  return (
    <Layout>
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
                    <div
                      className={`flex flex-col gap-2 max-w-[85%] ${msg.role === "user" ? "items-end" : ""}`}
                    >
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

                {/* Interactive chips in last AI message (shown when appropriate) */}
                {messages.length > 0 && messages[messages.length - 1]?.role === "assistant" && !isTyping && stage !== "complete" && (
                  <div className="flex items-start gap-4">
                    <div className="flex flex-col gap-4 max-w-[85%]">
                      <div className="bg-white border border-[#bfc9c0]/20 rounded-2xl rounded-tl-none p-5 shadow-sm">
                        <p className="text-[#1b1c1c] text-sm leading-relaxed mb-4">
                          What features are most important for your adventure?
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {CHIP_OPTIONS.map((chip) => (
                            <button
                              key={chip.label}
                              onClick={() => handleChipToggle(chip.label)}
                              className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 transition-colors ${
                                selectedChips.includes(chip.label)
                                  ? "bg-[#ffe08b] text-[#241a00]"
                                  : "bg-[#e9e8e7] text-[#404942] hover:bg-[#bfc9c0]/40"
                              }`}
                            >
                              <span>{chip.emoji}</span>
                              {chip.label}
                            </button>
                          ))}
                        </div>
                        {selectedChips.length > 0 && (
                          <button
                            onClick={() => {
                              sendMessage(`I prioritize: ${selectedChips.join(", ")}`);
                              setSelectedChips([]);
                            }}
                            className="mt-4 bg-[#004329] text-white px-6 py-2 rounded-full text-xs font-bold hover:opacity-90 transition-opacity"
                          >
                            Confirm Selection →
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Typing/Analyzing indicator */}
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
                      <button
                        type="button"
                        className="p-2 text-[#404942] hover:bg-[#efeded] transition-colors rounded-full"
                      >
                        <Mic className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        className="p-2 text-[#404942] hover:bg-[#efeded] transition-colors rounded-full"
                      >
                        <Paperclip className="w-5 h-5" />
                      </button>
                    </div>
                    <button
                      type="submit"
                      disabled={!input.trim() || isTyping}
                      className="bg-[#004329] hover:bg-[#1a5c3d] text-white px-6 py-2 rounded-full font-bold flex items-center gap-2 transition-transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isTyping ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      Send
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {/* Journey Progress */}
            <div className="bg-white rounded-2xl p-4 border border-[#bfc9c0]/20 shadow-sm">
              <div className="flex justify-between text-xs font-bold uppercase tracking-wider text-[#404942] mb-2">
                <span>Profile Completion</span>
                <span>{Math.round(getStageProgress())}%</span>
              </div>
              <div className="w-full h-1.5 bg-[#e3e2e2] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#004329] rounded-full transition-all duration-1000 ease-out"
                  style={{ width: `${getStageProgress()}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right: Live Recommendations */}
          <div className="w-full lg:w-1/3 flex flex-col gap-6">
            <div className="bg-[#e3e2e2] rounded-[2rem] p-6 sticky top-24">
              <h3 className="text-xl font-display font-bold text-[#004329] mb-6 flex items-center gap-2">
                <span className="text-[#004329]">✓</span>
                Live Recommendations
              </h3>
              
              {recommendations.length === 0 ? (
                <div className="space-y-4">
                  {/* Placeholder card */}
                  <div className="group cursor-pointer">
                    <div className="relative rounded-xl overflow-hidden mb-3 aspect-[16/10] bg-[#bfc9c0]/30 flex items-center justify-center">
                      <p className="text-xs text-[#404942] text-center px-4">
                        Answer a few questions to see your personalized RV matches.
                      </p>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-[#bfc9c0]/40">
                    <label className="text-xs font-bold uppercase tracking-wider text-[#404942] block mb-4">
                      Nightly Budget Range
                    </label>
                    <input
                      type="range"
                      min={150}
                      max={1000}
                      step={50}
                      defaultValue={450}
                      className="w-full h-1 bg-[#bfc9c0] rounded-lg appearance-none cursor-pointer accent-[#004329]"
                    />
                    <div className="flex justify-between mt-2 text-xs font-medium text-[#404942]">
                      <span>$150</span>
                      <span className="text-[#004329] font-bold">Max: $450</span>
                      <span>$1000+</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {recommendations.map((listing) => (
                    <div key={listing.id} className="group cursor-pointer">
                      <div className="relative rounded-xl overflow-hidden mb-3 aspect-[16/10] bg-[#bfc9c0]">
                        {listing.images?.[0] && (
                          <img
                            src={listing.images[0]}
                            alt={listing.title}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                          />
                        )}
                        <div className="absolute top-3 left-3 px-3 py-1 bg-[#ffe08b] text-[#241a00] font-bold text-[10px] rounded-full uppercase tracking-widest">
                          Perfect Match
                        </div>
                      </div>
                      <h4 className="font-display font-bold text-lg text-[#1b1c1c] leading-tight">
                        {listing.title}
                      </h4>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-sm font-medium text-[#924c00]">
                          {formatCurrency(listing.price)}
                          <span className="text-[#404942] font-normal ml-1 text-xs">asking</span>
                        </span>
                        <span className="text-xs font-bold text-[#404942]">
                          {formatRvType(listing.type)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-xs mt-1 text-[#404942]">
                        <span className="text-[#ffe08b]">★</span>
                        <span className="font-bold">4.9</span>
                        <ChevronRight className="w-3 h-3 ml-auto group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </div>
                  ))}
                  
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
