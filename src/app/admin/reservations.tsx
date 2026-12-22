import { getAdminRecentReservations } from "@/services/admin.service";
import { useRemote } from "@/hooks/use-remote";
import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
} from "react-native";
import { useRouter } from "expo-router";

import {
  AdminReservation,
  getAdminReservationStatusLabel,
} from "@/data/admin-data";

type FilterStatus = "all" | AdminReservation["status"];

const filters: { label: string; value: FilterStatus }[] = [
  { label: "Tất cả", value: "all" },
  { label: "Chờ xác nhận", value: "pending" },
  { label: "Đã xác nhận", value: "confirmed" },
  { label: "Hoàn thành", value: "completed" },
  { label: "Đã hủy", value: "cancelled" },
  { label: "Từ chối", value: "rejected" },
];

export default function AdminReservationsScreen() {
  const router = useRouter();

  const {
    data: adminReservations,
    loading,
    error,
    refresh,
  } = useRemote(getAdminRecentReservations, []);
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [filter, setFilter] = useState<FilterStatus>("all");

  const filteredReservations = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return adminReservations.filter((item) => {
      const matchesSearch =
        !keyword ||
        item.id.toLowerCase().includes(keyword) ||
        item.customerName.toLowerCase().includes(keyword) ||
        item.restaurantName.toLowerCase().includes(keyword);

      const matchesStatus = filter === "all" || item.status === filter;

      return (
        matchesSearch &&
        matchesStatus &&
        (!dateFilter || item.date === dateFilter)
      );
    });
  }, [adminReservations, search, filter, dateFilter]);

  return (
    <View style={styles.container}>
      {loading && <Text>Đang tải...</Text>}
      {!!error && <Text onPress={refresh}>{error} · Thử lại</Text>}
      <TextInput
        style={{
          margin: 12,
          padding: 12,
          borderWidth: 1,
          borderColor: "#D1D5DB",
          borderRadius: 8,
        }}
        placeholder="Lọc ngày (YYYY-MM-DD)"
        value={dateFilter}
        onChangeText={setDateFilter}
      />
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backText}>‹ Quay lại</Text>
        </Pressable>

        <Text style={styles.heading}>Quản lý đặt bàn</Text>
        <Text style={styles.subtitle}>
          Theo dõi tất cả lượt đặt bàn trong hệ thống.
        </Text>
      </View>

      <View style={styles.body}>
        <TextInput
          style={styles.searchInput}
          placeholder="Tìm mã đặt bàn, khách hàng, nhà hàng..."
          placeholderTextColor="#999"
          value={search}
          onChangeText={setSearch}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filterContainer}
        >
          {filters.map((item) => (
            <Pressable
              key={item.value}
              onPress={() => setFilter(item.value)}
              style={[
                styles.filterButton,
                filter === item.value && styles.activeFilter,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === item.value && styles.activeFilterText,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={styles.resultCount}>
          Tìm thấy {filteredReservations.length} lượt đặt bàn
        </Text>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
        >
          {filteredReservations.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyIcon}>📭</Text>
              <Text style={styles.emptyText}>
                Không tìm thấy lượt đặt bàn phù hợp.
              </Text>
            </View>
          ) : (
            filteredReservations.map((item) => (
              <ReservationCard key={item.id} item={item} />
            ))
          )}
        </ScrollView>
      </View>
    </View>
  );
}

function ReservationCard({ item }: { item: AdminReservation }) {
  const router = useRouter();
  return (
    <Pressable
      style={styles.card}
      onPress={() =>
        router.push({
          pathname: "/admin/reservation/[id]",
          params: { id: item.id },
        })
      }
    >
      <View style={styles.cardTop}>
        <Text style={styles.reservationId}>{item.id}</Text>

        <Text
          style={[
            styles.status,
            item.status === "pending" && styles.pending,
            item.status === "confirmed" && styles.confirmed,
            item.status === "completed" && styles.completed,
            item.status === "cancelled" && styles.cancelled,
          ]}
        >
          {getAdminReservationStatusLabel(item.status)}
        </Text>
      </View>

      <Text style={styles.customerName}>{item.customerName}</Text>

      <Text style={styles.restaurantName}>🍽️ {item.restaurantName}</Text>

      <View style={styles.infoRow}>
        <Text style={styles.infoText}>📅 {item.date}</Text>
        <Text style={styles.infoText}>🕒 {item.time}</Text>
      </View>

      <View style={styles.infoRow}>
        <Text style={styles.infoText}>👥 {item.guests} khách</Text>
        <Text style={styles.amount}>
          {item.totalAmount.toLocaleString("vi-VN")} ₫
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAF8F3",
  },
  header: {
    backgroundColor: "#1B4332",
    paddingHorizontal: 22,
    paddingTop: 50,
    paddingBottom: 25,
  },
  backText: {
    color: "#B7E4C7",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 18,
  },
  heading: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "800",
  },
  subtitle: {
    color: "#D8E9DE",
    fontSize: 13,
    marginTop: 8,
  },
  body: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  searchInput: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E9E7DF",
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 13,
    fontSize: 13,
    color: "#333",
  },
  filterScroll: {
    maxHeight: 48,
    marginTop: 15,
  },
  filterContainer: {
    alignItems: "center",
    gap: 8,
    paddingRight: 10,
  },
  filterButton: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E9E7DF",
  },
  activeFilter: {
    backgroundColor: "#1B4332",
    borderColor: "#1B4332",
  },
  filterText: {
    color: "#666",
    fontSize: 12,
    fontWeight: "600",
  },
  activeFilterText: {
    color: "#FFFFFF",
  },
  resultCount: {
    color: "#777",
    fontSize: 12,
    marginTop: 16,
    marginBottom: 12,
  },
  listContent: {
    paddingBottom: 30,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E9E7DF",
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  reservationId: {
    color: "#1B4332",
    fontSize: 13,
    fontWeight: "800",
  },
  status: {
    fontSize: 10,
    fontWeight: "700",
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 20,
    overflow: "hidden",
  },
  pending: {
    color: "#92400E",
    backgroundColor: "#FEF3C7",
  },
  confirmed: {
    color: "#166534",
    backgroundColor: "#DCFCE7",
  },
  completed: {
    color: "#1D4ED8",
    backgroundColor: "#DBEAFE",
  },
  cancelled: {
    color: "#991B1B",
    backgroundColor: "#FEE2E2",
  },
  customerName: {
    color: "#333",
    fontSize: 15,
    fontWeight: "700",
    marginTop: 13,
  },
  restaurantName: {
    color: "#1B4332",
    fontSize: 13,
    marginTop: 8,
    fontWeight: "600",
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
    flexWrap: "wrap",
    gap: 8,
  },
  infoText: {
    color: "#777",
    fontSize: 12,
  },
  amount: {
    color: "#1B4332",
    fontSize: 13,
    fontWeight: "800",
  },
  emptyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 25,
    alignItems: "center",
  },
  emptyIcon: {
    fontSize: 30,
    marginBottom: 10,
  },
  emptyText: {
    color: "#777",
    textAlign: "center",
    fontSize: 13,
  },
});
