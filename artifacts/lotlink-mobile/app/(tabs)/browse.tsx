import { Ionicons } from "@expo/vector-icons";
import { useGetListings } from "@workspace/api-client-react";
import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ListingCard } from "@/components/ListingCard";
import { useColors } from "@/hooks/useColors";

const RV_TYPES = [
  { label: "All", value: undefined },
  { label: "Class A", value: "class_a" },
  { label: "Class B", value: "class_b" },
  { label: "Class C", value: "class_c" },
  { label: "Fifth Wheel", value: "fifth_wheel" },
  { label: "Travel Trailer", value: "travel_trailer" },
  { label: "Toy Hauler", value: "toy_hauler" },
];

const DEAL_FILTERS = [
  { label: "Any Deal", value: undefined },
  { label: "Great", value: "great_deal" },
  { label: "Good", value: "good_deal" },
  { label: "Fair", value: "fair_deal" },
];

const SORT_OPTIONS = [
  { label: "Recommended", value: "recommended" },
  { label: "Price: Low", value: "price_asc" },
  { label: "Price: High", value: "price_desc" },
  { label: "Newest", value: "newest" },
];

export default function BrowseScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [search, setSearch] = useState("");
  const [activeType, setActiveType] = useState<string | undefined>(undefined);
  const [activeDeal, setActiveDeal] = useState<string | undefined>(undefined);
  const [sortBy, setSortBy] = useState("recommended");
  const [showSort, setShowSort] = useState(false);

  const { data, isLoading, isError, refetch } = useGetListings({
    search: search.trim() || undefined,
    type: activeType,
    dealScore: activeDeal,
    limit: 40,
    sort: sortBy,
  });

  const listings = data?.listings ?? [];
  const total = data?.total ?? 0;

  const topInset = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topInset + 12, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <View style={[styles.searchRow, { backgroundColor: colors.muted, borderRadius: colors.radius }]}>
          <Ionicons name="search-outline" size={18} color={colors.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground, fontFamily: "Inter_400Regular" }]}
            placeholder="Search make, model, keywords..."
            placeholderTextColor={colors.mutedForeground}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
          {search.length > 0 && Platform.OS !== "ios" && (
            <Pressable onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={18} color={colors.mutedForeground} />
            </Pressable>
          )}
        </View>

        <FlatList
          data={RV_TYPES}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.label}
          style={styles.typeList}
          contentContainerStyle={styles.typeListContent}
          renderItem={({ item }) => {
            const active = activeType === item.value;
            return (
              <Pressable
                onPress={() => setActiveType(item.value)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.card,
                    borderColor: active ? colors.primary : colors.border,
                    borderRadius: 20,
                  },
                ]}
              >
                <Text style={[
                  styles.chipText,
                  { color: active ? colors.primaryForeground : colors.foreground },
                ]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          }}
        />

        <View style={styles.filtersRow}>
          <FlatList
            data={DEAL_FILTERS}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.label}
            style={{ flex: 1 }}
            renderItem={({ item }) => {
              const active = activeDeal === item.value;
              return (
                <Pressable
                  onPress={() => setActiveDeal(item.value)}
                  style={[
                    styles.chipSm,
                    {
                      backgroundColor: active ? colors.accent : colors.card,
                      borderColor: active ? colors.accent : colors.border,
                      borderRadius: 20,
                    },
                  ]}
                >
                  <Text style={[
                    styles.chipSmText,
                    { color: active ? "#fff" : colors.mutedForeground },
                  ]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            }}
          />

          <Pressable
            onPress={() => setShowSort(!showSort)}
            style={[styles.sortBtn, { borderColor: colors.border, borderRadius: colors.radius }]}
          >
            <Ionicons name="funnel-outline" size={14} color={colors.mutedForeground} />
            <Text style={[styles.sortBtnText, { color: colors.mutedForeground }]}>Sort</Text>
          </Pressable>
        </View>

        {showSort && (
          <View style={[styles.sortDropdown, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
            {SORT_OPTIONS.map((opt) => (
              <Pressable
                key={opt.value}
                onPress={() => { setSortBy(opt.value); setShowSort(false); }}
                style={[styles.sortOption, { borderBottomColor: colors.border }]}
              >
                <Text style={[styles.sortOptionText, { color: sortBy === opt.value ? colors.primary : colors.foreground }]}>
                  {opt.label}
                </Text>
                {sortBy === opt.value && (
                  <Ionicons name="checkmark" size={16} color={colors.primary} />
                )}
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={40} color={colors.mutedForeground} />
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Failed to load listings</Text>
          <Pressable onPress={() => refetch()} style={[styles.retryBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}>
            <Text style={{ color: "#fff", fontFamily: "Inter_600SemiBold" }}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={listings}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Platform.OS === "web" ? 100 : 100 },
          ]}
          scrollEnabled={listings.length > 0}
          onRefresh={refetch}
          refreshing={isLoading}
          ListHeaderComponent={
            <Text style={[styles.resultsCount, { color: colors.mutedForeground }]}>
              {total.toLocaleString()} RVs Found
            </Text>
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <Ionicons name="search-outline" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No RVs match your filters</Text>
            </View>
          }
          renderItem={({ item }) => <ListingCard listing={item} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    borderBottomWidth: 1,
    paddingBottom: 8,
    zIndex: 10,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    height: 44,
    marginHorizontal: 16,
    marginBottom: 10,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    height: "100%",
  },
  typeList: {
    marginBottom: 8,
  },
  typeListContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  filtersRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    gap: 8,
  },
  chipSm: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    marginRight: 6,
  },
  chipSmText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  sortBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
  },
  sortBtnText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  sortDropdown: {
    position: "absolute",
    right: 16,
    top: "100%",
    zIndex: 20,
    borderWidth: 1,
    minWidth: 160,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  sortOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  sortOptionText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  listContent: {
    paddingTop: 12,
  },
  resultsCount: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  retryBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginTop: 8,
  },
});
