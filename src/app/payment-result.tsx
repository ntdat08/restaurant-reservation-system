import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { apiError, useRemote } from "@/hooks/use-remote";
import api from "@/services/api";
import { getRoleHome } from "@/utils/role-navigation";

type Payment = {
  _id: string;
  invoice: string;
  amount: number;
  status: string;
  transactionNo?: string;
  paidAt?: string;
};
type Invoice = {
  _id: string;
  reservation: string;
  restaurant: string;
  total: number;
  balanceDue: number;
  currentPayment?: string;
  mode: "deposit" | "full";
  status: string;
  voided: boolean;
  refundStatus: string;
};
const money = (value: number) => value.toLocaleString("vi-VN") + " đ";
const isId = (value: unknown): value is string =>
  typeof value === "string" && /^[a-f0-9]{24}$/i.test(value);

function Button({ title, onPress, secondary, disabled }: {
  title: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={[styles.button, secondary && styles.secondary, disabled && styles.disabled]}>
      <Text style={[styles.buttonText, secondary && styles.secondaryText]}>{title}</Text>
    </Pressable>
  );
}

function ResultCard({ id }: { id: string }) {
  const load = useCallback(async () => {
    // Only authenticated, owner-scoped API reads determine the result.
    const p = (await api.get("/payments/" + id)).data.data.payment as Payment;
    if (!p || p._id !== id || !isId(p.invoice)) throw new Error("Không tìm thấy giao dịch.");
    const invoice = (await api.get("/invoices/" + p.invoice)).data.data.invoice as Invoice;
    if (!invoice || invoice._id !== p.invoice) throw new Error("Không tìm thấy hóa đơn.");
    return { payment: p, invoice };
  }, [id]);
  const remote = useRemote<Awaited<ReturnType<typeof load>> | null>(load, null);
  const { data, error, loading, refresh } = remote;
  const [pollCount, setPollCount] = useState(0);
  const queryLock = useRef(false);
  const [querying, setQuerying] = useState(false);
  const [queryMessage, setQueryMessage] = useState("");
  const p = data?.payment;
  const invoice = data?.invoice;
  const current = !!p && invoice?.currentPayment === p._id;
  const paid = current && p?.status === "paid" && invoice?.status === "paid";
  const refunded = p?.status === "refunded";
  const failed = p?.status === "failed";
  const pending = p?.status === "processing" || (p?.status === "paid" && !paid);
  // Bounded automatic reads of our own API. Never repeatedly call QueryDr.
  useEffect(() => {
    if (!pending || loading || error || querying || pollCount >= 10) return;
    const timer = setTimeout(() => {
      setPollCount((count) => count + 1);
      refresh();
    }, 2000);
    return () => clearTimeout(timer);
  }, [pending, loading, error, querying, refresh, pollCount]);

  const reload = () => {
    setPollCount(0);
    setQueryMessage("");
    refresh();
  };
  const query = async () => {
    if (queryLock.current || p?.status !== "processing") return;
    queryLock.current = true;
    setQuerying(true);
    setQueryMessage("");
    try {
      // Reconciliation uses the existing authenticated, rate-limited, signed QueryDr API.
      const result = (await api.post("/payments/" + id + "/query")).data.data;
      setQueryMessage(result?.resolved
        ? "Đã nhận kết quả đối soát. Đang tải lại hóa đơn."
        : "VNPAY chưa có kết quả cuối cùng. Vui lòng chờ, không thanh toán lại.");
    } catch (e) {
      setQueryMessage(apiError(e));
    } finally {
      setPollCount(0);
      refresh();
      setQuerying(false);
      queryLock.current = false;
    }
  };
  const detail = () => {
    if (isId(invoice?.reservation) && isId(invoice?.restaurant)) {
      router.replace({ pathname: "/operations/[kind]", params: {
        kind: "booking", reservation: invoice.reservation, restaurant: invoice.restaurant,
      } });
    } else {
      router.replace("/(tabs)/reservations");
    }
  };
  const title = error ? "Chưa tải được kết quả" : !p ? "Đang xác minh giao dịch" :
    refunded ? "Giao dịch đã hoàn tiền" : paid ? (invoice?.voided ? "Đã ghi nhận khoản thanh toán" : "Thanh toán thành công!") :
    failed ? "Thanh toán không thành công" : "Đang kiểm tra thanh toán";
  const description = error ? "Chưa thể xác minh từ máy chủ. Vui lòng kiểm tra kết nối và tải lại." :
    refunded ? "Máy chủ đã ghi nhận giao dịch hoàn tiền." :
    paid ? (invoice?.voided ? "Lượt đặt bàn đã bị hủy. Xem chi tiết để kiểm tra quá trình hoàn tiền." :
      invoice?.mode === "deposit" ? "Khoản đặt cọc đã được hệ thống xác minh." : "Khoản thanh toán trước đã được hệ thống xác minh.") :
    failed ? "Máy chủ đã xác minh giao dịch này thất bại. Xem hóa đơn để tiếp tục nếu còn hiệu lực." :
    "Đang chờ kết quả từ VNPAY. Không tạo giao dịch khác khi chưa rõ kết quả.";
  const success = !error && (paid || refunded);
  const failure = !error && failed;
  return (
    <View style={styles.card}>
      <View style={[styles.symbol, success ? styles.good : failure ? styles.bad : styles.wait]}>
        {loading && !p ? <ActivityIndicator size="large" color="#166534"/> :
          <Text style={[styles.symbolText, success ? styles.goodText : failure ? styles.badText : styles.waitText]}>
            {success ? "✓" : failure ? "×" : "…"}
          </Text>}
      </View>
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
      {!!error && <Text style={styles.error}>{error}</Text>}
      {!!p && !error && (
        <>
          <Text style={styles.amount}>{money(p.amount)}</Text>
          <View style={styles.details}>
            <View style={styles.row}><Text style={styles.label}>Phương thức</Text><Text style={styles.value}>VNPAY Sandbox</Text></View>
            <View style={styles.row}><Text style={styles.label}>Khoản thanh toán</Text><Text style={styles.value}>{invoice?.mode === "deposit" ? "Đặt cọc" : "Trả trước toàn bộ"}</Text></View>
            {p.transactionNo && <View style={styles.row}><Text style={styles.label}>Mã VNPAY</Text><Text selectable style={styles.value}>{p.transactionNo}</Text></View>}
            {p.paidAt && <View style={styles.row}><Text style={styles.label}>Thời gian ghi nhận</Text><Text style={styles.value}>{new Date(p.paidAt).toLocaleString("vi-VN")}</Text></View>}
            {paid && invoice && !invoice.voided && <>
              <View style={styles.row}><Text style={styles.label}>Tổng hóa đơn</Text><Text style={styles.value}>{money(invoice.total)}</Text></View>
              <View style={styles.row}><Text style={styles.label}>Còn lại sau trả trước</Text><Text style={styles.value}>{money(invoice.balanceDue)}</Text></View>
            </>}
          </View>
        </>
      )}
      {!!queryMessage && <Text style={styles.description}>{queryMessage}</Text>}
      {pending && !error && pollCount < 10 &&
        <View style={styles.poll}><ActivityIndicator color="#166534" /><Text style={styles.label}>Tự động cập nhật kết quả</Text></View>}
      {p?.status === "processing" && !error &&
        <Button title={querying ? "Đang đối soát..." : "Kiểm tra trực tiếp VNPAY"} secondary disabled={querying || loading} onPress={query} />}
      {(!success || loading) && <Button title="Tải lại kết quả" secondary disabled={loading || querying} onPress={reload} />}
      <Button title="Xem chi tiết đặt bàn" onPress={detail}/>
      <Button title="Danh sách đặt bàn" secondary onPress={() => router.replace("/(tabs)/reservations")}/>
      <Text style={styles.sandbox}>Môi trường thử nghiệm · Không phát sinh thanh toán thật.</Text>
    </View>
  );
}

