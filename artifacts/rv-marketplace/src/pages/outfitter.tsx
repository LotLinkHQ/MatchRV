import { useState, useEffect } from "react";
import { Layout } from "@/components/layout";
import { Button, Input } from "@/components/ui-elements";
import { ListingCard } from "@/components/listing-card";
import { useChatSession } from "@/hooks/use-chat-session";
import { Send, Loader2, Sparkles, Tent, ChevronRight } from "lucide-react";
import { formatCurrency, formatRvType } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";

export function Outfitter() {
  const { messages, sendMessage, isTyping, profile, recommendations, stage, messagesEndRef } = useChatSession();
  const [input, setInput] = useState("");

  useEffect(() => {
    trackEvent("page_view", { metadata: { page: "outfitter" } });
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      sendMessage(input);
      setInput("");
    }
  };

  const getStageProgress = () => {
    const stages = ['greeting', 'want', 'use', 'activities', 'who', 'tow_vehicle', 'budget', 'matching', 'complete'];
    const idx = stages.indexOf(stage);
    return Math.max(5, Math.min(100, ((idx + 1) / stages.length) * 100));
  };

  return (
    <Layout>
      <div className="flex-1 flex flex-col md:flex-row h-[calc(100vh-80px)] overflow-hidden bg-background">
        
        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col h-full max-w-4xl border-r border-border shadow-2xl z-10 bg-card relative">
          
          {/* Header */}
          <div className="p-4 border-b border-border/50 bg-card/80 backdrop-blur flex items-center justify-between z-20 sticky top-0">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="w-12 h-12 rounded-xl overflow-hidden bg-primary/10 border-2 border-primary/20">
                  <img src={`${import.meta.env.BASE_URL}images/outfitter-avatar.png`} alt="Outfitter" className="w-full h-full object-cover" />
                </div>
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-card rounded-full" />
              </div>
              <div>
                <h2 className="font-display font-bold text-lg leading-tight">RV Outfitter AI</h2>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-accent" /> Powered by expert data
                </p>
              </div>
            </div>
            
            <div className="hidden sm:block text-right">
              <div className="text-xs font-semibold text-muted-foreground mb-1 uppercase tracking-wider">Discovery Progress</div>
              <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-primary transition-all duration-1000 ease-out" style={{ width: `${getStageProgress()}%` }} />
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-[hsl(var(--background))]">
            {messages.map((msg, i) => (
              <div 
                key={i}
                className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 mt-1 border border-primary/10 bg-white">
                    <img src={`${import.meta.env.BASE_URL}images/outfitter-avatar.png`} alt="AI" className="w-full h-full object-cover" />
                  </div>
                )}
                
                <div className={`
                  max-w-[85%] sm:max-w-[75%] rounded-2xl p-4 text-sm sm:text-base shadow-sm leading-relaxed
                  ${msg.role === 'user' 
                    ? 'bg-primary text-primary-foreground rounded-tr-sm' 
                    : 'bg-card border border-border text-foreground rounded-tl-sm'}
                `}>
                  {msg.content}
                </div>
              </div>
            ))}
            
            {isTyping && (
              <div className="flex gap-4 justify-start">
                <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 border border-primary/10 bg-white">
                  <img src={`${import.meta.env.BASE_URL}images/outfitter-avatar.png`} alt="AI" className="w-full h-full object-cover grayscale opacity-70" />
                </div>
                <div className="bg-card border border-border rounded-2xl rounded-tl-sm p-4 flex gap-1 items-center shadow-sm">
                  <div className="w-2 h-2 bg-primary/40 rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <div className="w-2 h-2 bg-primary/40 rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <div className="w-2 h-2 bg-primary/40 rounded-full animate-bounce" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} className="h-4" />
          </div>

          {/* Input */}
          <div className="p-4 bg-card border-t border-border z-20">
            <form onSubmit={handleSubmit} className="flex gap-2 max-w-4xl mx-auto relative">
              <Input 
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Type your answer here..."
                disabled={isTyping}
                className="h-14 rounded-xl pr-14 text-base shadow-inner bg-muted/30 focus-visible:bg-background"
                autoFocus
              />
              <Button 
                type="submit" 
                size="icon" 
                disabled={!input.trim() || isTyping}
                className="absolute right-2 top-2 h-10 w-10 rounded-lg shadow-md"
              >
                {isTyping ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5 ml-0.5" />}
              </Button>
            </form>
            <div className="text-center mt-2 text-[10px] text-muted-foreground uppercase font-semibold tracking-widest">
              AI recommendations are based on live market data
            </div>
          </div>
        </div>

        {/* Sidebar: Live Profile & Recommendations */}
        <div className="hidden md:flex flex-col w-[400px] xl:w-[480px] bg-muted/30 h-full overflow-y-auto">
          <div className="p-6">
            
            {/* Live Profile Card */}
            <div className="bg-card rounded-2xl border border-border shadow-sm mb-8 overflow-hidden">
              <div className="bg-primary/5 p-4 border-b border-border/50 flex items-center justify-between">
                <h3 className="font-display font-bold text-foreground flex items-center gap-2">
                  <Tent className="w-5 h-5 text-primary" /> Your Profile
                </h3>
                {Object.keys(profile).length > 0 && (
                  <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded-full font-bold">Live Updating</span>
                )}
              </div>
              
              <div className="p-4">
                {Object.keys(profile).length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <UserCircleIcon className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    <p className="text-sm">Your profile will build here as we chat.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {profile.rvType && <ProfileItem label="RV Type" value={formatRvType(profile.rvType as string)} />}
                    {profile.useCase && <ProfileItem label="Primary Use" value={profile.useCase as string} />}
                    {profile.travelers && <ProfileItem label="Travelers" value={`${profile.travelers} people`} />}
                    {profile.towVehicle && <ProfileItem label="Tow Vehicle" value={`${profile.towVehicleYear || ''} ${profile.towVehicle}`} />}
                    {profile.maxBudget && <ProfileItem label="Max Budget" value={formatCurrency(profile.maxBudget as number)} />}
                    {(profile.mustHaves as string[] | undefined) && (profile.mustHaves as string[]).length > 0 && (
                      <div className="pt-2 border-t border-border/50">
                        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Must Haves</div>
                        <div className="flex flex-wrap gap-2">
                          {(profile.mustHaves as string[]).map(tag => (
                            <span key={tag} className="text-xs bg-muted text-foreground px-2 py-1 rounded-md font-medium border border-border">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Recommendations Section */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-xl">Top Matches</h3>
                <span className="text-sm text-muted-foreground font-medium">{recommendations.length} found</span>
              </div>
              
              {recommendations.length === 0 ? (
                <div className="bg-card/50 border border-border border-dashed rounded-xl p-6 text-center">
                  <p className="text-sm text-muted-foreground">
                    Answer a few more questions to see your perfect RV matches appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {recommendations.map((listing) => (
                    <div
                      key={listing.id}
                      className="bg-card rounded-xl border border-border overflow-hidden shadow-sm hover:shadow-md transition-all flex h-[120px] group"
                    >
                      <div className="w-[140px] flex-shrink-0 bg-muted relative">
                        <img 
                          src={listing.images?.[0] || 'https://images.unsplash.com/photo-1523987355523-c7b5b0dd90a7?w=400&q=80'} 
                          className="w-full h-full object-cover" 
                          alt={listing.title}
                        />
                        <div className={`absolute top-2 left-2 w-3 h-3 rounded-full shadow-sm ${
                          listing.dealScore === 'great_deal' ? 'bg-green-500' : 
                          listing.dealScore === 'good_deal' ? 'bg-emerald-400' : 
                          'bg-yellow-500'
                        }`} />
                      </div>
                      <div className="p-3 flex flex-col flex-1 min-w-0">
                        <div className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider mb-0.5 truncate">
                          {formatRvType(listing.type)}
                        </div>
                        <h4 className="font-bold text-sm leading-tight text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                          {listing.title}
                        </h4>
                        <div className="mt-auto flex items-end justify-between">
                          <div className="font-bold text-base">{formatCurrency(listing.price)}</div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
          </div>
        </div>
      </div>
    </Layout>
  );
}

function ProfileItem({ label, value }: { label: string, value: string }) {
  return (
    <div className="flex justify-between items-center text-sm">
      <span className="text-muted-foreground font-medium">{label}</span>
      <span className="font-bold text-foreground text-right">{value}</span>
    </div>
  );
}

function UserCircleIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M17.982 18.725A7.488 7.488 0 0 0 12 15.75a7.488 7.488 0 0 0-5.982 2.975m11.963 0a9 9 0 1 0-11.963 0m11.963 0A8.966 8.966 0 0 1 12 21a8.966 8.966 0 0 1-5.982-2.275M15 9.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
    </svg>
  );
}
