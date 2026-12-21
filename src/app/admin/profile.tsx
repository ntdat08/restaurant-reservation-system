import React from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  StatusBar,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";

export default function AdminProfileScreen() {
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    if (typeof window !== "undefined") {
      const confirmed = window.confirm(
        "Bạn có chắc chắn muốn đăng xuất khỏi tài khoản quản trị?"
      );

      if (!confirmed) return;
    } else {
      Alert.alert(
        "Xác nhận đăng xuất",
        "Bạn có chắc chắn muốn đăng xuất?",
        [
          { text: "Hủy", style: "cancel" },
          {
            text: "Đăng xuất",
            style: "destructive",
            onPress: async () => {
              await logout();
              router.replace("/login");
            },
          },
        ]
      );
      return;
    }

    try {
      await logout();
      router.replace("/login");
    } catch (error) {
      console.error("Lỗi đăng xuất:", error);
      Alert.alert("Thông báo", "Không thể đăng xuất. Vui lòng thử lại.");
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.pageTitle}>Hồ sơ quản trị viên</Text>
          <Text style={styles.subtitle}>
            Thông tin tài khoản và quản lý phiên đăng nhập
          </Text>
        </View>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.fullName?.charAt(0)?.toUpperCase() || "A"}
            </Text>
          </View>

          <Text style={styles.fullName}>
            {user?.fullName || "Quản trị viên"}
          </Text>

          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>QUẢN TRỊ VIÊN</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Thông tin tài khoản</Text>

        <View style={styles.infoCard}>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Họ và tên</Text>
            <Text style={styles.infoValue}>
              {user?.fullName || "Chưa cập nhật"}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Email</Text>
            <Text style={styles.infoValue}>
              {user?.email || "Chưa cập nhật"}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Số điện thoại</Text>
            <Text style={styles.infoValue}>
              {user?.phone || "Chưa cập nhật"}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Vai trò</Text>
            <Text style={styles.infoValue}>Admin</Text>
          </View>
        </View>

        <View style={styles.securityCard}>
          <Text style={styles.securityTitle}>Bảo mật tài khoản</Text>
          <Text style={styles.securityDescription}>
            Tài khoản quản trị có quyền truy cập các chức năng quản lý
            người dùng, nhà hàng, đặt bàn và báo cáo hệ thống.
          </Text>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.logoutButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={handleLogout}
        >
          <Text style={styles.logoutButtonText}>Đăng xuất</Text>
        </Pressable>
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
    maxWidth: 900,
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
  profileCard: {
    backgroundColor: "#1B4332",
    borderRadius: 18,
    padding: 28,
    alignItems: "center",
    marginBottom: 25,
  },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: "#D8F3DC",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  avatarText: {
    fontSize: 34,
    fontWeight: "800",
    color: "#1B4332",
  },
  fullName: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "800",
  },
  roleBadge: {
    backgroundColor: "#40916C",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 12,
  },
  roleText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#1F2937",
    marginBottom: 12,
  },
  infoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingHorizontal: 17,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  infoItem: {
    paddingVertical: 15,
    gap: 6,
  },
  infoLabel: {
    color: "#9CA3AF",
    fontSize: 12,
  },
  infoValue: {
    color: "#1F2937",
    fontSize: 15,
    fontWeight: "600",
  },
  divider: {
    height: 1,
    backgroundColor: "#F3F4F6",
  },
  securityCard: {
    backgroundColor: "#E8F5E9",
    padding: 17,
    borderRadius: 12,
    marginTop: 22,
  },
  securityTitle: {
    color: "#1B4332",
    fontSize: 15,
    fontWeight: "700",
  },
  securityDescription: {
    color: "#52796F",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
  },
  logoutButton: {
    backgroundColor: "#DC2626",
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 25,
  },
  logoutButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  buttonPressed: {
    opacity: 0.8,
  },
});