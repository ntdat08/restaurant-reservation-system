
import { showAppAlert } from "@/utils/app-alert";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  ActivityIndicator,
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

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    if (isLoading) return;

    const trimmedEmail = email.trim().toLowerCase();

    // Kiểm tra thông tin trống
    if (!trimmedEmail || !password) {
      showAppAlert("Thông báo", "Vui lòng nhập email và mật khẩu.");
      return;
    }

    // Kiểm tra định dạng email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(trimmedEmail)) {
      showAppAlert("Thông báo", "Email không đúng định dạng.");
      return;
    }

    try {
      setIsLoading(true);

      await login({
        email: trimmedEmail,
        password,
      });

      showAppAlert("Thành công", "Đăng nhập thành công!");

      // Root Navigator sẽ tự điều hướng theo vai trò người dùng.
    } catch (error) {
      showAppAlert(
        "Đăng nhập thất bại",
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
        <View style={styles.logo}>
          <Text style={styles.logoIcon}>🍽️</Text>
        </View>

        <Text style={styles.title}>Welcome Back!</Text>

        <Text style={styles.subtitle}>
          Đăng nhập để tiếp tục khám phá và đặt bàn tại nhà hàng yêu thích.
        </Text>

        <View style={styles.form}>
          <Text style={styles.label}>Email</Text>

          <TextInput
            style={styles.input}
            placeholder="Nhập địa chỉ email"
            placeholderTextColor="#9CA3AF"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={254}
          />

          <Text style={styles.label}>Mật khẩu</Text>

          <View style={styles.passwordContainer}>
            <TextInput
              style={styles.passwordInput}
              placeholder="Nhập mật khẩu"
              placeholderTextColor="#9CA3AF"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
            />

            <Pressable
              onPress={() => setShowPassword(!showPassword)}
            >
              <Text style={styles.showPassword}>
                {showPassword ? "Ẩn" : "Hiện"}
              </Text>
            </Pressable>
          </View>

          <Pressable
            style={styles.forgotButton}
            onPress={() =>
              showAppAlert(
                "Thông báo",
                "Chức năng quên mật khẩu sẽ được phát triển sau."
              )
            }
            disabled={isLoading}
          >
            <Text style={styles.forgotText}>Quên mật khẩu?</Text>
          </Pressable>

          <Pressable
            style={[
              styles.primaryButton,
              isLoading && styles.disabledButton,
            ]}
            onPress={handleLogin}
            disabled={isLoading}
          >
            {isLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator color="#FFFFFF" />
                <Text style={styles.primaryButtonText}>
                  Đang đăng nhập...
                </Text>
              </View>
            ) : (
              <Text style={styles.primaryButtonText}>
                Đăng nhập
              </Text>
            )}
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Bạn chưa có tài khoản?{" "}
          </Text>

          <Pressable
            onPress={() => router.push("/(auth)/register")}
            disabled={isLoading}
          >
            <Text style={styles.linkText}>Đăng ký ngay</Text>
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
    justifyContent: "center",
    paddingHorizontal: 28,
    paddingVertical: 40,
  },
  logo: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: "#E8F0E9",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 28,
  },
  logoIcon: {
    fontSize: 38,
  },
  title: {
    fontSize: 30,
    fontWeight: "800",
    color: "#1B4332",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 22,
    marginTop: 10,
    marginBottom: 32,
  },
  form: {
    width: "100%",
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 9,
    marginTop: 18,
  },
  input: {
    height: 54,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 16,
    backgroundColor: "#FFFFFF",
    color: "#1F2937",
    fontSize: 15,
  },
  passwordContainer: {
    height: 54,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 16,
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
  forgotButton: {
    alignSelf: "flex-end",
    marginTop: 14,
  },
  forgotText: {
    color: "#40916C",
    fontSize: 13,
    fontWeight: "600",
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
    marginTop: 30,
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
