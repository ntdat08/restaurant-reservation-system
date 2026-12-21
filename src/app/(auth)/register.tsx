import { showAppAlert } from "@/utils/app-alert";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";

export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleRegister = async () => {
    // Không cho phép gửi nhiều lần
    if (isLoading) return;

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();

    // Kiểm tra thông tin trống
    if (
      !trimmedName ||
      !trimmedEmail ||
      !trimmedPhone ||
      !password ||
      !confirmPassword
    ) {
      showAppAlert("Thông báo", "Vui lòng nhập đầy đủ thông tin.");
      return;
    }

    // Kiểm tra họ tên
    if (trimmedName.length < 2) {
      showAppAlert("Thông báo", "Họ và tên phải có ít nhất 2 ký tự.");
      return;
    }

    // Kiểm tra email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(trimmedEmail)) {
      showAppAlert("Thông báo", "Email không đúng định dạng.");
      return;
    }

    // Kiểm tra số điện thoại
    const phoneRegex = /^\+?[0-9]{9,12}$/;

    if (!phoneRegex.test(trimmedPhone)) {
      showAppAlert(
        "Thông báo",
        "Số điện thoại phải có từ 9 đến 12 chữ số."
      );
      return;
    }

    // Kiểm tra mật khẩu
    if (password.length < 8) {
      showAppAlert("Thông báo", "Mật khẩu phải có ít nhất 8 ký tự.");
      return;
    }

    // Kiểm tra xác nhận mật khẩu
    if (password !== confirmPassword) {
      showAppAlert("Thông báo", "Mật khẩu xác nhận không khớp.");
      return;
    }

    try {
      setIsLoading(true);

      await register({
        fullName: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        password,
      });

      showAppAlert(
        "Thành công",
        "Đăng ký tài khoản thành công. Vui lòng đăng nhập."
      );

      router.replace("/(auth)/login");
    } catch (error) {
      showAppAlert(
        "Đăng ký thất bại",
        error instanceof Error
          ? error.message
          : "Đã xảy ra lỗi. Vui lòng thử lại."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backText}>‹  Quay lại</Text>
        </Pressable>

        <View style={styles.logo}>
          <Text style={styles.logoIcon}>🍽️</Text>
        </View>

        <Text style={styles.title}>Create Account</Text>

        <Text style={styles.subtitle}>
          Tạo tài khoản để trải nghiệm dịch vụ đặt bàn dễ dàng hơn.
        </Text>

        <Text style={styles.label}>Họ và tên</Text>
        <TextInput
          style={styles.input}
          placeholder="Nguyễn Văn A"
          placeholderTextColor="#9CA3AF"
          value={fullName}
          onChangeText={setFullName}
          autoCapitalize="words"
          maxLength={100}
        />

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          placeholder="example@email.com"
          placeholderTextColor="#9CA3AF"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={254}
        />

        <Text style={styles.label}>Số điện thoại</Text>
        <TextInput
          style={styles.input}
          placeholder="Nhập số điện thoại"
          placeholderTextColor="#9CA3AF"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          maxLength={13}
        />

        <Text style={styles.label}>Mật khẩu</Text>
        <View style={styles.passwordContainer}>
          <TextInput
            style={styles.passwordInput}
            placeholder="Ít nhất 8 ký tự"
            placeholderTextColor="#9CA3AF"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
          />

          <Pressable onPress={() => setShowPassword(!showPassword)}>
            <Text style={styles.showPassword}>
              {showPassword ? "Ẩn" : "Hiện"}
            </Text>
          </Pressable>
        </View>

        <Text style={styles.label}>Xác nhận mật khẩu</Text>
        <TextInput
          style={styles.input}
          placeholder="Nhập lại mật khẩu"
          placeholderTextColor="#9CA3AF"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
        />

        <Pressable
          style={[
            styles.primaryButton,
            isLoading && styles.disabledButton,
          ]}
          onPress={handleRegister}
          disabled={isLoading}
        >
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>Đang đăng ký...</Text>
            </View>
          ) : (
            <Text style={styles.primaryButtonText}>Tạo tài khoản</Text>
          )}
        </Pressable>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Đã có tài khoản? </Text>

          <Pressable
            onPress={() => router.replace("/(auth)/login")}
            disabled={isLoading}
          >
            <Text style={styles.linkText}>Đăng nhập</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAF8F3",
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingVertical: 30,
  },
  backText: {
    color: "#1B4332",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 20,
  },
  logo: {
    width: 66,
    height: 66,
    borderRadius: 22,
    backgroundColor: "#E8F0E9",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 20,
  },
  logoIcon: {
    fontSize: 34,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#1B4332",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 8,
    marginTop: 14,
  },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 15,
    backgroundColor: "#FFFFFF",
    color: "#1F2937",
    fontSize: 15,
  },
  passwordContainer: {
    height: 52,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 15,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
  },
  passwordInput: {
    flex: 1,
    color: "#1F2937",
    fontSize: 15,
  },
  showPassword: {
    color: "#40916C",
    fontWeight: "600",
    padding: 6,
  },
  primaryButton: {
    height: 54,
    backgroundColor: "#1B4332",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 28,
  },
  disabledButton: {
    opacity: 0.7,
  },
  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 25,
    marginBottom: 10,
  },
  footerText: {
    color: "#6B7280",
    fontSize: 14,
  },
  linkText: {
    color: "#1B4332",
    fontSize: 14,
    fontWeight: "700",
  },
});
