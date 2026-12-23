import { router } from "expo-router";
import { getAdminRestaurants } from "@/services/admin.service";
import { useRemote } from "@/hooks/use-remote";
import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  StyleSheet,
  StatusBar,
} from "react-native";

import { AdminRestaurant } from "@/data/admin-data";

type StatusFilter = "all" | "active" | "inactive";

export default function AdminRestaurantsScreen() {
  const {
    data: adminRestaurants,
    loading,
    error,
    refresh,
  } = useRemote(getAdminRestaurants, []);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const categories = useMemo(
    () => [...new Set(adminRestaurants.map((item) => item.category))],
    [adminRestaurants],
  );

  const filteredRestaurants = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return adminRestaurants.filter((restaurant) => {
      const matchesSearch =
        restaurant.name.toLowerCase().includes(keyword) ||
        restaurant.address.toLowerCase().includes(keyword) ||
        restaurant.id.toLowerCase().includes(keyword);

      const matchesCategory =
        categoryFilter === "all" || restaurant.category === categoryFilter;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && restaurant.isActive) ||
        (statusFilter === "inactive" && !restaurant.isActive);

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [adminRestaurants, search, categoryFilter, statusFilter]);

  const renderRestaurant = (restaurant: AdminRestaurant) => (
    <View key={restaurant.id} style={styles.restaurantCard}>
      <View style={styles.cardHeader}>
        <View style={styles.restaurantIcon}>
          <Text style={styles.restaurantIconText}>R</Text>
        </View>

        <View style={styles.restaurantInfo}>
          <Text style={styles.restaurantName}>{restaurant.name}</Text>
          <Text style={styles.restaurantId}>Mã nhà hàng: {restaurant.id}</Text>
        </View>

        <View
          style={[
            styles.statusBadge,
            restaurant.isActive ? styles.activeBadge : styles.inactiveBadge,
          ]}
        >
          <Text
            style={[
              styles.statusText,
              {
                color: restaurant.isActive ? "#166534" : "#991B1B",
              },
            ]}
          >
            {restaurant.isActive ? "Hoạt động" : "Ngừng hoạt động"}
          </Text>
        </View>
      </View>

      <View style={styles.divider} />

      <Text style={styles.detailText}>Địa chỉ: {restaurant.address}</Text>

      <Text style={styles.detailText}>Danh mục: {restaurant.category}</Text>

      <View style={styles.cardFooter}>
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryText}>{restaurant.category}</Text>
        </View>

        <View style={styles.ratingContainer}>
          <Text style={styles.star}>★</Text>
          <Text style={styles.ratingText}>
            {restaurant.rating
              ? restaurant.rating.toFixed(1) + " / 5.0"
              : "Chưa có đánh giá"}
          </Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <Text
        onPress={() =>
          router.push({
            pathname: "/operations/[kind]",
            params: { kind: "admin" },
          })
        }
        style={{ padding: 16, color: "#166534" }}
      >
        Quản lý nhà hàng, bàn và thực đơn ›
      </Text>
      {loading && <Text>Đang tải...</Text>}
      {!!error && <Text onPress={refresh}>{error} · Thử lại</Text>}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <Text style={styles.pageTitle}>Quản lý nhà hàng</Text>
          <Text style={styles.subtitle}>
            Theo dõi thông tin và trạng thái hoạt động của nhà hàng
          </Text>
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Tổng nhà hàng</Text>
            <Text style={styles.summaryNumber}>{adminRestaurants.length}</Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Đang hoạt động</Text>
            <Text style={[styles.summaryNumber, { color: "#16A34A" }]}>
              {adminRestaurants.filter((item) => item.isActive).length}
            </Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Đã ngừng</Text>
            <Text style={[styles.summaryNumber, { color: "#DC2626" }]}>
              {adminRestaurants.filter((item) => !item.isActive).length}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Tìm kiếm nhà hàng</Text>

        <TextInput
          style={styles.searchInput}
          placeholder="Tên, địa chỉ hoặc mã nhà hàng..."
          placeholderTextColor="#9CA3AF"
          value={search}
          onChangeText={setSearch}
        />

        <Text style={styles.sectionTitle}>Danh mục ẩm thực</Text>

        <View style={styles.filterRow}>
          <Pressable
            onPress={() => setCategoryFilter("all")}
            style={[
              styles.filterButton,
              categoryFilter === "all" && styles.filterButtonActive,
            ]}
          >
            <Text
              style={[
                styles.filterText,
                categoryFilter === "all" && styles.filterTextActive,
              ]}
            >
              Tất cả
            </Text>
          </Pressable>

          {categories.map((category) => (
            <Pressable
              key={category}
              onPress={() => setCategoryFilter(category)}
              style={[
                styles.filterButton,
                categoryFilter === category && styles.filterButtonActive,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  categoryFilter === category && styles.filterTextActive,
                ]}
              >
                {category}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Trạng thái</Text>

        <View style={styles.filterRow}>
          {[
            { label: "Tất cả", value: "all" },
            { label: "Đang hoạt động", value: "active" },
            { label: "Đã ngừng", value: "inactive" },
          ].map((item) => (
            <Pressable
              key={item.value}
              onPress={() => setStatusFilter(item.value as StatusFilter)}
              style={[
                styles.filterButton,
                statusFilter === item.value && styles.filterButtonActive,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  statusFilter === item.value && styles.filterTextActive,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.listHeader}>
          <Text style={styles.sectionTitle}>Danh sách nhà hàng</Text>
          <Text style={styles.resultCount}>
            {filteredRestaurants.length} kết quả
          </Text>
        </View>

        {filteredRestaurants.length > 0 ? (
          filteredRestaurants.map(renderRestaurant)
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>Không tìm thấy nhà hàng</Text>
            <Text style={styles.emptyText}>
              Hãy thử thay đổi từ khóa hoặc bộ lọc.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7F6",
  },
  content: {
    padding: 20,
    paddingBottom: 40,
    maxWidth: 1100,
    width: "100%",
    alignSelf: "center",
  },
  header: {
    marginBottom: 22,
  },
  pageTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: "#1B4332",
  },
  subtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginTop: 6,
  },
  summaryRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 24,
  },
  summaryCard: {
    flex: 1,
    minWidth: 130,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 15,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  summaryLabel: {
    color: "#6B7280",
    fontSize: 12,
  },
  summaryNumber: {
    color: "#1B4332",
    fontSize: 25,
    fontWeight: "800",
    marginTop: 7,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1F2937",
    marginBottom: 12,
  },
  searchInput: {
    height: 48,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    fontSize: 14,
    marginBottom: 22,
  },
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 22,
  },
  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  filterButtonActive: {
    backgroundColor: "#1B4332",
    borderColor: "#1B4332",
  },
  filterText: {
    color: "#4B5563",
    fontSize: 12,
    fontWeight: "500",
  },
  filterTextActive: {
    color: "#FFFFFF",
  },
  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  resultCount: {
    color: "#6B7280",
    fontSize: 13,
  },
  restaurantCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  restaurantIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#D8F3DC",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  restaurantIconText: {
    color: "#1B4332",
    fontSize: 20,
    fontWeight: "800",
  },
  restaurantInfo: {
    flex: 1,
  },
  restaurantName: {
    color: "#1F2937",
    fontSize: 15,
    fontWeight: "700",
  },
  restaurantId: {
    color: "#9CA3AF",
    fontSize: 12,
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 20,
  },
  activeBadge: {
    backgroundColor: "#DCFCE7",
  },
  inactiveBadge: {
    backgroundColor: "#FEE2E2",
  },
  statusText: {
    fontSize: 10,
    fontWeight: "700",
  },
  divider: {
    height: 1,
    backgroundColor: "#F3F4F6",
    marginVertical: 14,
  },
  detailText: {
    color: "#6B7280",
    fontSize: 13,
    marginBottom: 8,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  categoryBadge: {
    backgroundColor: "#F0FDF4",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  categoryText: {
    color: "#166534",
    fontSize: 11,
    fontWeight: "600",
  },
  ratingContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  star: {
    color: "#F59E0B",
    fontSize: 17,
  },
  ratingText: {
    color: "#374151",
    fontSize: 13,
    fontWeight: "700",
  },
  emptyContainer: {
    backgroundColor: "#FFFFFF",
    padding: 28,
    borderRadius: 14,
    alignItems: "center",
  },
  emptyTitle: {
    color: "#374151",
    fontSize: 16,
    fontWeight: "700",
  },
  emptyText: {
    color: "#9CA3AF",
    fontSize: 13,
    marginTop: 7,
    textAlign: "center",
  },
});
