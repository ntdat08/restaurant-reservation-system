import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  Platform,
  Alert,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import {
  getReservations,
  initializeReservations,
  type Reservation,
} from "@/services/reservation.service";

type FilterKey = "all" | "upcoming" | "completed" | "cancelled";

const initialReservations: Reservation[] = [
  {
    id: "RSV001",
    restaurant: "The Garden Restaurant",
    address: "Hải Châu, Đà Nẵng",
    date: "2026-12-22",
    time: "18:00",
    guests: 2,
    table: "T01",
    status: "confirmed",
    note: "Bàn gần cửa sổ",
    image: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1000",
  },
  {
    id: "RSV002",
    restaurant: "Sushi House",
    address: "Sơn Trà, Đà Nẵng",
    date: "2026-12-25",
    time: "19:00",
    guests: 4,
    table: "T03",
    status: "pending",
    note: "Không có",
    image: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=1000",
  },
  {
    id: "RSV003",
    restaurant: "Korean BBQ",
    address: "Ngũ Hành Sơn, Đà Nẵng",
    date: "2026-12-15",
    time: "18:30",
    guests: 3,
    table: "T02",
    status: "completed",
    note: "Không có",
    image: "https://images.unsplash.com/photo-1544025162-d76694265947?w=1000",
  },
  {
    id: "RSV004",
    restaurant: "Seafood Paradise",
    address: "Mỹ Khê, Đà Nẵng",
    date: "2026-12-10",
    time: "19:00",
    guests: 5,
    table: "T05",
    status: "cancelled",
    note: "Không có",
    image: "https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1000",
  },
];

const filters: { key: FilterKey; label: string }[] = [
  { key: "all", label: "Tất cả" },
  { key: "upcoming", label: "Sắp tới" },
  { key: "completed", label: "Hoàn thành" },
  { key: "cancelled", label: "Đã hủy" },
];

const statusInfo = {
  pending: {
    label: "Chờ xác nhận",
    color: "#B45309",
    background: "#FEF3C7",
  },
  confirmed: {
    label: "Đã xác nhận",
    color: "#15803D",
    background: "#DCFCE7",
  },
  completed: {
    label: "Hoàn thành",
    color: "#1D4ED8",
    background: "#DBEAFE",
  },
  cancelled: {
    label: "Đã hủy",
    color: "#B91C1C",
    background: "#FEE2E2",
  },
};

