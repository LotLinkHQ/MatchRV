import { useState, useCallback, useRef, useEffect } from "react";
import { useOutfitterChat } from "@workspace/api-client-react";
import type {
  ChatMessage,
  BuyerProfile,
  Listing,
  NoMatchFilters,
  ExpansionSuggestion,
} from "@workspace/api-client-react/src/generated/api.schemas";
import { trackEvent } from "@/lib/analytics";

export type { NoMatchFilters, ExpansionSuggestion };

/**
 * Expand shorthand number notation before sending to the AI.
 * "30k" → "$30,000", "1.5m" → "$1,500,000", "50K budget" → "$50,000 budget"
 */
function expandShorthands(text: string): string {
  let result = text.replace(/\b(\d+(?:\.\d+)?)\s*[kK]\b/g, (_m, n) => {
    const val = Math.round(parseFloat(n) * 1_000);
    return `$${val.toLocaleString("en-US")}`;
  });
  result = result.replace(/\b(\d+(?:\.\d+)?)\s*[mM]\b/g, (_m, n) => {
    const val = Math.round(parseFloat(n) * 1_000_000);
    return `$${val.toLocaleString("en-US")}`;
  });
  return result;
}

export function useChatSession() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "Hi! I'm your RV Outfitter. I'm here to help you find the perfect RV for your next adventure. To start, are you looking for a motorhome you can drive, or something to tow behind a vehicle?"
    }
  ]);
  const [sessionId, setSessionId] = useState<string>(`session_${Math.random().toString(36).substr(2, 9)}`);
  const [profile, setProfile] = useState<BuyerProfile>({});
  const [recommendations, setRecommendations] = useState<Listing[]>([]);
  const [stage, setStage] = useState<string>("greeting");
  const [noMatch, setNoMatch] = useState(false);
  const [noMatchFilters, setNoMatchFilters] = useState<NoMatchFilters>({});
  const [expansionSuggestions, setExpansionSuggestions] = useState<ExpansionSuggestion[]>([]);
  
  const chatMutation = useOutfitterChat();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const trackedStage = useRef<string | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, chatMutation.isPending]);

  const sendMessage = useCallback(async (rawContent: string) => {
    if (!rawContent.trim() || chatMutation.isPending) return;

    const content = expandShorthands(rawContent);
    // Reset noMatch state when user sends a new message
    setNoMatch(false);
    setExpansionSuggestions([]);
    const userMsg: ChatMessage = { role: "user", content };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);

    const attemptRequest = async (attemptsLeft: number): Promise<void> => {
      try {
        const response = await chatMutation.mutateAsync({
          data: {
            messages: newMessages,
            sessionId,
            buyerProfile: profile,
          }
        });

        setMessages(prev => [...prev, { role: "assistant", content: response.message }]);
        
        if (response.sessionId) setSessionId(response.sessionId);
        if (response.updatedProfile) {
          setProfile(response.updatedProfile);
          try {
            localStorage.setItem("rv_outfitter_session", JSON.stringify({
              sessionId: response.sessionId ?? sessionId,
              profile: response.updatedProfile,
              messages: [...newMessages, { role: "assistant", content: response.message }],
              updatedAt: new Date().toISOString(),
            }));
          } catch { /* ignore */ }
        }
        if (response.recommendations) setRecommendations(response.recommendations);
        if (response.noMatch !== undefined) setNoMatch(Boolean(response.noMatch));
        if (response.noMatchFilters) setNoMatchFilters(response.noMatchFilters);
        if (response.expansionSuggestions) setExpansionSuggestions(response.expansionSuggestions);
        if (response.stage) {
          setStage(response.stage);
          const shouldTrack = (response.stage === "matching" || response.stage === "complete")
            && trackedStage.current !== response.stage;
          if (shouldTrack) {
            trackedStage.current = response.stage;
            const p = response.updatedProfile ?? profile;
            trackEvent("outfitter_session", {
              metadata: {
                rvType: p.rvType,
                useCase: p.useCase,
                maxBudget: p.maxBudget,
                travelers: p.travelers,
                towVehicle: p.towVehicle,
                stage: response.stage,
              },
            });
          }
        }
      } catch (error) {
        if (attemptsLeft > 1) {
          await new Promise(resolve => setTimeout(resolve, 1500));
          return attemptRequest(attemptsLeft - 1);
        }
        console.error("Failed to send message after retries:", error);
        setMessages(prev => [...prev, { 
          role: "assistant", 
          content: "Sorry, I had a brief connection issue. Go ahead and send that again!" 
        }]);
      }
    };

    await attemptRequest(3);
  }, [messages, sessionId, profile, chatMutation]);

  return {
    messages,
    sendMessage,
    isTyping: chatMutation.isPending,
    profile,
    recommendations,
    stage,
    noMatch,
    noMatchFilters,
    expansionSuggestions,
    messagesEndRef
  };
}
