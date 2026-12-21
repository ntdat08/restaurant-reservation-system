import React, { useEffect, useState } from "react";
import { showAppAlert } from "@/utils/app-alert";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  StatusBar,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";

const roleLabels: Record<string, string> = {
  customer: "Khách hàng",
  staff: "Nhân viên",
  admin: "Quản trị viên",
};

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [email, setEmail] = useState(user?.email || "");

  const [editVisible, setEditVisible] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [phoneInput, setPhoneInput] = useState("");

  useEffect(() => {
    setFullName(user?.fullName || "");
    setPhone(user?.phone || "");
    setEmail(user?.email || "");
  }, [user]);

  const role = user?.role || "customer";

  const initials = fullName
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(-2)
    .toUpperCase();

  const openEditModal = () => {
    setNameInput(fullName);
    setPhoneInput(phone);
    setEditVisible(true);
  };

  const handleSaveProfile = () => {
    const trimmedName = nameInput.trim();
    const trimmedPhone = phoneInput.trim();

    if (!trimmedName) {
      Alert.alert("Thông báo", "Vui lòng nhập họ và tên.");
      return;
    }

    if (trimmedName.length < 2) {
      Alert.alert("Thông báo", "Họ và tên phải có ít nhất 2 ký tự.");
      return;
    }

    if (trimmedPhone && !/^\+?[0-9]{9,12}$/.test(trimmedPhone)) {
      Alert.alert(
        "Thông báo",
        "Số điện thoại không hợp lệ. Vui lòng nhập từ 9 đến 12 chữ số."
      );
      return;
    }

    setFullName(trimmedName);
    setPhone(trimmedPhone);
    setEditVisible(false);

    Alert.alert(
      "Thành công",
      "Thông tin cá nhân đã được cập nhật trên giao diện."
    );
  };

  const handleLogout = async () => {
  const performLogout = async () => {
    try {
      await logout();
      router.replace("/(auth)/login");
    } catch {
      showAppAlert(
        "Lỗi",
        "Không thể đăng xuất. Vui lòng thử lại."
      );
    }
  };

  if (Platform.OS === "web") {
    const confirmed = window.confirm(
      "Bạn có chắc chắn muốn đăng xuất khỏi tài khoản?"
    );

    if (confirmed) {
      await performLogout();
    }

    return;
  }

  Alert.alert(
    "Đăng xuất",
    "Bạn có chắc chắn muốn đăng xuất khỏi tài khoản?",
    [
      {
        text: "Hủy",
        style: "cancel",
      },
      {
        text: "Đăng xuất",
        style: "destructive",
        onPress: performLogout,
      },
    ]
  );
};
  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Tài khoản</Text>
          <Text style={styles.headerSubtitle}>
            Quản lý thông tin cá nhân của bạn
          </Text>
        </View>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {initials || "U"}
            </Text>
          </View>

          <Text style={styles.fullName}>
            {fullName || "Người dùng"}
          </Text>

          <Text style={styles.email}>{email || "Chưa có email"}</Text>

          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>
              {roleLabels[role] || "Người dùng"}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.editButton}
            onPress={openEditModal}
            activeOpacity={0.8}
          >
            <Text style={styles.editButtonText}>
              Chỉnh sửa thông tin
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Thông tin cá nhân</Text>

        <View style={styles.infoCard}>
          <InfoRow
            icon="✉"
            label="Email"
            value={email || "Chưa cập nhật"}
          />

          <View style={styles.divider} />

          <InfoRow
            icon="☎"
            label="Số điện thoại"
            value={phone || "Chưa cập nhật"}
          />
        </View>

        <Text style={styles.sectionTitle}>Tài khoản</Text>

        <View style={styles.menuCard}>
          <MenuRow
            icon="▤"
            title="Lịch sử đặt bàn"
            onPress={() => router.push("/reservations")}
          />

          <View style={styles.divider} />

          <MenuRow
            icon="◆"
            title="Bảo mật tài khoản"
            onPress={() =>
              Alert.alert(
                "Thông báo",
                "Chức năng bảo mật sẽ được phát triển trong giai đoạn tiếp theo."
              )
            }
          />
        </View>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          activeOpacity={0.8}
        >
          <Text style={styles.logoutText}>Đăng xuất</Text>
        </TouchableOpacity>

        <Text style={styles.version}>
          Restaurant Reservation System · Version 1.0.0
        </Text>
      </ScrollView>

      <Modal
        visible={editVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Chỉnh sửa thông tin
            </Text>

            <Text style={styles.inputLabel}>Họ và tên</Text>

            <TextInput
              style={styles.input}
              value={nameInput}
              onChangeText={setNameInput}
              placeholder="Nhập họ và tên"
              maxLength={60}
              autoCapitalize="words"
            />

            <Text style={styles.inputLabel}>Email</Text>

            <TextInput
              style={[styles.input, styles.disabledInput]}
              value={email}
              editable={false}
            />

            <Text style={styles.inputLabel}>Số điện thoại</Text>

            <TextInput
              style={styles.input}
              value={phoneInput}
              onChangeText={setPhoneInput}
              placeholder="Nhập số điện thoại"
              keyboardType="phone-pad"
              maxLength={13}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setEditVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Hủy</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSaveProfile}
              >
                <Text style={styles.saveButtonText}>Lưu thay đổi</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.rowIcon}>{icon}</Text>

      <View style={styles.infoContent}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowValue}>{value}</Text>
      </View>
    </View>
  );
}

