import api from "@/services/api";
import { showAppAlert } from "@/utils/app-alert";
import { getAdminUsers } from "@/services/admin.service";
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

import { AdminUser, AdminUserRole, getAdminRoleLabel } from "@/data/admin-data";

type RoleFilter = "all" | AdminUserRole;
type StatusFilter = "all" | "active" | "inactive";

export default function AdminUsersScreen() {
  const {
    data: adminUsers,
    loading,
    error,
    refresh,
  } = useRemote(getAdminUsers, []);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const filteredUsers = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return adminUsers.filter((user) => {
      const matchesSearch =
        user.fullName.toLowerCase().includes(keyword) ||
        user.email.toLowerCase().includes(keyword) ||
        user.phone.includes(keyword) ||
        user.id.toLowerCase().includes(keyword);

      const matchesRole = roleFilter === "all" || user.role === roleFilter;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && user.isActive) ||
        (statusFilter === "inactive" && !user.isActive);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [adminUsers, search, roleFilter, statusFilter]);

  const getRoleColor = (role: AdminUserRole) => {
    switch (role) {
      case "admin":
        return "#7C3AED";
      case "staff":
        return "#2563EB";
      default:
        return "#0F766E";
    }
  };

  const renderUser = (user: AdminUser) => (
    <View key={user.id} style={styles.userCard}>
      <View style={styles.userHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user.fullName.charAt(0)}</Text>
        </View>

        <View style={styles.userMainInfo}>
          <Text style={styles.userName}>{user.fullName}</Text>
          <Text style={styles.userId}>{user.id}</Text>
        </View>

        <View
          style={[
            styles.statusBadge,
            user.isActive ? styles.activeBadge : styles.inactiveBadge,
          ]}
        >
          <Text
            style={[
              styles.statusText,
              { color: user.isActive ? "#166534" : "#991B1B" },
            ]}
          >
            {user.isActive ? "Hoạt động" : "Đã khóa"}
          </Text>
        </View>
      </View>

      <View style={styles.userDetails}>
        <Text style={styles.detailText}>Email: {user.email}</Text>
        <Text style={styles.detailText}>Điện thoại: {user.phone}</Text>
      </View>

      <View style={styles.userFooter}>
        <View
          style={[
            styles.roleBadge,
            { backgroundColor: `${getRoleColor(user.role)}15` },
          ]}
        >
          <Text style={[styles.roleText, { color: getRoleColor(user.role) }]}>
            {getAdminRoleLabel(user.role)}
          </Text>
        </View>
      </View>
      {user.role !== "admin" && (
        <View style={{ flexDirection: "row", gap: 16, paddingTop: 12 }}>
          <Text
            style={{ color: "#166534" }}
            onPress={async () => {
              try {
                await api.patch("/admin/users/" + user.id, {
                  isActive: !user.isActive,
                });
                refresh();
              } catch (e) {
                showAppAlert("Lỗi", String(e));
              }
            }}
          >
            {user.isActive ? "Khóa" : "Mở khóa"}
          </Text>
          <Text
            style={{ color: "#166534" }}
            onPress={async () => {
              try {
                await api.patch("/admin/users/" + user.id, {
                  role: user.role === "customer" ? "staff" : "customer",
                });
                refresh();
              } catch (e) {
                showAppAlert("Lỗi", String(e));
              }
            }}
          >
            {user.role === "customer" ? "Cấp quyền Staff" : "Chuyển Customer"}
          </Text>
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      {loading && <Text>Đang tải...</Text>}
      {!!error && <Text onPress={refresh}>{error} · Thử lại</Text>}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <Text style={styles.pageTitle}>Quản lý người dùng</Text>
          <Text style={styles.subtitle}>
            Theo dõi và quản lý tài khoản trong hệ thống
          </Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Tổng số người dùng</Text>
          <Text style={styles.summaryNumber}>{adminUsers.length}</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summarySmall}>
              Đang hoạt động: {adminUsers.filter((u) => u.isActive).length}
            </Text>
            <Text style={styles.summarySmall}>
              Đã khóa: {adminUsers.filter((u) => !u.isActive).length}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Tìm kiếm</Text>

        <TextInput
          style={styles.searchInput}
          placeholder="Tên, email, số điện thoại hoặc mã người dùng..."
          placeholderTextColor="#9CA3AF"
          value={search}
          onChangeText={setSearch}
        />

        <Text style={styles.sectionTitle}>Lọc theo vai trò</Text>

        <View style={styles.filterRow}>
          {[
            { label: "Tất cả", value: "all" },
            { label: "Khách hàng", value: "customer" },
            { label: "Nhân viên", value: "staff" },
            { label: "Quản trị", value: "admin" },
          ].map((item) => (
            <Pressable
              key={item.value}
              onPress={() => setRoleFilter(item.value as RoleFilter)}
              style={[
                styles.filterButton,
                roleFilter === item.value && styles.filterButtonActive,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  roleFilter === item.value && styles.filterTextActive,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Trạng thái tài khoản</Text>

        <View style={styles.filterRow}>
          {[
            { label: "Tất cả", value: "all" },
            { label: "Hoạt động", value: "active" },
            { label: "Đã khóa", value: "inactive" },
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
          <Text style={styles.sectionTitle}>Danh sách người dùng</Text>
          <Text style={styles.resultCount}>{filteredUsers.length} kết quả</Text>
        </View>

        {filteredUsers.length > 0 ? (
          filteredUsers.map(renderUser)
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>Không tìm thấy người dùng</Text>
            <Text style={styles.emptyText}>
              Thử thay đổi từ khóa hoặc điều kiện lọc.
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
  summaryCard: {
    backgroundColor: "#1B4332",
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  summaryLabel: {
    color: "#D8F3DC",
    fontSize: 14,
  },
  summaryNumber: {
    color: "#FFFFFF",
    fontSize: 34,
    fontWeight: "800",
    marginTop: 5,
  },
  summaryRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 20,
    marginTop: 12,
  },
  summarySmall: {
    color: "#FFFFFF",
    fontSize: 13,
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
    paddingHorizontal: 13,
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
    fontSize: 13,
    color: "#4B5563",
    fontWeight: "500",
  },
  filterTextActive: {
    color: "#FFFFFF",
  },
  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  resultCount: {
    color: "#6B7280",
    fontSize: 13,
  },
  userCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  userHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#D8F3DC",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  avatarText: {
    color: "#1B4332",
    fontSize: 18,
    fontWeight: "800",
  },
  userMainInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1F2937",
  },
  userId: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 20,
  },
  activeBadge: {
    backgroundColor: "#DCFCE7",
  },
  inactiveBadge: {
    backgroundColor: "#FEE2E2",
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
  },
  userDetails: {
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    marginTop: 14,
    paddingTop: 12,
    gap: 7,
  },
  detailText: {
    fontSize: 13,
    color: "#6B7280",
  },
  userFooter: {
    flexDirection: "row",
    marginTop: 12,
  },
  roleBadge: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
  },
  roleText: {
    fontSize: 12,
    fontWeight: "700",
  },
  emptyContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 28,
    alignItems: "center",
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#374151",
  },
  emptyText: {
    color: "#9CA3AF",
    fontSize: 13,
    marginTop: 7,
    textAlign: "center",
  },
});