function getLocalDateValue() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(value: string) {
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

function getReservationTimestamp(item: Reservation) {
  return new Date(`${item.date}T${item.time}:00`).getTime();
}

export default function ReservationsScreen() {
  const { user } = useAuth();
  const userId = user?._id ?? user?.id;

  const [selectedFilter, setSelectedFilter] =
    useState<FilterKey>("all");

  const [allReservations, setAllReservations] =
    useState<Reservation[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Tải lại danh sách mỗi khi người dùng quay lại màn hình.
  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadReservations = async () => {
        if (!userId) {
          if (active) {
            setAllReservations([]);
            setError("Không tìm thấy thông tin tài khoản.");
            setLoading(false);
          }
          return;
        }

        try {
          setLoading(true);
          setError("");

          const data = await initializeReservations(
            userId,
            initialReservations
          );

          if (active) {
            setAllReservations(data);
          }
        } catch (err) {
          console.error("Load reservations error:", err);

          if (active) {
            setError("Không thể tải danh sách đặt bàn.");
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      };

      void loadReservations();

      return () => {
        active = false;
      };
    }, [userId])
  );

  const today = getLocalDateValue();

  const currentTime = `${String(new Date().getHours()).padStart(
    2,
    "0"
  )}:${String(new Date().getMinutes()).padStart(2, "0")}`;

  const isUpcoming = (item: Reservation) =>
    (item.status === "pending" || item.status === "confirmed") &&
    (item.date > today ||
      (item.date === today && item.time >= currentTime));

  // Tính số lượng theo từng bộ lọc.
  const filterCounts = useMemo(() => {
    return {
      all: allReservations.length,
      upcoming: allReservations.filter(isUpcoming).length,
      completed: allReservations.filter(
        (item) => item.status === "completed"
      ).length,
      cancelled: allReservations.filter(
        (item) => item.status === "cancelled"
      ).length,
    };
  }, [allReservations, today, currentTime]);

  // Lọc và sắp xếp dữ liệu.
  const reservations = useMemo(() => {
    let result = [...allReservations];

    if (selectedFilter === "upcoming") {
      result = result.filter(isUpcoming);

      result.sort(
        (a, b) =>
          getReservationTimestamp(a) -
          getReservationTimestamp(b)
      );
    } else if (selectedFilter === "completed") {
      result = result.filter(
        (item) => item.status === "completed"
      );

      result.sort(
        (a, b) =>
          getReservationTimestamp(b) -
          getReservationTimestamp(a)
      );
    } else if (selectedFilter === "cancelled") {
      result = result.filter(
        (item) => item.status === "cancelled"
      );

      result.sort(
        (a, b) =>
          getReservationTimestamp(b) -
          getReservationTimestamp(a)
      );
    } else {
      result.sort(
        (a, b) =>
          getReservationTimestamp(b) -
          getReservationTimestamp(a)
      );
    }

    return result;
  }, [allReservations, selectedFilter, today, currentTime]);

  const showError = () => {
    if (Platform.OS === "web") {
      window.alert(error);
    } else {
      Alert.alert("Thông báo", error);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Đặt bàn của tôi</Text>

        <Text style={styles.subtitle}>
          Theo dõi và quản lý các lượt đặt bàn của bạn.
        </Text>
      </View>

      {/* Filter */}
      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
        >
          {filters.map((filter) => {
            const active = selectedFilter === filter.key;

            return (
              <TouchableOpacity
                key={filter.key}
                style={[
                  styles.filter,
                  active && styles.activeFilter,
                ]}
                onPress={() => setSelectedFilter(filter.key)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && styles.activeFilterText,
                  ]}
                >
                  {filter.label} ({filterCounts[filter.key]})
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Reservation list */}
      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#1B4332" />
          <Text style={styles.loadingText}>
            Đang tải danh sách đặt bàn...
          </Text>
        </View>
      ) : error ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>⚠️</Text>
          <Text style={styles.emptyTitle}>
            Không thể tải dữ liệu
          </Text>
          <Text style={styles.emptyDescription}>{error}</Text>

          <TouchableOpacity
            style={styles.exploreButton}
            onPress={showError}
          >
            <Text style={styles.exploreButtonText}>
              Xem thông báo
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
        >
          <Text style={styles.resultCount}>
            {reservations.length} lượt đặt bàn
          </Text>

          {reservations.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>🍽️</Text>

              <Text style={styles.emptyTitle}>
                Chưa có lượt đặt bàn
              </Text>

              <Text style={styles.emptyDescription}>
                Các lượt đặt bàn phù hợp sẽ xuất hiện tại đây.
              </Text>

              <TouchableOpacity
                style={styles.exploreButton}
                onPress={() => router.push("/explore")}
                activeOpacity={0.85}
              >
                <Text style={styles.exploreButtonText}>
                  Khám phá nhà hàng
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            reservations.map((item) => {
              const status = statusInfo[item.status];

              return (
                <TouchableOpacity
                  key={item.id}
                  style={styles.card}
                  activeOpacity={0.85}
                  onPress={() =>
                    router.push({
                      pathname: "/reservation/[id]",
                      params: { id: item.id },
                    })
                  }
                >
                  <View style={styles.cardHeader}>
                    <Text style={styles.reservationId}>
                      {item.id}
                    </Text>

                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: status.background },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          { color: status.color },
                        ]}
                      >
                        {status.label}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.restaurantName}>
                    {item.restaurant}
                  </Text>

                  <Text style={styles.address}>
                    {item.address}
                  </Text>

                  <View style={styles.divider} />

                  <View style={styles.infoGrid}>
                    <View style={styles.infoItem}>
                      <Text style={styles.infoLabel}>Ngày</Text>
                      <Text style={styles.infoValue}>
                        {formatDate(item.date)}
                      </Text>
                    </View>

                    <View style={styles.infoItem}>
                      <Text style={styles.infoLabel}>Giờ</Text>
                      <Text style={styles.infoValue}>
                        {item.time}
                      </Text>
                    </View>

                    <View style={styles.infoItem}>
                      <Text style={styles.infoLabel}>Số khách</Text>
                      <Text style={styles.infoValue}>
                        {item.guests} người
                      </Text>
                    </View>
                  </View>

                  <View style={styles.cardFooter}>
                    <Text style={styles.tableText}>
                      Bàn {item.table}
                    </Text>

                    <Text style={styles.detailText}>
                      Xem chi tiết ›
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAF8F3",
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 16,
  },
  title: {
    fontSize: 25,
    fontWeight: "bold",
    color: "#1B4332",
  },
  subtitle: {
    fontSize: 13,
    color: "#777777",
    marginTop: 7,
  },
  filterContainer: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  filter: {
    paddingHorizontal: 17,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: "#E8E5DC",
  },
  activeFilter: {
    backgroundColor: "#1B4332",
    borderColor: "#1B4332",
  },
  filterText: {
    color: "#555555",
    fontSize: 13,
    fontWeight: "600",
  },
  activeFilterText: {
    color: "#FFFFFF",
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 25,
  },
  resultCount: {
    fontSize: 13,
    color: "#777777",
    marginVertical: 10,
  },
  card: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 15,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#EEECE5",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  reservationId: {
    color: "#888888",
    fontSize: 12,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 15,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "bold",
  },
  restaurantName: {
    color: "#1B4332",
    fontSize: 17,
    fontWeight: "bold",
    marginTop: 13,
  },
  address: {
    color: "#888888",
    fontSize: 12,
    marginTop: 5,
  },
  divider: {
    height: 1,
    backgroundColor: "#EEECE5",
    marginVertical: 15,
  },
  infoGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  infoItem: {
    flex: 1,
  },
  infoLabel: {
    color: "#999999",
    fontSize: 11,
    marginBottom: 6,
  },
  infoValue: {
    color: "#333333",
    fontSize: 13,
    fontWeight: "600",
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
  },
  tableText: {
    color: "#555555",
    fontSize: 12,
  },
  detailText: {
    color: "#40916C",
    fontSize: 12,
    fontWeight: "bold",
  },
  empty: {
    alignItems: "center",
    padding: 30,
    marginTop: 35,
  },
  emptyIcon: {
    fontSize: 42,
    marginBottom: 15,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#1B4332",
  },
  emptyDescription: {
    fontSize: 13,
    color: "#888888",
    textAlign: "center",
    marginTop: 8,
    lineHeight: 20,
  },
  exploreButton: {
    backgroundColor: "#1B4332",
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
    marginTop: 20,
  },
  exploreButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 13,
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    color: "#777777",
    marginTop: 12,
    fontSize: 13,
  },
});
