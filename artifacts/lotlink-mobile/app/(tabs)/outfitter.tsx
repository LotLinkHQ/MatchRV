import { Ionicons } from "@expo/vector-icons";
import type { Listing, OutfitterChatResponse } from "@workspace/api-client-react";
import { router } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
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

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface ChatState {
  messages: Message[];
  sessionId?: string;
  buyerProfile?: Record<string, unknown>;
  recommendations: Listing[];
  stage: string;
}

function formatPrice(p: number) {
  return "$" + p.toLocaleString("en-US");
}

function genId() {
  return Date.now().toString() + Math.random().toString(36).substr(2, 6);
}

const INITIAL_MESSAGE: Message = {
  id: "intro",
  role: "assistant",
  content: "Hi! I'm your AI Outfitter. I'll help you find the perfect RV by asking a few questions about how you'll use it. Ready to find your ideal rig?",
};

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
  const flatListRef = useRef<FlatList>(null);

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || isSending) return;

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
        recommendations: data.recommendations ?? prev.recommendations,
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
          <Text style={[
            styles.bubbleText,
            { color: isUser ? colors.primaryForeground : colors.foreground },
          ]}>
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
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>AI Outfitter</Text>
        <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
          Powered by Claude AI
        </Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
        keyboardVerticalOffset={0}
      >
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
                <Text style={[styles.recsTitle, { color: colors.foreground }]}>
                  Recommended for You
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.recsScroll}>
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
                        <DealBadge score={listing.dealScore} size="sm" />
                        <Text style={[styles.recTitle, { color: colors.foreground }]} numberOfLines={2}>
                          {listing.year} {listing.make} {listing.model}
                        </Text>
                        <Text style={[styles.recPrice, { color: colors.foreground }]}>
                          {formatPrice(listing.price)}
                        </Text>
                      </View>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ) : null
          }
        />

        <View style={[
          styles.inputContainer,
          {
            borderTopColor: colors.border,
            backgroundColor: colors.background,
            paddingBottom: bottomInset + 8,
          },
        ]}>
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
              style={[
                styles.sendBtn,
                {
                  backgroundColor: input.trim() && !isSending ? colors.primary : colors.muted,
                  borderRadius: colors.radius,
                },
              ]}
            >
              <Ionicons
                name="arrow-up"
                size={18}
                color={input.trim() && !isSending ? "#fff" : colors.mutedForeground}
              />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  headerSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  messagesContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  msgRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
  },
  msgRowUser: {
    justifyContent: "flex-end",
  },
  msgRowAssistant: {
    justifyContent: "flex-start",
    alignItems: "flex-end",
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    lineHeight: 21,
  },
  recsSection: {
    paddingVertical: 16,
  },
  recsTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  recsScroll: {
    paddingLeft: 16,
  },
  recCard: {
    width: 180,
    borderWidth: 1,
    overflow: "hidden",
    marginRight: 12,
  },
  recImage: {
    width: "100%",
    height: 110,
  },
  recImagePlaceholder: {
    width: "100%",
    height: 110,
    alignItems: "center",
    justifyContent: "center",
  },
  recBody: {
    padding: 10,
    gap: 4,
  },
  recTitle: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    lineHeight: 16,
  },
  recPrice: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
  },
  inputContainer: {
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
    maxHeight: 100,
    minHeight: 24,
  },
  sendBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
});
