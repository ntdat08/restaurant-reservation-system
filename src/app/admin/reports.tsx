import React, { useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
} from "react-native";

import {
  adminReservations,
  adminRestaurants,
  adminUsers,
} from "@/data/admin-data";

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(amount);

export default function AdminReportsScreen() {
  const report = useMemo(() => {
    const completed = adminReservations.filter(
      (item) => item.status === "completed"
    );

    const pending = adminReservations.filter(
      (item) => item.status === "pending"
    );

    const confirmed = adminReservations.filter(
      (item) => item.status === "confirmed"
    );

    const cancelled = adminReservations.filter(
      (item) => item.status === "cancelled"
    );

    const revenue = completed.reduce(
      (total, item) => total + item.totalAmount,
      0
    );

    const totalReservations = adminReservations.length;

    return {
      completedCount: completed.length,
      pendingCount: pending.length,
      confirmedCount: confirmed.length,
      cancelledCount: cancelled.length,
      revenue,
      totalReservations,
      averageRevenue:
        completed.length > 0 ? revenue / completed.length : 0,
      completionRate:
        totalReservations > 0
          ? (completed.length / totalReservations) * 100
          : 0,
    };
  }, []);

  const maxRestaurantBookings = Math.max(
    ...adminRestaurants.map(
      (restaurant) =>
        adminReservations.filter(
          (reservation) =>
            reservation.restaurantName === restaurant.name
        ).length
    ),
    1
  );

  const restaurantStats = adminRestaurants.map((restaurant) => ({
    name: restaurant.name,
    count: adminReservations.filter(
      (reservation) =>
        reservation.restaurantName === restaurant.name
    ).length,
  }));

  const statusItems = [
    {
      label: "Chờ xác nhận",
      count: report.pendingCount,
      color: "#D97706",
    },
    {
      label: "Đã xác nhận",
      count: report.confirmedCount,
      color: "#2563EB",
    },
    {
      label: "Hoàn thành",
      count: report.completedCount,
      color: "#16A34A",
    },
    {
      label: "Đã hủy",
      count: report.cancelledCount,
      color: "#DC2626",
    },
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <Text style={styles.pageTitle}>
            Báo cáo và thống kê
          </Text>
          <Text style={styles.subtitle}>
            Tổng quan hoạt động của hệ thống nhà hàng
          </Text>
        </View>

        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            Lưu ý: Đây là số liệu mẫu phục vụ giao diện Frontend.
            Doanh thu được tính từ các đơn đặt bàn đã hoàn thành.
          </Text>
        </View>

        <Text style={styles.sectionTitle}>
          Tổng quan hệ thống
        </Text>

        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Người dùng</Text>
            <Text style={styles.statValue}>
              {adminUsers.length}
            </Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Nhà hàng</Text>
            <Text style={styles.statValue}>
              {adminRestaurants.length}
            </Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Đặt bàn</Text>
            <Text style={styles.statValue}>
              {report.totalReservations}
            </Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Hoàn thành</Text>
            <Text style={[styles.statValue, { color: "#16A34A" }]}>
              {report.completedCount}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>
          Thống kê doanh thu
        </Text>

        <View style={styles.revenueCard}>
          <Text style={styles.revenueLabel}>
            Tổng doanh thu mẫu
          </Text>
          <Text style={styles.revenueValue}>
            {formatCurrency(report.revenue)}
          </Text>

          <View style={styles.revenueDivider} />

          <Text style={styles.revenueLabel}>
            Doanh thu trung bình mỗi đơn hoàn thành
          </Text>
          <Text style={styles.averageValue}>
            {formatCurrency(report.averageRevenue)}
          </Text>
        </View>

        <Text style={styles.sectionTitle}>
          Trạng thái đặt bàn
        </Text>

        <View style={styles.chartCard}>
          {statusItems.map((item) => {
            const percentage =
              report.totalReservations > 0
                ? (item.count / report.totalReservations) * 100
                : 0;

            return (
              <View key={item.label} style={styles.statusItem}>
                <View style={styles.statusHeader}>
                  <Text style={styles.statusLabel}>
                    {item.label}
                  </Text>
                  <Text style={styles.statusCount}>
                    {item.count} đơn ({percentage.toFixed(0)}%)
                  </Text>
                </View>

                <View style={styles.progressBackground}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${percentage}%`,
                        backgroundColor: item.color,
                      },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>

        <Text style={styles.sectionTitle}>
          Đặt bàn theo nhà hàng
        </Text>

        <View style={styles.chartCard}>
          {restaurantStats.map((item) => {
            const percentage =
              (item.count / maxRestaurantBookings) * 100;

            return (
              <View key={item.name} style={styles.restaurantItem}>
                <View style={styles.restaurantHeader}>
                  <Text style={styles.restaurantName}>
                    {item.name}
                  </Text>
                  <Text style={styles.restaurantCount}>
                    {item.count} đơn
                  </Text>
                </View>

                <View style={styles.progressBackground}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${percentage}%`,
                        backgroundColor: "#40916C",
                      },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>

        <Text style={styles.sectionTitle}>
          Tỷ lệ hoàn thành đặt bàn
        </Text>

        <View style={styles.completionCard}>
          <Text style={styles.completionValue}>
            {report.completionRate.toFixed(1)}%
          </Text>
          <Text style={styles.completionDescription}>
            Tỷ lệ đơn đặt bàn đã hoàn thành trên tổng số đơn.
          </Text>
        </View>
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
    marginBottom: 20,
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
  notice: {
    backgroundColor: "#FEF3C7",
    padding: 14,
    borderRadius: 10,
    marginBottom: 22,
  },
  noticeText: {
    color: "#92400E",
    fontSize: 13,
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#1F2937",
    marginBottom: 13,
    marginTop: 10,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 18,
  },
  statCard: {
    flex: 1,
    minWidth: 140,
    backgroundColor: "#FFFFFF",
    padding: 17,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  statLabel: {
    color: "#6B7280",
    fontSize: 13,
  },
  statValue: {
    color: "#1B4332",
    fontSize: 27,
    fontWeight: "800",
    marginTop: 8,
  },
  revenueCard: {
    backgroundColor: "#1B4332",
    padding: 20,
    borderRadius: 15,
    marginBottom: 18,
  },
  revenueLabel: {
    color: "#D8F3DC",
    fontSize: 13,
  },
  revenueValue: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "800",
    marginTop: 8,
  },
  revenueDivider: {
    height: 1,
    backgroundColor: "#52796F",
    marginVertical: 17,
  },
  averageValue: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "700",
    marginTop: 7,
  },
  chartCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 17,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    marginBottom: 18,
  },
  statusItem: {
    marginBottom: 17,
  },
  statusHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 9,
    gap: 8,
  },
  statusLabel: {
    color: "#374151",
    fontSize: 13,
    fontWeight: "600",
  },
  statusCount: {
    color: "#6B7280",
    fontSize: 12,
  },
  progressBackground: {
    height: 10,
    backgroundColor: "#E5E7EB",
    borderRadius: 10,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 10,
  },
  restaurantItem: {
    marginBottom: 18,
  },
  restaurantHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 9,
  },
  restaurantName: {
    color: "#374151",
    fontSize: 13,
    fontWeight: "600",
    flex: 1,
  },
  restaurantCount: {
    color: "#6B7280",
    fontSize: 12,
  },
  completionCard: {
    backgroundColor: "#FFFFFF",
    padding: 22,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  completionValue: {
    color: "#16A34A",
    fontSize: 36,
    fontWeight: "800",
  },
  completionDescription: {
    color: "#6B7280",
    fontSize: 13,
    textAlign: "center",
    marginTop: 8,
  },
});
