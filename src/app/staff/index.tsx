import { useMemo } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { getStaffReservations } from "@/services/staff-reservation.service";
import { useRemote } from "@/hooks/use-remote";
import { vietnamDateParts } from "@/services/reservation.service";

export default function StaffDashboard() {
  const router = useRouter();
  const { user } = useAuth();
  const {
    data: staffReservations,
    loading,
    error,
    refresh,
  } = useRemote(getStaffReservations, []);

  const statistics = useMemo(() => {
    return {
      total: staffReservations.length,
      pending: staffReservations.filter((item) => item.status === "pending")
        .length,
      confirmed: staffReservations.filter((item) => item.status === "confirmed")
        .length,
      completed: staffReservations.filter((item) => item.status === "completed")
        .length,
    };
  }, [staffReservations]);

  const todayReservations = staffReservations.filter(
    (item) => item.date === vietnamDateParts(new Date()).date,
  );

  return (
    <ScrollView style={styles.container}>
      {loading && <Text>Đang tải...</Text>}
      {!!error && <Text onPress={refresh}>{error} · Thử lại</Text>}
      <Pressable
        onPress={() =>
          router.push({
            pathname: "/operations/[kind]",
            params: { kind: "staff" },
          })
        }
      >
        <Text style={{ padding: 16, color: "#166534", fontWeight: "700" }}>
          Đơn món · Hóa đơn · Thông báo ›
        </Text>
      </Pressable>
      <View style={styles.header}>
        <View>
          <Text style={styles.welcome}>STAFF MANAGEMENT</Text>
          <Text style={styles.heading}>
            Xin chào, {user?.fullName || "Nhân viên"}!
          </Text>
          <Text style={styles.subtitle}>
            Tổng quan hoạt động đặt bàn nhà hàng
          </Text>
        </View>

        <Pressable
          style={styles.avatar}
          onPress={() => router.push("/staff/profile")}
        >
          <Text style={styles.avatarText}>👤</Text>
        </Pressable>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Tổng quan đặt bàn</Text>

        <View style={styles.statisticsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statIcon}>📋</Text>
            <Text style={styles.statNumber}>{statistics.total}</Text>
            <Text style={styles.statLabel}>Tổng đặt bàn</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statIcon}>⏳</Text>
            <Text style={styles.statNumber}>{statistics.pending}</Text>
            <Text style={styles.statLabel}>Chờ xác nhận</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statIcon}>✅</Text>
            <Text style={styles.statNumber}>{statistics.confirmed}</Text>
            <Text style={styles.statLabel}>Đã xác nhận</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statIcon}>🎉</Text>
            <Text style={styles.statNumber}>{statistics.completed}</Text>
            <Text style={styles.statLabel}>Hoàn thành</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Chức năng quản lý</Text>

        <Pressable
          style={styles.menuCard}
          onPress={() => router.push("/staff/reservations")}
        >
          <Text style={styles.menuIcon}>📅</Text>
          <View style={styles.menuContent}>
            <Text style={styles.menuTitle}>Quản lý đặt bàn</Text>
            <Text style={styles.menuDescription}>
              Xem và quản lý danh sách đặt bàn của khách hàng.
            </Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </Pressable>

        <Pressable
          style={styles.menuCard}
          onPress={() => router.push("/staff/profile")}
        >
          <Text style={styles.menuIcon}>👤</Text>
          <View style={styles.menuContent}>
            <Text style={styles.menuTitle}>Hồ sơ nhân viên</Text>
            <Text style={styles.menuDescription}>
              Xem thông tin tài khoản nhân viên.
            </Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </Pressable>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Đặt bàn hôm nay</Text>
          <Pressable onPress={() => router.push("/staff/reservations")}>
            <Text style={styles.viewAll}>Xem tất cả</Text>
          </Pressable>
        </View>

        {todayReservations.map((item) => (
          <View key={item.id} style={styles.reservationCard}>
            <View style={styles.reservationTop}>
              <Text style={styles.reservationName}>{item.customerName}</Text>
              <Text
                style={[
                  styles.status,
                  item.status === "pending"
                    ? styles.pending
                    : item.status === "confirmed"
                      ? styles.confirmed
                      : styles.completed,
                ]}
              >
                {item.status === "pending"
                  ? "Chờ xác nhận"
                  : item.status === "confirmed"
                    ? "Đã xác nhận"
                    : "Hoàn thành"}
              </Text>
            </View>

            <Text style={styles.reservationInfo}>{item.restaurantName}</Text>
            <Text style={styles.reservationInfo}>
              {item.time} · {item.guests} khách · {item.table}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Restaurant Reservation System</Text>
      </View>
    </ScrollView>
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
    paddingTop: 55,
    paddingBottom: 30,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
  },
  avatarText: {
    fontSize: 23,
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
    padding: 17,
    borderWidth: 1,
    borderColor: "#E9E7DF",
  },
  statIcon: {
    fontSize: 22,
  },
  statNumber: {
    color: "#1B4332",
    fontSize: 27,
    fontWeight: "800",
    marginTop: 9,
  },
  statLabel: {
    color: "#6B7280",
    fontSize: 12,
    marginTop: 4,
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
    gap: 8,
  },
  reservationName: {
    color: "#1B4332",
    fontWeight: "700",
    fontSize: 14,
    flex: 1,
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
  reservationInfo: {
    color: "#6B7280",
    fontSize: 12,
    marginTop: 8,
  },
  footer: {
    padding: 25,
    alignItems: "center",
  },
  footerText: {
    color: "#9CA3AF",
    fontSize: 11,
  },
});