export default function PaymentResultScreen() {
  const { payment } = useLocalSearchParams<{ payment?: string | string[] }>();
  const { user, isLoading } = useAuth();
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.screenContent}>
      <Text style={styles.brand}>Restaurant Reservation</Text>
      {isLoading ? <ActivityIndicator color="#166534" size="large"/> :
        user?.role === "customer" && isId(payment) ?
          <ResultCard key={(user._id ?? user.id ?? user.email) + ":" + payment} id={payment} /> :
          <View style={styles.card}>
            <Text style={styles.title}>Không thể mở kết quả</Text>
            <Text style={styles.description}>Vui lòng đăng nhập đúng tài khoản khách hàng và mở hóa đơn từ danh sách đặt bàn.</Text>
            <Button title="Quay lại ứng dụng" onPress={() => router.replace(user ? getRoleHome(user.role) : "/(auth)/login")}/>
          </View>}
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F4F7F5" },
  screenContent: { padding: 20, paddingTop: 40, paddingBottom: 40, alignItems: "center", gap: 18 },
  brand: { color: "#163D2C", fontSize: 18, fontWeight: "800" },
  card: { backgroundColor: "#FFFFFF", borderRadius: 20, borderWidth: 1, borderColor: "#DBE7DD", padding: 24, gap: 14, maxWidth: 540, width: "100%" },
  symbol: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center", alignSelf: "center" },
  good: { backgroundColor: "#DDF4E5" }, bad: { backgroundColor: "#FBE6E6" }, wait: { backgroundColor: "#FFF2DB" },
  symbolText: { fontSize: 44, fontWeight: "700" }, goodText: { color: "#166534" }, badText: { color: "#B91C1C" }, waitText: { color: "#94600D" },
  title: { fontSize: 25, fontWeight: "800", color: "#163D2C", textAlign: "center" },
  description: { fontSize: 15, color: "#52635B", lineHeight: 22, textAlign: "center" },
  amount: { fontSize: 32, fontWeight: "800", color: "#163D2C", textAlign: "center" },
  details: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: "#E0E9E2", paddingVertical: 13, gap: 11 },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 },
  label: { fontSize: 14, color: "#52635B" }, value: { fontSize: 14, color: "#213E2F", fontWeight: "600" },
  button: { backgroundColor: "#166534", paddingVertical: 13, paddingHorizontal: 15, borderRadius: 10, alignItems: "center" },
  buttonText: { color: "#fff", fontWeight: "700", textAlign: "center" },
  secondary: { backgroundColor: "#EDF4EE", borderColor: "#D5E5D7", borderWidth: 1 },
  secondaryText: { color: "#166534" }, disabled: { opacity: 0.55 },
  poll: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  error: { color: "#B91C1C", textAlign: "center" },
  sandbox: { fontSize: 12, color: "#687971", textAlign: "center", lineHeight: 18 },
});
