import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DealBadge } from "@/components/DealBadge";
import { useColors } from "@/hooks/useColors";

interface RichListing {
  id: number;
  year: number;
  make: string;
  model: string;
  price: number;
  type: string;
  images?: string[];
  dealScore?: string;
  location?: string;
  dealerName?: string;
  matchScore?: number;
  whyMatch?: string;
  [key: string]: unknown;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface ChatState {
  messages: Message[];
  sessionId?: string;
  buyerProfile?: Record<string, unknown>;
  recommendations: RichListing[];
  stage: string;
}

interface OutfitterChatResponse {
  message: string;
  sessionId?: string;
  updatedProfile?: Record<string, unknown>;
  recommendations?: RichListing[];
  stage: string;
}

function formatPrice(p: number) {
  return "$" + p.toLocaleString("en-US");
}

function genId() {
  return Date.now().toString() + Math.random().toString(36).substr(2, 6);
}

function expandShorthands(text: string): string {
  let result = text.replace(/\b(\d+(?:\.\d+)?)\s*[kK]\b/g, (_m: string, n: string) => {
    const val = Math.round(parseFloat(n) * 1_000);
    return `$${val.toLocaleString("en-US")}`;
  });
  result = result.replace(/\b(\d+(?:\.\d+)?)\s*[mM]\b/g, (_m: string, n: string) => {
    const val = Math.round(parseFloat(n) * 1_000_000);
    return `$${val.toLocaleString("en-US")}`;
  });
  return result;
}

const INITIAL_MESSAGE: Message = {
  id: "intro",
  role: "assistant",
  content: "Hi! I'm your AI Outfitter. I'll help you find the perfect RV by asking a few questions about how you'll use it. Ready to find your ideal rig?",
};

function MatchBadge({ score, colors }: { score: number; colors: ReturnType<typeof useColors> }) {
  const color = score >= 90 ? "#22c55e" : score >= 75 ? colors.primary : "#f59e0b";
  return (
    <View style={[styles.matchBadge, { backgroundColor: color + "18", borderColor: color }]}>
      <Text style={[styles.matchBadgeText, { color }]}>{score}% match</Text>
    </View>
  );
}

interface MatchReportProps {
  visible: boolean;
  recommendations: RichListing[];
  onClose: () => void;
  colors: ReturnType<typeof useColors>;
  insets: { top: number; bottom: number };
}

function MatchReportModal({ visible, recommendations, onClose, colors, insets }: MatchReportProps) {
  const topOffset = Platform.OS === "web" ? 0 : 0;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.reportContainer, { backgroundColor: colors.background }]}>
        <View style={[styles.reportHeader, { borderBottomColor: colors.border }]}>
          <Pressable onPress={onClose} style={styles.sheetClose}>
            <Ionicons name="close" size={22} color={colors.foreground} />
          </Pressable>
          <Text style={[styles.reportTitle, { color: colors.foreground }]}>Your Match Report</Text>
          <View style={{ width: 30 }} />
        </View>

        <ScrollView contentContainerStyle={[styles.reportBody, { paddingBottom: insets.bottom + 40 }]}>
          <View style={[styles.reportHero, { backgroundColor: colors.primary + "12", borderRadius: colors.radius }]}>
            <View style={[styles.reportHeroIcon, { backgroundColor: colors.primary + "20" }]}>
              <Ionicons name="compass" size={28} color={colors.primary} />
            </View>
            <Text style={[styles.reportHeroTitle, { color: colors.foreground }]}>
              {recommendations.length} RVs Matched
            </Text>
            <Text style={[styles.reportHeroSub, { color: colors.mutedForeground }]}>
              Based on your lifestyle preferences, budget, and camping style
            </Text>
          </View>

          <Text style={[styles.reportSectionLabel, { color: colors.mutedForeground }]}>TOP MATCHES</Text>

          {recommendations.map((listing, index) => (
            <Pressable
              key={listing.id}
              onPress={() => { onClose(); router.push(`/listing/${listing.id}`); }}
              style={[styles.reportCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}
            >
              <View style={styles.reportCardRow}>
                <View style={[styles.rankBadge, { backgroundColor: index === 0 ? colors.primary : colors.secondary }]}>
                  <Text style={[styles.rankText, { color: index === 0 ? "#fff" : colors.mutedForeground }]}>#{index + 1}</Text>
                </View>

                {listing.images?.[0] ? (
                  <Image source={{ uri: listing.images[0] }} style={styles.reportCardImage} />
                ) : (
                  <View style={[styles.reportCardImagePlaceholder, { backgroundColor: colors.muted }]}>
                    <Ionicons name="car-outline" size={20} color={colors.mutedForeground} />
                  </View>
                )}

                <View style={{ flex: 1 }}>
                  <Text style={[styles.reportCardTitle, { color: colors.foreground }]} numberOfLines={2}>
                    {listing.year} {listing.make} {listing.model}
                  </Text>
                  <Text style={[styles.reportCardPrice, { color: colors.foreground }]}>
                    {formatPrice(listing.price)}
                  </Text>
                  <View style={styles.reportCardMeta}>
                    {listing.dealScore && <DealBadge score={listing.dealScore} size="sm" />}
                    {listing.matchScore != null && (
                      <MatchBadge score={listing.matchScore} colors={colors} />
                    )}
                  </View>
                </View>

                <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
              </View>

              {listing.whyMatch && (
                <View style={[styles.whyMatchRow, { borderTopColor: colors.border }]}>
                  <Ionicons name="sparkles-outline" size={13} color={colors.primary} />
                  <Text style={[styles.whyMatchText, { color: colors.mutedForeground }]}>{listing.whyMatch}</Text>
                </View>
              )}
            </Pressable>
          ))}

          <View style={[styles.reportNote, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
            <Ionicons name="information-circle-outline" size={16} color={colors.mutedForeground} />
            <Text style={[styles.reportNoteText, { color: colors.mutedForeground }]}>
              Match scores are calculated by your AI Outfitter using the Golden Ticket methodology — weighing budget fit, lifestyle match, and deal quality.
            </Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

export default function OutfitterScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [chat, setChat] = useState<ChatState>({
    messages: [INITIAL_MESSAGE],
    recommendations: [],
    stage: "greeting",
  });
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const sendMessage = useCallback(async () => {
    const raw = input.trim();
    if (!raw || isSending) return;

    const text = expandShorthands(raw);
    const userMsg: Message = { id: genId(), role: "user", content: text };
    setInput("");
    setIsSending(true);

    setChat((prev) => ({
      ...prev,
      messages: [userMsg, ...prev.messages],
    }));

    try {
      const domain = process.env.EXPO_PUBLIC_DOMAIN;
      const baseUrl = domain ? `https://${domain}` : "";
      const currentChat = chat;

      const response = await fetch(`${baseUrl}/api/outfitter/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            ...currentChat.messages.slice().reverse().map((m) => ({
              role: m.role,
              content: m.content,
            })),
            { role: "user", content: text },
          ],
          sessionId: currentChat.sessionId,
          buyerProfile: currentChat.buyerProfile,
        }),
      });

      const data: OutfitterChatResponse = await response.json();

      const assistantMsg: Message = {
        id: genId(),
        role: "assistant",
        content: data.message,
      };

      setChat((prev) => ({
        ...prev,
        messages: [assistantMsg, ...prev.messages],
        sessionId: data.sessionId,
        buyerProfile: data.updatedProfile ?? prev.buyerProfile,
        recommendations: (data.recommendations as RichListing[]) ?? prev.recommendations,
        stage: data.stage,
      }));
    } catch {
      const errMsg: Message = {
        id: genId(),
        role: "assistant",
        content: "Sorry, something went wrong. Please try again.",
      };
      setChat((prev) => ({
        ...prev,
        messages: [errMsg, ...prev.messages],
      }));
    } finally {
      setIsSending(false);
    }
  }, [input, isSending, chat]);

  const renderMessage = ({ item }: { item: Message }) => {
    const isUser = item.role === "user";
    return (
      <View style={[styles.msgRow, isUser ? styles.msgRowUser : styles.msgRowAssistant]}>
        {!isUser && (
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Ionicons name="compass" size={14} color="#fff" />
          </View>
        )}
        <View style={[
          styles.bubble,
          isUser
            ? { backgroundColor: colors.primary, borderRadius: colors.radius }
            : { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: colors.radius },
          { maxWidth: "78%" },
        ]}>
          <Text style={[styles.bubbleText, { color: isUser ? colors.primaryForeground : colors.foreground }]}>
            {item.content}
          </Text>
        </View>
      </View>
    );
  };

  const hasRecs = chat.recommendations.length > 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topInset + 12, borderBottomColor: colors.border }]}>
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.headerTitle, { color: colors.foreground }]}>AI Outfitter</Text>
            <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>Powered by Claude AI</Text>
          </View>
          {hasRecs && (
            <Pressable
              onPress={() => setShowReport(true)}
              style={[styles.reportBtn, { backgroundColor: colors.primary + "15", borderColor: colors.primary, borderRadius: colors.radius }]}
            >
              <Ionicons name="document-text-outline" size={14} color={colors.primary} />
              <Text style={[styles.reportBtnText, { color: colors.primary }]}>Match Report</Text>
            </Pressable>
          )}
        </View>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={0}>
        <FlatList
          ref={flatListRef}
          data={chat.messages}
          keyExtractor={(item) => item.id}
          inverted
          renderItem={renderMessage}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            isSending ? (
              <View style={[styles.msgRow, styles.msgRowAssistant]}>
                <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                  <Ionicons name="compass" size={14} color="#fff" />
                </View>
                <View style={[styles.bubble, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: colors.radius }]}>
                  <ActivityIndicator size="small" color={colors.primary} />
                </View>
              </View>
            ) : null
          }
          ListFooterComponent={
            hasRecs ? (
              <View style={styles.recsSection}>
                <View style={styles.recsTitleRow}>
                  <Text style={[styles.recsTitle, { color: colors.foreground }]}>Recommended for You</Text>
                  <Pressable onPress={() => setShowReport(true)} style={styles.seeAllBtn}>
                    <Text style={[styles.seeAllText, { color: colors.primary }]}>Full Report</Text>
                    <Ionicons name="arrow-forward" size={13} color={colors.primary} />
                  </Pressable>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.recsScroll} contentContainerStyle={{ paddingRight: 16 }}>
                  {chat.recommendations.slice(0, 5).map((listing) => (
                    <Pressable
                      key={listing.id}
                      onPress={() => router.push(`/listing/${listing.id}`)}
                      style={[styles.recCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}
                    >
                      {listing.images?.[0] ? (
                        <Image source={{ uri: listing.images[0] }} style={styles.recImage} />
                      ) : (
                        <View style={[styles.recImagePlaceholder, { backgroundColor: colors.muted }]}>
                          <Ionicons name="car-outline" size={24} color={colors.mutedForeground} />
                        </View>
                      )}
                      <View style={styles.recBody}>
                        {listing.matchScore != null && (
                          <MatchBadge score={listing.matchScore} colors={colors} />
                        )}
                        <Text style={[styles.recTitle, { color: colors.foreground }]} numberOfLines={2}>
                          {listing.year} {listing.make} {listing.model}
                        </Text>
                        <View style={styles.recFooterRow}>
                          <Text style={[styles.recPrice, { color: colors.foreground }]}>{formatPrice(listing.price)}</Text>
                          {listing.dealScore && <DealBadge score={listing.dealScore} size="sm" />}
                        </View>
                      </View>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ) : null
          }
        />

        <View style={[styles.inputContainer, { borderTopColor: colors.border, backgroundColor: colors.background, paddingBottom: bottomInset + 8 }]}>
          <View style={[styles.inputRow, { backgroundColor: colors.muted, borderRadius: colors.radius + 4 }]}>
            <TextInput
              style={[styles.input, { color: colors.foreground, fontFamily: "Inter_400Regular" }]}
              placeholder="Ask me anything about RVs..."
              placeholderTextColor={colors.mutedForeground}
              value={input}
              onChangeText={setInput}
              multiline
              maxLength={500}
              onSubmitEditing={sendMessage}
              blurOnSubmit={false}
            />
            <Pressable
              onPress={sendMessage}
              disabled={!input.trim() || isSending}
              style={[styles.sendBtn, { backgroundColor: input.trim() && !isSending ? colors.primary : colors.muted, borderRadius: colors.radius }]}
            >
              <Ionicons name="arrow-up" size={18} color={input.trim() && !isSending ? "#fff" : colors.mutedForeground} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      <MatchReportModal
        visible={showReport}
        recommendations={chat.recommendations}
        onClose={() => setShowReport(false)}
        colors={colors}
        insets={{ top: insets.top, bottom: insets.bottom }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 12, borderBottomWidth: 1 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerTitle: { fontSize: 22, fontFamily: "Inter_700Bold" },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  reportBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1 },
  reportBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  messagesContent: { paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  msgRow: { flexDirection: "row", gap: 8, marginBottom: 8 },
  msgRowUser: { justifyContent: "flex-end" },
  msgRowAssistant: { justifyContent: "flex-start", alignItems: "flex-end" },
  avatar: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  bubble: { paddingHorizontal: 14, paddingVertical: 10 },
  bubbleText: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 21 },
  recsSection: { paddingVertical: 16 },
  recsTitleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, marginBottom: 10 },
  recsTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  seeAllBtn: { flexDirection: "row", alignItems: "center", gap: 2 },
  seeAllText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  recsScroll: { paddingLeft: 16 },
  recCard: { width: 180, borderWidth: 1, overflow: "hidden", marginRight: 12 },
  recImage: { width: "100%", height: 110 },
  recImagePlaceholder: { width: "100%", height: 110, alignItems: "center", justifyContent: "center" },
  recBody: { padding: 10, gap: 5 },
  recTitle: { fontSize: 12, fontFamily: "Inter_500Medium", lineHeight: 16 },
  recFooterRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6 },
  recPrice: { fontSize: 13, fontFamily: "Inter_700Bold" },
  matchBadge: { borderWidth: 1, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, alignSelf: "flex-start" },
  matchBadgeText: { fontSize: 10, fontFamily: "Inter_700Bold" },
  inputContainer: { borderTopWidth: 1, paddingHorizontal: 16, paddingTop: 10 },
  inputRow: { flexDirection: "row", alignItems: "flex-end", paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  input: { flex: 1, fontSize: 15, maxHeight: 100, minHeight: 24 },
  sendBtn: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  reportContainer: { flex: 1 },
  reportHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16, borderBottomWidth: 1 },
  sheetClose: { padding: 4 },
  reportTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  reportBody: { padding: 20, gap: 16 },
  reportHero: { padding: 20, alignItems: "center", gap: 10 },
  reportHeroIcon: { width: 60, height: 60, borderRadius: 30, alignItems: "center", justifyContent: "center" },
  reportHeroTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  reportHeroSub: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 18 },
  reportSectionLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, marginTop: 4 },
  reportCard: { borderWidth: 1, overflow: "hidden" },
  reportCardRow: { flexDirection: "row", alignItems: "center", padding: 14, gap: 12 },
  rankBadge: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  rankText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  reportCardImage: { width: 72, height: 54, borderRadius: 6, flexShrink: 0 },
  reportCardImagePlaceholder: { width: 72, height: 54, borderRadius: 6, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  reportCardTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold", lineHeight: 17, flex: 1 },
  reportCardPrice: { fontSize: 14, fontFamily: "Inter_700Bold", marginTop: 2 },
  reportCardMeta: { flexDirection: "row", gap: 5, marginTop: 4, flexWrap: "wrap" },
  whyMatchRow: { flexDirection: "row", gap: 8, alignItems: "flex-start", padding: 12, paddingTop: 10, borderTopWidth: 1 },
  whyMatchText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  reportNote: { flexDirection: "row", gap: 10, alignItems: "flex-start", padding: 14, borderWidth: 1 },
  reportNoteText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
});