function MenuRow({
  icon,
  title,
  onPress,
}: {
  icon: string;
  title: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={styles.menuRow}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={styles.rowIcon}>{icon}</Text>
      <Text style={styles.menuTitle}>{title}</Text>
      <Text style={styles.arrow}>›</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAF8F3",
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginTop: 12,
    marginBottom: 25,
  },
  headerTitle: {
    fontSize: 27,
    fontWeight: "700",
    color: "#1B4332",
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#777",
    marginTop: 6,
  },
  profileCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 25,
    alignItems: "center",
    marginBottom: 28,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "#D8F3DC",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },
  avatarText: {
    fontSize: 30,
    fontWeight: "700",
    color: "#1B4332",
  },
  fullName: {
    fontSize: 21,
    fontWeight: "700",
    color: "#1B4332",
  },
  email: {
    fontSize: 14,
    color: "#888",
    marginTop: 6,
  },
  roleBadge: {
    backgroundColor: "#E9F5EC",
    paddingHorizontal: 15,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 13,
  },
  roleText: {
    color: "#2D6A4F",
    fontSize: 13,
    fontWeight: "600",
  },
  editButton: {
    backgroundColor: "#1B4332",
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 10,
    marginTop: 18,
  },
  editButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#1B4332",
    marginBottom: 13,
  },
  infoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    paddingHorizontal: 16,
    marginBottom: 27,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
  },
  rowIcon: {
    fontSize: 20,
    width: 38,
    color: "#2D6A4F",
  },
  infoContent: {
    flex: 1,
  },
  rowLabel: {
    fontSize: 12,
    color: "#999",
    marginBottom: 5,
  },
  rowValue: {
    fontSize: 15,
    fontWeight: "600",
    color: "#333",
  },
  divider: {
    height: 1,
    backgroundColor: "#F0EEE7",
  },
  menuCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    paddingHorizontal: 16,
    marginBottom: 25,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 17,
  },
  menuTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
  },
  arrow: {
    fontSize: 25,
    color: "#999",
  },
  logoutButton: {
    backgroundColor: "#FCE8E8",
    padding: 16,
    borderRadius: 13,
    alignItems: "center",
  },
  logoutText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#C62828",
  },
  version: {
    textAlign: "center",
    fontSize: 11,
    color: "#AAA",
    marginTop: 22,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 22,
  },
  modalTitle: {
    fontSize: 21,
    fontWeight: "700",
    color: "#1B4332",
    marginBottom: 22,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#444",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#DDD",
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 12,
    fontSize: 15,
    color: "#333",
    marginBottom: 17,
  },
  disabledInput: {
    backgroundColor: "#F2F2F2",
    color: "#888",
  },
  modalButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 5,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: "#F0F0F0",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  cancelButtonText: {
    color: "#555",
    fontWeight: "600",
  },
  saveButton: {
    flex: 1,
    backgroundColor: "#1B4332",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
});
