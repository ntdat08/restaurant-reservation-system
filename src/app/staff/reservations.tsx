import { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";

import {
  getStatusLabel,
  StaffReservationStatus,
  StaffReservation,
} from "@/data/staff-reservations";

import { getStaffReservations } from "@/services/staff-reservation.service";

type FilterType = "all" | StaffReservationStatus;

const filters: { label: string; value: FilterType }[] = [
  { label: "Tất cả", value: "all" },
  { label: "Chờ xác nhận", value: "pending" },
  { label: "Đã xác nhận", value: "confirmed" },
  { label: "Hoàn thành", value: "completed" },
  { label: "Đã hủy", value: "cancelled" },
  { label: "Từ chối", value: "rejected" },
];

export default function StaffReservationsScreen() {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");
  const [reservations, setReservations] = useState<StaffReservation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Tải lại danh sách mỗi khi màn hình được mở hoặc quay lại.
  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const loadReservations = async () => {
        try {
          setIsLoading(true);
          setLoadError("");

          const data = await getStaffReservations();

          if (isActive) {
            setReservations(data);
          }
        } catch (error) {
          if (isActive) {
            setReservations([]);
            setLoadError("Không thể tải danh sách đặt bàn: " + String(error));
          }
        } finally {
          if (isActive) {
            setIsLoading(false);
          }
        }
      };

      loadReservations();

      return () => {
        isActive = false;
      };
    }, []),
  );

  // Tìm kiếm và lọc đặt bàn.
  const filteredReservations = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return reservations.filter((item) => {
      const matchesSearch =
        item.customerName.toLowerCase().includes(keyword) ||
        item.id.toLowerCase().includes(keyword) ||
        item.phone.includes(keyword) ||
        item.restaurantName.toLowerCase().includes(keyword);

      const matchesStatus = filter === "all" || item.status === filter;

      return (
        matchesSearch &&
        matchesStatus &&
        (!dateFilter || item.date === dateFilter)
      );
    });
  }, [reservations, search, filter, dateFilter]);

  // Mở trang chi tiết đặt bàn.
  const handleOpenDetail = (id: string) => {
    router.push(`/staff/reservation/${id}`);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backButton}>‹ Quay lại</Text>
        </Pressable>

        <Text style={styles.title}>Quản lý đặt bàn</Text>

        <Text style={styles.subtitle}>
          Theo dõi và quản lý các yêu cầu đặt bàn
        </Text>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <Text style={styles.searchIcon}>⌕</Text>

        <TextInput
          style={styles.searchInput}
          placeholder="Tìm tên khách, mã đặt bàn, số điện thoại..."
          placeholderTextColor="#9CA3AF"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {!!loadError && (
        <Text style={{ color: "#B91C1C", padding: 12 }}>{loadError}</Text>
      )}
      <TextInput
        style={{
          marginHorizontal: 16,
          padding: 12,
          borderWidth: 1,
          borderColor: "#D1D5DB",
          borderRadius: 8,
          backgroundColor: "white",
        }}
        placeholder="Lọc ngày (YYYY-MM-DD)"
        value={dateFilter}
        onChangeText={setDateFilter}
      />
      {/* Filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterContent}
      >
        {filters.map((item) => (
          <Pressable
            key={item.value}
            style={[
              styles.filterButton,
              filter === item.value && styles.activeFilter,
            ]}
            onPress={() => setFilter(item.value)}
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

      {/* Reservation list */}
      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.resultCount}>
          {isLoading
            ? "Đang tải danh sách..."
            : `Tìm thấy ${filteredReservations.length} đặt bàn`}
        </Text>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#1B4332" />
            <Text style={styles.loadingText}>Đang tải dữ liệu đặt bàn...</Text>
          </View>
        ) : (
          <>
            {filteredReservations.map((item) => (
              <Pressable
                key={item.id}
                style={({ pressed }) => [
                  styles.card,
                  pressed && styles.cardPressed,
                ]}
                onPress={() => handleOpenDetail(item.id)}
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.bookingId}>{item.id}</Text>

                  <Text
                    style={[
                      styles.status,
                      item.status === "pending"
                        ? styles.pending
                        : item.status === "confirmed"
                          ? styles.confirmed
                          : item.status === "completed"
                            ? styles.completed
                            : styles.cancelled,
                    ]}
                  >
                    {getStatusLabel(item.status)}
                  </Text>
                </View>

                <Text style={styles.customerName}>{item.customerName}</Text>

                <Text style={styles.info}>📞 {item.phone}</Text>

                <Text style={styles.info}>🍽️ {item.restaurantName}</Text>

                <Text style={styles.info}>
                  📅 {item.date} · {item.time}
                </Text>

                <Text style={styles.info}>
                  👥 {item.guests} khách · {item.table}
                </Text>

                <View style={styles.cardFooter}>
                  <Text style={styles.detailText}>Xem chi tiết</Text>
                  <Text style={styles.arrow}>›</Text>
                </View>
              </Pressable>
            ))}

            {filteredReservations.length === 0 && (
              <View style={styles.empty}>
                <Text style={styles.emptyIcon}>📭</Text>

                <Text style={styles.emptyTitle}>Không tìm thấy đặt bàn</Text>

                <Text style={styles.emptyText}>
                  Thử thay đổi từ khóa hoặc trạng thái lọc.
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAF8F3",
  },

  header: {
    backgroundColor: "#1B4332",
    paddingHorizontal: 20,
    paddingTop: 45,
    paddingBottom: 24,
  },

  backButton: {
    color: "#B7E4C7",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 18,
  },

  title: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "800",
  },

  subtitle: {
    color: "#D8E9DE",
    fontSize: 13,
    marginTop: 7,
  },

  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    marginHorizontal: 18,
    marginTop: 18,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  searchIcon: {
    fontSize: 24,
    color: "#6B7280",
    marginRight: 8,
  },

  searchInput: {
    flex: 1,
    height: 48,
    color: "#1F2937",
    fontSize: 13,
  },

  filterScroll: {
    maxHeight: 55,
    marginTop: 12,
  },

  filterContent: {
    paddingHorizontal: 18,
    gap: 8,
    alignItems: "center",
  },

  filterButton: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  activeFilter: {
    backgroundColor: "#1B4332",
    borderColor: "#1B4332",
  },

  filterText: {
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "600",
  },

  activeFilterText: {
    color: "#FFFFFF",
  },

  list: {
    flex: 1,
  },

  listContent: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 30,
  },

  resultCount: {
    color: "#6B7280",
    fontSize: 12,
    marginVertical: 10,
  },

  loadingContainer: {
    alignItems: "center",
    padding: 35,
  },

  loadingText: {
    color: "#6B7280",
    fontSize: 13,
    marginTop: 12,
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E9E7DF",
  },

  cardPressed: {
    opacity: 0.75,
  },

  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },

  bookingId: {
    color: "#40916C",
    fontSize: 12,
    fontWeight: "700",
  },

  status: {
    fontSize: 10,
    fontWeight: "700",
    paddingHorizontal: 9,
    paddingVertical: 5,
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
    color: "#1B4332",
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 8,
  },

  info: {
    color: "#6B7280",
    fontSize: 12,
    marginTop: 7,
  },

  cardFooter: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#F0F0EC",
  },

  detailText: {
    color: "#40916C",
    fontSize: 12,
    fontWeight: "700",
  },

  arrow: {
    color: "#40916C",
    fontSize: 20,
    marginLeft: 5,
  },

  empty: {
    alignItems: "center",
    padding: 35,
  },

  emptyIcon: {
    fontSize: 38,
  },

  emptyTitle: {
    color: "#1B4332",
    fontSize: 16,
    fontWeight: "700",
    marginTop: 12,
  },

  emptyText: {
    color: "#6B7280",
    fontSize: 12,
    marginTop: 6,
    textAlign: "center",
  },
});
