import React, { useMemo, useState } from "react";
import { useRouter } from "expo-router";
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

import {
  restaurants,
  restaurantCategories,
  normalizeSearchText,
} from "@/data/restaurants";

const categories = restaurantCategories;

type SortOption = "popular" | "rating" | "price";

// Chuẩn hóa văn bản để tìm kiếm không dấu
const normalizeText = (value: string) => {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
};

export default function ExploreScreen() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Tất cả");
  const [sortOption, setSortOption] = useState<SortOption>("popular");

  const router = useRouter();

  // Tìm kiếm, lọc và sắp xếp nhà hàng
  const filteredRestaurants = useMemo(() => {
    const keyword = normalizeSearchText(search);

    let result = restaurants.filter((restaurant) => {
      const searchableText = normalizeSearchText(
        [
          restaurant.name,
          restaurant.address,
          restaurant.category,
          restaurant.description,
        ].join(" ")
      );

      const matchesSearch = searchableText.includes(keyword);

      const matchesCategory =
        selectedCategory === "Tất cả" ||
        restaurant.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });

    // Sắp xếp theo đánh giá hoặc giá
    if (sortOption === "rating") {
      result = [...result].sort((a, b) => b.rating - a.rating);
    } else if (sortOption === "price") {
      result = [...result].sort((a, b) => a.price - b.price);
    }

    return result;
  }, [search, selectedCategory, sortOption]);

  // Định dạng giá tiền
  const formatPrice = (price: number) => {
    return `${price.toLocaleString("vi-VN")}đ/người`;
  };

  // Đặt lại bộ lọc
  const handleResetFilters = () => {
    setSearch("");
    setSelectedCategory("Tất cả");
    setSortOption("popular");
  };

  // Mở chi tiết nhà hàng
  const handleRestaurantPress = (restaurantId: string) => {
    router.push({
      pathname: "/restaurant/[id]",
      params: { id: restaurantId },
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTag}>KHÁM PHÁ</Text>

          <Text style={styles.headerTitle}>
            Tìm nhà hàng yêu thích
          </Text>

          <Text style={styles.headerDescription}>
            Khám phá những địa điểm ăn uống tuyệt vời tại Đà Nẵng.
          </Text>
        </View>

        {/* Search */}
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>⌕</Text>

          <TextInput
            style={styles.searchInput}
            placeholder="Tên nhà hàng, địa điểm..."
            placeholderTextColor="#999"
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
          />

          {search.length > 0 && (
            <Pressable
              onPress={() => setSearch("")}
              style={styles.clearButton}
            >
              <Text style={styles.clearText}>✕</Text>
            </Pressable>
          )}
        </View>

        {/* Categories */}
        <Text style={styles.sectionTitle}>
          Danh mục ẩm thực
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryList}
        >
          {categories.map((category) => {
            const selected = selectedCategory === category;

            return (
              <Pressable
                key={category}
                style={[
                  styles.categoryButton,
                  selected && styles.categoryButtonActive,
                ]}
                onPress={() => setSelectedCategory(category)}
              >
                <Text
                  style={[
                    styles.categoryText,
                    selected && styles.categoryTextActive,
                  ]}
                >
                  {category}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Result count */}
        <View style={styles.resultHeader}>
          <View>
            <Text style={styles.sectionTitle}>
              Tất cả nhà hàng
            </Text>

            <Text style={styles.resultCount}>
              {filteredRestaurants.length} địa điểm được tìm thấy
            </Text>
          </View>
        </View>

        {/* Sorting */}
        <View style={styles.sortContainer}>
          <Text style={styles.sortLabel}>Sắp xếp:</Text>

          <Pressable
            style={[
              styles.sortButton,
              sortOption === "popular" && styles.sortButtonActive,
            ]}
            onPress={() => setSortOption("popular")}
          >
            <Text
              style={[
                styles.sortText,
                sortOption === "popular" && styles.sortTextActive,
              ]}
            >
              Mặc định
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.sortButton,
              sortOption === "rating" && styles.sortButtonActive,
            ]}
            onPress={() => setSortOption("rating")}
          >
            <Text
              style={[
                styles.sortText,
                sortOption === "rating" && styles.sortTextActive,
              ]}
            >
              Đánh giá
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.sortButton,
              sortOption === "price" && styles.sortButtonActive,
            ]}
            onPress={() => setSortOption("price")}
          >
            <Text
              style={[
                styles.sortText,
                sortOption === "price" && styles.sortTextActive,
              ]}
            >
              Giá
            </Text>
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
              <View>
                <Image
                  source={{ uri: restaurant.image }}
                  style={styles.restaurantImage}
                  resizeMode="cover"
                />

                <View style={styles.imageBadge}>
                  <Text style={styles.imageBadgeText}>
                    {restaurant.category}
                  </Text>
                </View>
              </View>

              <View style={styles.restaurantInfo}>
                <View style={styles.nameRow}>
                  <Text style={styles.restaurantName}>
                    {restaurant.name}
                  </Text>

                  <Text style={styles.rating}>
                    ★ {restaurant.rating.toFixed(1)}
                  </Text>
                </View>

                <Text style={styles.address}>
                  📍 {restaurant.address}
                </Text>

                <Text style={styles.description}>
                  {restaurant.description}
                </Text>

                <View style={styles.cardFooter}>
                  <Text style={styles.price}>
                    {formatPrice(restaurant.price)}
                  </Text>

                  <Text style={styles.detailText}>
                    Xem chi tiết →
                  </Text>
                </View>
              </View>
            </Pressable>
          ))
        ) : (
          // Empty State
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🔍</Text>

            <Text style={styles.emptyTitle}>
              Không tìm thấy nhà hàng
            </Text>

            <Text style={styles.emptyDescription}>
              Thử thay đổi từ khóa hoặc danh mục tìm kiếm.
            </Text>

            <Pressable
              style={styles.resetButton}
              onPress={handleResetFilters}
            >
              <Text style={styles.resetButtonText}>
                Đặt lại bộ lọc
              </Text>
            </Pressable>
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Restaurant Reservation System
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAF8F3",
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 30,
  },
  header: {
    marginBottom: 22,
  },
  headerTag: {
    color: "#40916C",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  headerTitle: {
    color: "#1B4332",
    fontSize: 24,
    fontWeight: "800",
    marginTop: 8,
  },
  headerDescription: {
    color: "#888888",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
  },
  searchBox: {
    height: 52,
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    marginBottom: 25,
  },
  searchIcon: {
    fontSize: 26,
    color: "#40916C",
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    color: "#1B4332",
    fontSize: 14,
  },
  clearButton: {
    padding: 8,
    marginLeft: 5,
  },
  clearText: {
    color: "#888888",
    fontSize: 17,
    padding: 5,
  },
  sectionTitle: {
    color: "#1B4332",
    fontSize: 18,
    fontWeight: "800",
  },
  categoryList: {
    gap: 10,
    paddingVertical: 15,
  },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#EEEEEE",
  },
  categoryButtonActive: {
    backgroundColor: "#1B4332",
    borderColor: "#1B4332",
  },
  categoryText: {
    color: "#555555",
    fontSize: 12,
    fontWeight: "600",
  },
  categoryTextActive: {
    color: "#FFFFFF",
  },
  resultHeader: {
    marginTop: 12,
  },
  resultCount: {
    color: "#888888",
    fontSize: 12,
    marginTop: 5,
  },
  sortContainer: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 7,
    marginVertical: 16,
  },
  sortLabel: {
    color: "#777777",
    fontSize: 12,
    marginRight: 2,
  },
  sortButton: {
    backgroundColor: "#FFFFFF",
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  sortButtonActive: {
    backgroundColor: "#D8EDE0",
  },
  sortText: {
    color: "#666666",
    fontSize: 11,
    fontWeight: "600",
  },
  sortTextActive: {
    color: "#1B4332",
    fontWeight: "800",
  },
  restaurantCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 19,
    marginBottom: 18,
    overflow: "hidden",
    elevation: 2,
    shadowColor: "#000000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  restaurantImage: {
    width: "100%",
    height: 190,
    backgroundColor: "#E8E8E8",
  },
  imageBadge: {
    position: "absolute",
    left: 13,
    bottom: 12,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
  },
  imageBadgeText: {
    color: "#1B4332",
    fontSize: 11,
    fontWeight: "700",
  },
  restaurantInfo: {
    padding: 15,
  },
  nameRow: {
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
  address: {
    color: "#777777",
    fontSize: 12,
    marginTop: 10,
  },
  description: {
    color: "#888888",
    fontSize: 12,
    marginTop: 8,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 16,
  },
  price: {
    color: "#40916C",
    fontSize: 12,
    fontWeight: "800",
  },
  detailText: {
    color: "#1B4332",
    fontSize: 12,
    fontWeight: "800",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 45,
  },
  emptyIcon: {
    fontSize: 40,
  },
  emptyTitle: {
    color: "#1B4332",
    fontSize: 16,
    fontWeight: "800",
    marginTop: 15,
  },
  emptyDescription: {
    color: "#888888",
    fontSize: 12,
    textAlign: "center",
    marginTop: 8,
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
    fontSize: 12,
    fontWeight: "700",
  },
  footer: {
    alignItems: "center",
    paddingVertical: 25,
  },
  footerText: {
    color: "#AAAAAA",
    fontSize: 11,
  },
});
