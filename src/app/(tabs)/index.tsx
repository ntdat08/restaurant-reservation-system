import { listRestaurants } from "@/services/catalog.service";
import { useRemote } from "@/hooks/use-remote";
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Image,
  Pressable,
  StyleSheet,
  StatusBar,
} from "react-native";
import { useRouter } from "expo-router";

import { restaurantCategories, normalizeSearchText } from "@/data/restaurants";

const categoryIcons: Record<string, string> = {
  "Tất cả": "🍽️",
  "Việt Nam": "🍜",
  "Hàn Quốc": "🍱",
  "Nhật Bản": "🍣",
  "Đồ nướng": "🥩",
  "Hải sản": "🦐",
};

export default function HomeScreen() {
  const router = useRouter();

  const {
    data: restaurants,
    loading,
    error,
    refresh,
  } = useRemote(listRestaurants, []);
  const categories = [
    ...new Set([
      ...restaurantCategories,
      ...restaurants.map((r) => r.category),
    ]),
  ].map((name) => ({ id: name, name, icon: categoryIcons[name] ?? "🍽️" }));
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Tất cả");

  // Lọc nhà hàng theo từ khóa và danh mục
  const filteredRestaurants = restaurants.filter((restaurant) => {
    const normalizedSearch = normalizeSearchText(search);

    const searchableText = normalizeSearchText(
      [restaurant.name, restaurant.address, restaurant.category].join(" "),
    );

    const matchesSearch = searchableText.includes(normalizedSearch);

    const matchesCategory =
      selectedCategory === "Tất cả" || restaurant.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  // Đặt lại tìm kiếm và danh mục
  const handleResetFilters = () => {
    setSearch("");
    setSelectedCategory("Tất cả");
  };

  // Chuyển đến chi tiết nhà hàng
  const handleRestaurantPress = (restaurantId: string) => {
    router.push({
      pathname: "/restaurant/[id]",
      params: { id: restaurantId },
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      {loading && <Text>Đang tải nhà hàng...</Text>}
      {!!error && <Text onPress={refresh}>Lỗi: {error} · Thử lại</Text>}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>XIN CHÀO 👋</Text>
            <Text style={styles.headerTitle}>Hôm nay bạn muốn ăn gì?</Text>
          </View>

          <Pressable
            style={styles.notificationButton}
            onPress={() =>
              router.push({
                pathname: "/operations/[kind]",
                params: { kind: "customer" },
              })
            }
          >
            <Text style={styles.notificationIcon}>🔔</Text>
          </Pressable>
        </View>

        {/* Search */}
        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>⌕</Text>

          <TextInput
            style={styles.searchInput}
            placeholder="Tìm nhà hàng, món ăn..."
            placeholderTextColor="#999"
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
          />

          {search.length > 0 && (
            <Pressable
              onPress={() => setSearch("")}
              style={styles.clearSearchButton}
            >
              <Text style={styles.clearSearchText}>✕</Text>
            </Pressable>
          )}
        </View>

        {/* Banner */}
        <View style={styles.banner}>
          <View style={styles.bannerContent}>
            <Text style={styles.bannerTag}>ĐẶT BÀN DỄ DÀNG</Text>

            <Text style={styles.bannerTitle}>
              Trải nghiệm ẩm thực tuyệt vời
            </Text>

            <Text style={styles.bannerDescription}>
              Khám phá những nhà hàng hấp dẫn ngay hôm nay.
            </Text>
          </View>

          <Text style={styles.bannerEmoji}>🍽️</Text>
        </View>

        {/* Categories */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Danh mục</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryList}
        >
          {categories.map((category) => {
            const selected = selectedCategory === category.name;

            return (
              <Pressable
                key={category.id}
                style={[
                  styles.categoryItem,
                  selected && styles.categorySelected,
                ]}
                onPress={() => setSelectedCategory(category.name)}
              >
                <Text style={styles.categoryIcon}>{category.icon}</Text>

                <Text
                  style={[
                    styles.categoryName,
                    selected && styles.categoryNameSelected,
                  ]}
                >
                  {category.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Featured restaurants */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Nhà hàng nổi bật</Text>

            <Text style={styles.sectionSubtitle}>
              Những địa điểm được yêu thích
            </Text>
          </View>

          <Pressable onPress={() => router.push("/(tabs)/explore")}>
            <Text style={styles.seeAll}>Xem tất cả →</Text>
          </Pressable>
        </View>

        {/* Restaurant list */}
        {filteredRestaurants.length > 0 ? (
          filteredRestaurants.map((restaurant) => (
            <Pressable
              key={restaurant.id}
              style={styles.restaurantCard}
              onPress={() => handleRestaurantPress(restaurant.id)}
            >
              <Image
                source={{ uri: restaurant.image }}
                style={styles.restaurantImage}
                resizeMode="cover"
              />

              <View style={styles.restaurantInfo}>
                <View style={styles.restaurantNameRow}>
                  <Text style={styles.restaurantName}>{restaurant.name}</Text>

                  <Text style={styles.rating}>
                    {restaurant.rating
                      ? "★ " + restaurant.rating.toFixed(1)
                      : "Chưa có đánh giá"}
                  </Text>
                </View>

                <Text style={styles.restaurantAddress}>
                  📍 {restaurant.address}
                </Text>

                <Text style={styles.restaurantPrice}>
                  {restaurant.priceRange ??
                    `${restaurant.price.toLocaleString("vi-VN")}đ/người`}
                </Text>

                <View style={styles.restaurantBottom}>
                  <Text style={styles.categoryBadge}>
                    {restaurant.category}
                  </Text>

                  <Text style={styles.bookingText}>Đặt bàn →</Text>
                </View>
              </View>
            </Pressable>
          ))
        ) : (
          // Empty State
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🔍</Text>

            <Text style={styles.emptyTitle}>Không tìm thấy nhà hàng</Text>

            <Text style={styles.emptyDescription}>
              Hãy thử từ khóa hoặc danh mục khác nhé.
            </Text>

            <Pressable style={styles.resetButton} onPress={handleResetFilters}>
              <Text style={styles.resetButtonText}>Đặt lại bộ lọc</Text>
            </Pressable>
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Tìm kiếm địa điểm tuyệt vời cho bữa ăn tiếp theo của bạn ❤️
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAF8F3",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 30,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 22,
  },
  greeting: {
    color: "#40916C",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  headerTitle: {
    color: "#1B4332",
    fontSize: 21,
    fontWeight: "800",
    marginTop: 6,
  },
  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  notificationIcon: {
    fontSize: 20,
  },
  searchContainer: {
    height: 52,
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    marginBottom: 22,
  },
  searchIcon: {
    fontSize: 27,
    color: "#40916C",
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#1B4332",
  },
  clearSearchButton: {
    padding: 8,
    marginLeft: 5,
  },
  clearSearchText: {
    color: "#888888",
    fontSize: 16,
    fontWeight: "700",
  },
  banner: {
    backgroundColor: "#1B4332",
    borderRadius: 22,
    padding: 20,
    minHeight: 165,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 28,
    overflow: "hidden",
  },
  bannerContent: {
    flex: 1,
  },
  bannerTag: {
    color: "#B7E4C7",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  bannerTitle: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "800",
    marginTop: 10,
    lineHeight: 28,
  },
  bannerDescription: {
    color: "#D8E9DE",
    fontSize: 12,
    marginTop: 8,
    lineHeight: 18,
  },
  bannerEmoji: {
    fontSize: 48,
    marginLeft: 5,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 15,
  },
  sectionTitle: {
    color: "#1B4332",
    fontSize: 19,
    fontWeight: "800",
  },
  sectionSubtitle: {
    color: "#888888",
    fontSize: 12,
    marginTop: 4,
  },
  categoryList: {
    gap: 12,
    paddingBottom: 28,
  },
  categoryItem: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    paddingVertical: 13,
    paddingHorizontal: 15,
    alignItems: "center",
    minWidth: 75,
    borderWidth: 1,
    borderColor: "#EEEEEE",
  },
  categorySelected: {
    backgroundColor: "#1B4332",
    borderColor: "#1B4332",
  },
  categoryIcon: {
    fontSize: 23,
    marginBottom: 7,
  },
  categoryName: {
    fontSize: 11,
    color: "#555555",
    fontWeight: "600",
  },
  categoryNameSelected: {
    color: "#FFFFFF",
  },
  seeAll: {
    color: "#40916C",
    fontSize: 12,
    fontWeight: "700",
  },
  restaurantCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    marginBottom: 17,
    overflow: "hidden",
    elevation: 2,
    shadowColor: "#000000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  restaurantImage: {
    width: "100%",
    height: 175,
    backgroundColor: "#E8E8E8",
  },
  restaurantInfo: {
    padding: 15,
  },
  restaurantNameRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  restaurantName: {
    flex: 1,
    color: "#1B4332",
    fontSize: 16,
    fontWeight: "800",
  },
  rating: {
    color: "#D69E2E",
    fontSize: 12,
    fontWeight: "800",
  },
  restaurantAddress: {
    color: "#777777",
    fontSize: 12,
    marginTop: 9,
  },
  restaurantPrice: {
    color: "#40916C",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 9,
  },
  restaurantBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 13,
  },
  categoryBadge: {
    color: "#40916C",
    backgroundColor: "#E8F5EC",
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    fontSize: 11,
    fontWeight: "700",
  },
  bookingText: {
    color: "#1B4332",
    fontSize: 12,
    fontWeight: "800",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 35,
  },
  emptyEmoji: {
    fontSize: 35,
  },
  emptyTitle: {
    color: "#1B4332",
    fontWeight: "800",
    fontSize: 15,
    marginTop: 12,
  },
  emptyDescription: {
    color: "#888888",
    fontSize: 12,
    marginTop: 6,
  },
  resetButton: {
    backgroundColor: "#1B4332",
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 10,
    marginTop: 18,
  },
  resetButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  footer: {
    paddingVertical: 20,
    alignItems: "center",
  },
  footerText: {
    color: "#888888",
    fontSize: 11,
    textAlign: "center",
  },
});
