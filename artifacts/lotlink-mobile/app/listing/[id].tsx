import { Ionicons } from "@expo/vector-icons";
import { useGetListing } from "@workspace/api-client-react";
import { router, useLocalSearchParams } from "expo-router";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DealBadge } from "@/components/DealBadge";
import { useColors } from "@/hooks/useColors";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

function formatPrice(p: number) {
  return "$" + p.toLocaleString("en-US");
}

function formatType(type: string) {
  return type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

interface SpecRowProps {
  label: string;
  value: string | number | boolean | null | undefined;
  icon?: string;
  colors: ReturnType<typeof useColors>;
}

function SpecRow({ label, value, colors }: SpecRowProps) {
  if (value == null || value === "" || value === false) return null;
  const displayValue = typeof value === "boolean" ? "Yes" : String(value);
  return (
    <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
      <Text style={[styles.specLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <Text style={[styles.specValue, { color: colors.foreground }]}>{displayValue}</Text>
    </View>
  );
}

export default function ListingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const numericId = parseInt(id ?? "0", 10);
  const { data: listing, isLoading, isError, refetch } = useGetListing(numericId, {
    query: { enabled: !isNaN(numericId) && numericId > 0 },
  });

  const bottomInset = Platform.OS === "web" ? 100 : insets.bottom;

  const handleCallDealer = () => {
    const phone = listing?.dealer?.phone;
    if (!phone) {
      Alert.alert("No phone number available");
      return;
    }
    const url = `tel:${phone.replace(/\D/g, "")}`;
    Linking.canOpenURL(url).then((can) => {
      if (can) Linking.openURL(url);
      else Alert.alert("Cannot make phone calls from this device");
    });
  };

  const handleViewOnWeb = () => {
    Linking.openURL(`https://lotlink.replit.app/listing/${id}`).catch(() => {});
  };

  if (isLoading) {
    return (
      <View style={[styles.fullCenter, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (isError || !listing) {
    return (
      <View style={[styles.fullCenter, { backgroundColor: colors.background }]}>
        <Ionicons name="alert-circle-outline" size={48} color={colors.mutedForeground} />
        <Text style={[styles.errorTitle, { color: colors.foreground }]}>Listing Not Found</Text>
        <Pressable onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}>
          <Text style={{ color: "#fff", fontFamily: "Inter_600SemiBold" }}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const images = listing.images ?? [];
  const hasImages = images.length > 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: bottomInset + 80 }}>
        <View style={styles.imageSection}>
          {hasImages ? (
            <>
              <FlatList
                data={images}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                keyExtractor={(_, i) => String(i)}
                onMomentumScrollEnd={(e) => {
                  const index = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
                  setActiveImageIndex(index);
                }}
                renderItem={({ item }) => (
                  <Image source={{ uri: item }} style={[styles.heroImage, { width: SCREEN_WIDTH }]} resizeMode="cover" />
                )}
              />
              {images.length > 1 && (
                <View style={styles.imageDots}>
                  {images.slice(0, 8).map((_, i) => (
                    <View
                      key={i}
                      style={[
                        styles.dot,
                        { backgroundColor: i === activeImageIndex ? "#fff" : "rgba(255,255,255,0.5)" },
                      ]}
                    />
                  ))}
                </View>
              )}
              <Text style={styles.imageCount}>
                {activeImageIndex + 1} / {Math.min(images.length, 8)}
              </Text>
            </>
          ) : (
            <View style={[styles.heroImage, styles.imagePlaceholder, { backgroundColor: colors.muted, width: SCREEN_WIDTH }]}>
              <Ionicons name="car-outline" size={60} color={colors.mutedForeground} />
            </View>
          )}

          <Pressable
            onPress={() => router.back()}
            style={[styles.backButton, { top: insets.top + 8 }]}
          >
            <Ionicons name="arrow-back" size={20} color="#fff" />
          </Pressable>
        </View>

        <View style={styles.content}>
          <View style={styles.topSection}>
            <View style={styles.titleRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.type, { color: colors.mutedForeground }]}>{formatType(listing.type)}</Text>
                <Text style={[styles.titleText, { color: colors.foreground }]}>
                  {listing.year} {listing.make} {listing.model}
                </Text>
              </View>
              {listing.isNew && (
                <View style={[styles.newBadge, { backgroundColor: colors.primary }]}>
                  <Text style={styles.newBadgeText}>NEW</Text>
                </View>
              )}
            </View>

            <View style={styles.priceRow}>
              <Text style={[styles.price, { color: colors.foreground }]}>{formatPrice(listing.price)}</Text>
              {listing.marketValue && listing.marketValue > listing.price && (
                <View style={{ flex: 1 }}>
                  <Text style={[styles.marketValue, { color: colors.mutedForeground }]}>
                    {formatPrice(listing.marketValue)} est. market
                  </Text>
                  {listing.dealSavings && listing.dealSavings > 0 && (
                    <Text style={[styles.savings, { color: colors.dealGreat }]}>
                      Save {formatPrice(listing.dealSavings)}
                    </Text>
                  )}
                </View>
              )}
              <DealBadge score={listing.dealScore} />
            </View>

            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={14} color={colors.mutedForeground} />
              <Text style={[styles.location, { color: colors.mutedForeground }]}>{listing.location}</Text>
              <Text style={[styles.daysOnMarket, { color: colors.mutedForeground }]}>
                · {listing.daysOnMarket}d on market
              </Text>
            </View>
          </View>

          {listing.description && (
            <View style={[styles.section, { borderTopColor: colors.border }]}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Description</Text>
              <Text style={[styles.description, { color: colors.mutedForeground }]}>{listing.description}</Text>
            </View>
          )}

          <View style={[styles.section, { borderTopColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Specs</Text>
            <View style={[styles.specsCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
              <SpecRow label="Condition" value={listing.isNew ? "New" : "Used"} colors={colors} />
              <SpecRow label="Length" value={listing.length ? `${listing.length} ft` : undefined} colors={colors} />
              <SpecRow label="Sleeps" value={listing.sleeps} colors={colors} />
              <SpecRow label="Slides" value={listing.slides && listing.slides > 0 ? listing.slides : undefined} colors={colors} />
              <SpecRow label="Mileage" value={listing.mileage ? `${listing.mileage.toLocaleString()} mi` : undefined} colors={colors} />
              <SpecRow label="GVWR" value={listing.gvwr ? `${listing.gvwr.toLocaleString()} lbs` : undefined} colors={colors} />
              <SpecRow label="Dry Weight" value={listing.dryWeight ? `${listing.dryWeight.toLocaleString()} lbs` : undefined} colors={colors} />
              <SpecRow label="Fresh Water" value={listing.freshWater ? `${listing.freshWater} gal` : undefined} colors={colors} />
              <SpecRow label="Generator" value={listing.generator} colors={colors} />
              <SpecRow label="Solar" value={listing.solar} colors={colors} />
              <SpecRow label="Awning" value={listing.awning} colors={colors} />
              <SpecRow label="VIN" value={listing.vin} colors={colors} />
            </View>
          </View>

          {listing.features && listing.features.length > 0 && (
            <View style={[styles.section, { borderTopColor: colors.border }]}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Features</Text>
              <View style={styles.featuresGrid}>
                {listing.features.map((feat, i) => (
                  <View key={i} style={[styles.featureTag, { backgroundColor: colors.secondary, borderRadius: colors.radius - 4 }]}>
                    <Ionicons name="checkmark-circle-outline" size={14} color={colors.primary} />
                    <Text style={[styles.featureText, { color: colors.foreground }]}>{feat}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {listing.dealer && (
            <View style={[styles.section, { borderTopColor: colors.border }]}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Dealer</Text>
              <View style={[styles.dealerCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
                <View style={[styles.dealerAvatar, { backgroundColor: colors.secondary }]}>
                  <Ionicons name="business-outline" size={24} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.dealerName, { color: colors.foreground }]}>{listing.dealer.name}</Text>
                  <Text style={[styles.dealerLocation, { color: colors.mutedForeground }]}>
                    {listing.dealer.city}, {listing.dealer.state}
                  </Text>
                  <View style={styles.dealerStats}>
                    <Ionicons name="star" size={12} color={colors.accent} />
                    <Text style={[styles.dealerStat, { color: colors.mutedForeground }]}>
                      {listing.dealer.rating.toFixed(1)} ({listing.dealer.reviewCount} reviews)
                    </Text>
                    <Text style={[styles.dealerDot, { color: colors.border }]}>·</Text>
                    <Text style={[styles.dealerStat, { color: colors.mutedForeground }]}>
                      Responds in {listing.dealer.avgResponseTime}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      <View style={[
        styles.footer,
        {
          borderTopColor: colors.border,
          backgroundColor: colors.background,
          paddingBottom: bottomInset + 8,
        },
      ]}>
        <Pressable
          onPress={handleViewOnWeb}
          style={[styles.footerBtnOutline, { borderColor: colors.border, borderRadius: colors.radius }]}
        >
          <Ionicons name="globe-outline" size={18} color={colors.foreground} />
        </Pressable>
        <Pressable
          onPress={handleCallDealer}
          style={[styles.footerBtnPrimary, { backgroundColor: colors.primary, borderRadius: colors.radius, flex: 1 }]}
        >
          <Ionicons name="call-outline" size={18} color="#fff" />
          <Text style={styles.footerBtnText}>Contact Dealer</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  fullCenter: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16 },
  errorTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  backBtn: { paddingHorizontal: 20, paddingVertical: 10 },
  imageSection: { position: "relative" },
  heroImage: { height: 280 },
  imagePlaceholder: { alignItems: "center", justifyContent: "center" },
  imageDots: {
    position: "absolute",
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  imageCount: {
    position: "absolute",
    bottom: 12,
    right: 14,
    color: "rgba(255,255,255,0.8)",
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  backButton: {
    position: "absolute",
    left: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  content: { padding: 20, gap: 0 },
  topSection: { paddingBottom: 20, gap: 10 },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  type: { fontSize: 12, fontFamily: "Inter_500Medium", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 2 },
  titleText: { fontSize: 22, fontFamily: "Inter_700Bold", lineHeight: 28 },
  newBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, marginTop: 4 },
  newBadgeText: { fontSize: 10, fontFamily: "Inter_700Bold", color: "#fff", letterSpacing: 0.5 },
  priceRow: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
  price: { fontSize: 26, fontFamily: "Inter_700Bold" },
  marketValue: { fontSize: 12, fontFamily: "Inter_400Regular", textDecorationLine: "line-through" },
  savings: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 4, flexWrap: "wrap" },
  location: { fontSize: 13, fontFamily: "Inter_400Regular" },
  daysOnMarket: { fontSize: 13, fontFamily: "Inter_400Regular" },
  section: { borderTopWidth: 1, paddingTop: 20, paddingBottom: 4, marginBottom: 16, gap: 12 },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  description: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },
  specsCard: { borderWidth: 1, overflow: "hidden" },
  specRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  specLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  specValue: { fontSize: 13, fontFamily: "Inter_500Medium" },
  featuresGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  featureTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  featureText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  dealerCard: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  dealerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  dealerName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  dealerLocation: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  dealerStats: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4, flexWrap: "wrap" },
  dealerStat: { fontSize: 11, fontFamily: "Inter_400Regular" },
  dealerDot: { fontSize: 12 },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  footerBtnOutline: {
    width: 46,
    height: 46,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  footerBtnPrimary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 46,
  },
  footerBtnText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
});
