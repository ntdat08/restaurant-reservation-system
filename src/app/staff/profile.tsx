import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { showAppAlert } from "@/utils/app-alert";

export default function StaffProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
      // Root Navigator sẽ tự chuyển về trang đăng nhập.
    } catch {
      showAppAlert(
        "Lỗi",
        "Không thể đăng xuất. Vui lòng thử lại."
      );
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backButton}>‹ Quay lại</Text>
        </Pressable>

        <View style={styles.avatar}>
          <Text style={styles.avatarText}>👤</Text>
        </View>

        <Text style={styles.name}>
          {user?.fullName || "Nhân viên"}
        </Text>
        <Text style={styles.role}>NHÂN VIÊN NHÀ HÀNG</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Thông tin tài khoản
        </Text>

        <View style={styles.infoCard}>
          <Text style={styles.label}>Họ và tên</Text>
          <Text style={styles.value}>
            {user?.fullName || "Chưa cập nhật"}
          </Text>

          <View style={styles.divider} />

          <Text style={styles.label}>Email</Text>
          <Text style={styles.value}>
            {user?.email || "Chưa cập nhật"}
          </Text>

          <View style={styles.divider} />

          <Text style={styles.label}>Số điện thoại</Text>
          <Text style={styles.value}>
            {user?.phone || "Chưa cập nhật"}
          </Text>

          <View style={styles.divider} />

          <Text style={styles.label}>Vai trò</Text>
          <Text style={styles.value}>Staff</Text>
        </View>

        <Pressable
          style={styles.logoutButton}
          onPress={handleLogout}
        >
          <Text style={styles.logoutText}>Đăng xuất</Text>
        </Pressable>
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
    paddingTop: 45,
    paddingBottom: 30,
    alignItems: "center",
  },
  backButton: {
    color: "#B7E4C7",
    fontSize: 14,
    fontWeight: "600",
    alignSelf: "flex-start",
    width: "100%",
    marginBottom: 20,
  },
  avatar: {
    width: 85,
    height: 85,
    borderRadius: 43,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 42,
  },
  name: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "800",
    marginTop: 15,
  },
  role: {
    color: "#B7E4C7",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.5,
    marginTop: 7,
  },
  section: {
    padding: 20,
  },
  sectionTitle: {
    color: "#1B4332",
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 15,
  },
  infoCard: {
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E9E7DF",
  },
  label: {
    color: "#9CA3AF",
    fontSize: 12,
  },
  value: {
    color: "#1F2937",
    fontSize: 14,
    fontWeight: "600",
    marginTop: 6,
  },
  divider: {
    height: 1,
    backgroundColor: "#F0F0EA",
    marginVertical: 15,
  },
  logoutButton: {
    backgroundColor: "#FEE2E2",
    borderRadius: 12,
    padding: 15,
    alignItems: "center",
    marginTop: 22,
  },
  logoutText: {
    color: "#B91C1C",
    fontSize: 14,
    fontWeight: "700",
  },
});
