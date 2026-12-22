import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import {
  getAdminOverview,
  getAdminRecentReservations,
} from "@/services/admin.service";
import {
  AdminReservation,
  getAdminReservationStatusLabel,
} from "@/data/admin-data";

interface Overview {
  totalUsers: number;
  totalCustomers: number;
  totalStaff: number;
  totalRestaurants: number;
  activeRestaurants: number;
  totalReservations: number;
  pendingReservations: number;
  confirmedReservations: number;
  completedReservations: number;
  totalRevenue: number;
}

const initialOverview: Overview = {
  totalUsers: 0,
  totalCustomers: 0,
  totalStaff: 0,
  totalRestaurants: 0,
  activeRestaurants: 0,
  totalReservations: 0,
  pendingReservations: 0,
  confirmedReservations: 0,
  completedReservations: 0,
  totalRevenue: 0,
};

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(amount);
};

export default function AdminDashboard() {
  const router = useRouter();
  const { user } = useAuth();

  const [overview, setOverview] = useState<Overview>(initialOverview);
  const [recentReservations, setRecentReservations] = useState<
    AdminReservation[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const loadDashboard = async () => {
        try {
          setIsLoading(true);
          setLoadError("");

          const [overviewData, reservationData] = await Promise.all([
            getAdminOverview(),
            getAdminRecentReservations(),
          ]);

          if (isActive) {
            setOverview(overviewData);
            setRecentReservations(reservationData.slice(0, 4));
          }
        } catch {
          if (isActive)
            setLoadError(
              "Không thể tải số liệu thật. Kiểm tra kết nối máy chủ.",
            );
        } finally {
          if (isActive) setIsLoading(false);
        }
      };

      loadDashboard();

      return () => {
        isActive = false;
      };
    }, []),
  );

  const today = new Date().toLocaleDateString("vi-VN");

  const statistics = useMemo(
    () => [
      {
        icon: "👥",
        label: "Tổng người dùng",
        value: overview.totalUsers,
        color: "#E8F1FF",
      },
      {
        icon: "🍽️",
        label: "Nhà hàng",
        value: overview.totalRestaurants,
        color: "#E5F5EA",
      },
      {
        icon: "📅",
        label: "Tổng đặt bàn",
        value: overview.totalReservations,
        color: "#FFF2DF",
      },
      {
        icon: "⏳",
        label: "Chờ xác nhận",
        value: overview.pendingReservations,
        color: "#FCE8E6",
      },
    ],
    [overview],
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Pressable
        onPress={() =>
          router.push({
            pathname: "/operations/[kind]",
            params: { kind: "admin" },
          })
        }
      >
        <Text style={{ padding: 14, color: "#166534", fontWeight: "700" }}>
          Quản lý vận hành · Bàn, menu, đơn món, thanh toán ›
        </Text>
      </Pressable>
      {!!loadError && <Text style={{ color: "#B91C1C" }}>{loadError}</Text>}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerText}>
            <Text style={styles.welcome}>ADMINISTRATION</Text>
            <Text style={styles.heading}>
              Xin chào, {user?.fullName || "Quản trị viên"}!
            </Text>
            <Text style={styles.subtitle}>
              Quản lý và theo dõi hoạt động hệ thống.
            </Text>
          </View>

          <Pressable
            style={styles.avatar}
            onPress={() => router.push("/admin/profile")}
          >
            <Text style={styles.avatarText}>👤</Text>
          </Pressable>
        </View>

        <View style={styles.dateBox}>
          <Text style={styles.dateIcon}>📆</Text>
          <Text style={styles.dateText}>Hôm nay: {today}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Tổng quan hệ thống</Text>

        {isLoading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#1B4332" />
            <Text style={styles.loadingText}>Đang tải dữ liệu...</Text>
          </View>
        ) : (
          <View style={styles.statisticsGrid}>
            {statistics.map((item) => (
              <View key={item.label} style={styles.statCard}>
                <View
                  style={[styles.statIconBox, { backgroundColor: item.color }]}
                >
                  <Text style={styles.statIcon}>{item.icon}</Text>
                </View>
                <Text style={styles.statNumber}>{item.value}</Text>
                <Text style={styles.statLabel}>{item.label}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Thống kê chi tiết</Text>

        <View style={styles.detailCard}>
          <DetailRow
            label="Khách hàng"
            value={overview.totalCustomers}
            icon="👤"
          />
          <DetailRow label="Nhân viên" value={overview.totalStaff} icon="🧑‍💼" />
          <DetailRow
            label="Nhà hàng đang hoạt động"
            value={overview.activeRestaurants}
            icon="🏪"
          />
          <DetailRow
            label="Đặt bàn đã xác nhận"
            value={overview.confirmedReservations}
            icon="✅"
          />
          <DetailRow
            label="Đặt bàn hoàn thành"
            value={overview.completedReservations}
            icon="🎉"
            last
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Tiền thu ròng</Text>

        <View style={styles.revenueCard}>
          <Text style={styles.revenueLabel}>
            Tổng giá trị đặt bàn đã hoàn thành
          </Text>
          <Text style={styles.revenueValue}>
            {formatCurrency(overview.totalRevenue)}
          </Text>
          <Text style={styles.revenueNote}>
            Tiền thu đã xác minh trừ khoản hoàn tiền.
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Đặt bàn gần đây</Text>

          <Pressable onPress={() => router.push("/admin/reservations")}>
            <Text style={styles.viewAll}>Xem tất cả ›</Text>
          </Pressable>
        </View>

        {isLoading ? (
          <ActivityIndicator color="#1B4332" />
        ) : recentReservations.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>Chưa có dữ liệu đặt bàn.</Text>
          </View>
        ) : (
          recentReservations.map((item) => (
            <View key={item.id} style={styles.reservationCard}>
              <View style={styles.reservationTop}>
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

              <Text style={styles.reservationInfo}>{item.restaurantName}</Text>

              <Text style={styles.reservationInfo}>
                {item.date} · {item.time} · {item.guests} khách
              </Text>
            </View>
          ))
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quản lý hệ thống</Text>

        <MenuItem
          icon="📅"
          title="Quản lý đặt bàn"
          description="Theo dõi tất cả lượt đặt bàn."
          onPress={() => router.push("/admin/reservations")}
        />

        <MenuItem
          icon="👥"
          title="Quản lý người dùng"
          description="Quản lý khách hàng và nhân viên."
          onPress={() => router.push("/admin/users")}
        />

        <MenuItem
          icon="🍽️"
          title="Quản lý nhà hàng"
          description="Quản lý danh sách nhà hàng."
          onPress={() => router.push("/admin/restaurants")}
        />

        <MenuItem
          icon="📊"
          title="Thống kê và báo cáo"
          description="Theo dõi tình hình hoạt động."
          onPress={() => router.push("/admin/reports")}
        />

        <MenuItem
          icon="👤"
          title="Hồ sơ quản trị viên"
          description="Thông tin tài khoản quản trị."
          onPress={() => router.push("/admin/profile")}
        />
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Restaurant Reservation System</Text>
        <Text style={styles.footerSubtext}>Administration Dashboard</Text>
      </View>
    </ScrollView>
  );
}

function DetailRow({
  label,
  value,
  icon,
  last = false,
}: {
  label: string;
  value: number;
  icon: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.detailRow, last && styles.lastRow]}>
      <Text style={styles.detailIcon}>{icon}</Text>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function MenuItem({
  icon,
  title,
  description,
  onPress,
}: {
  icon: string;
  title: string;
  description: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.menuCard, pressed && styles.pressed]}
      onPress={onPress}
    >
      <Text style={styles.menuIcon}>{icon}</Text>

      <View style={styles.menuContent}>
        <Text style={styles.menuTitle}>{title}</Text>
        <Text style={styles.menuDescription}>{description}</Text>
      </View>

      <Text style={styles.arrow}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAF8F3",
  },
  content: {
    paddingBottom: 25,
  },
  header: {
    backgroundColor: "#1B4332",
    paddingHorizontal: 22,
    paddingTop: 55,
    paddingBottom: 25,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerText: {
    flex: 1,
  },
  welcome: {
    color: "#B7E4C7",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.5,
  },
  heading: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "800",
    marginTop: 9,
  },
  subtitle: {
    color: "#D8E9DE",
    fontSize: 13,
    marginTop: 7,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 12,
  },
  avatarText: {
    fontSize: 23,
  },
  dateBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 20,
  },
  dateIcon: {
    fontSize: 14,
    marginRight: 7,
  },
  dateText: {
    color: "#1B4332",
    fontWeight: "600",
    fontSize: 12,
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 25,
  },
  sectionTitle: {
    color: "#1B4332",
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 15,
  },
  statisticsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  statCard: {
    width: "48%",
    flexGrow: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E9E7DF",
  },
  statIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  statIcon: {
    fontSize: 21,
  },
  statNumber: {
    color: "#1B4332",
    fontSize: 27,
    fontWeight: "800",
    marginTop: 12,
  },
  statLabel: {
    color: "#6B7280",
    fontSize: 12,
    marginTop: 4,
  },
  loadingBox: {
    padding: 30,
    alignItems: "center",
  },
  loadingText: {
    color: "#6B7280",
    marginTop: 10,
  },
  detailCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    paddingHorizontal: 16,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: "#E9E7DF",
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#F0EEE8",
  },
  lastRow: {
    borderBottomWidth: 0,
  },
  detailIcon: {
    fontSize: 18,
    marginRight: 12,
  },
  detailLabel: {
    color: "#6B7280",
    fontSize: 13,
    flex: 1,
  },
  detailValue: {
    color: "#1B4332",
    fontSize: 15,
    fontWeight: "800",
  },
  revenueCard: {
    backgroundColor: "#1B4332",
    borderRadius: 15,
    padding: 20,
  },
  revenueLabel: {
    color: "#D8E9DE",
    fontSize: 13,
  },
  revenueValue: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "800",
    marginTop: 12,
  },
  revenueNote: {
    color: "#B7E4C7",
    fontSize: 11,
    marginTop: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  viewAll: {
    color: "#40916C",
    fontWeight: "700",
    fontSize: 13,
    marginBottom: 15,
  },
  reservationCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E9E7DF",
  },
  reservationTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  reservationId: {
    color: "#1B4332",
    fontWeight: "800",
    fontSize: 13,
  },
  customerName: {
    color: "#333333",
    fontSize: 14,
    fontWeight: "700",
    marginTop: 12,
  },
  reservationInfo: {
    color: "#6B7280",
    fontSize: 12,
    marginTop: 7,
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
  emptyCard: {
    backgroundColor: "#FFFFFF",
    padding: 22,
    borderRadius: 14,
    alignItems: "center",
  },
  emptyText: {
    color: "#6B7280",
  },
  menuCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E9E7DF",
  },
  pressed: {
    opacity: 0.75,
  },
  menuIcon: {
    fontSize: 27,
    marginRight: 14,
  },
  menuContent: {
    flex: 1,
  },
  menuTitle: {
    color: "#1B4332",
    fontSize: 15,
    fontWeight: "700",
  },
  menuDescription: {
    color: "#6B7280",
    fontSize: 12,
    marginTop: 5,
  },
  arrow: {
    fontSize: 26,
    color: "#40916C",
  },
  footer: {
    padding: 25,
    alignItems: "center",
  },
  footerText: {
    color: "#9CA3AF",
    fontSize: 11,
  },
  footerSubtext: {
    color: "#B0B0B0",
    fontSize: 10,
    marginTop: 5,
  },
});
