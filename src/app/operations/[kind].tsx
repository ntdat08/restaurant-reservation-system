import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as Linking from "expo-linking";
import api from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { apiError, useRemote } from "@/hooks/use-remote";
import {
  getMenu,
  listRestaurants,
  type RawRestaurant,
  type RawTable,
} from "@/services/catalog.service";
import { getAllPages } from "@/services/staff-reservation.service";
import { showAppAlert } from "@/utils/app-alert";

type Invoice = {
  _id: string;
  reservation: string;
  total: number;
  amountDue: number;
  balanceDue: number;
  mode: "full" | "deposit";
  status: string;
  refundStatus: string;
  voided: boolean;
  currentPayment?: string;
};
type Order = {
  _id: string;
  reservation: string;
  status: string;
  total: number;
  items: {
    menu: string;
    name: string;
    unitPrice: number;
    quantity: number;
    note?: string;
  }[];
};
type Payment = {
  _id: string;
  invoice: string;
  amount: number;
  status: string;
  transactionNo?: string;
  paidAt?: string;
  method: string;
};
type Note = {
  _id: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
};
type Review = {
  _id: string;
  stars: number;
  comment: string;
  visible: boolean;
  customer?: { fullName: string };
};
const currency = (value: number) => value.toLocaleString("vi-VN") + " đ";
const label: Record<string, string> = {
  pending: "Chờ xử lý",
  confirmed: "Đã xác nhận",
  preparing: "Đang chế biến",
  ready: "Sẵn sàng",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
  paid: "Đã thanh toán",
  unpaid: "Chưa thanh toán",
  processing: "Đang xử lý",
  failed: "Thất bại",
  refunded: "Đã hoàn tiền",
  requested: "Đã yêu cầu hoàn tiền",
  review: "Cần đối soát",
  none: "Không có",
};
const stateLabel = (s: string) => label[s] ?? s;
const call = async <T,>(
  path: string,
  key: string,
  params?: Record<string, unknown>,
): Promise<T> => (await api.get(path, { params })).data.data[key];
function Card({ children }: { children: React.ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}
function Button({
  title,
  onPress,
  disabled = false,
  secondary = false,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
}) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        secondary && styles.secondary,
        disabled && { opacity: 0.5 },
      ]}
    >
      <Text style={[styles.buttonText, secondary && { color: "#166534" }]}>
        {title}
      </Text>
    </Pressable>
  );
}
function Field({
  label,
  value,
  onChange,
  numeric = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  numeric?: boolean;
}) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChange}
        keyboardType={numeric ? "numeric" : "default"}
        placeholder={label}
      />
    </View>
  );
}
function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.heading}>{title}</Text>
      {children}
    </View>
  );
}
function Status({
  loading,
  error,
  refresh,
}: {
  loading: boolean;
  error: string;
  refresh: () => void;
}) {
  return (
    <>
      {loading && <ActivityIndicator color="#166534" />}
      {!!error && (
        <Text style={styles.error} onPress={refresh}>
          {error} · Thử lại
        </Text>
      )}
    </>
  );
}
function useAction(refresh: () => void) {
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    try {
      await action();
      refresh();
    } catch (e) {
      showAppAlert("Lỗi", apiError(e));
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}
const loadNotes = () =>
  call<Note[]>("/notifications", "notifications", { limit: 100 });
function Notifications() {
  const d = useRemote(loadNotes, []);
  const { busy, run } = useAction(d.refresh);
  return (
    <Section title="Thông báo">
      <Status {...d} />
      <Button title="Tải lại" secondary onPress={d.refresh} />
      {d.data.map((n) => (
        <Card key={n._id}>
          <Text style={styles.fieldLabel}>
            {n.isRead ? "Đã đọc" : "Chưa đọc"} ·{" "}
            {new Date(n.createdAt).toLocaleString("vi-VN")}
          </Text>
          <Text>{n.message}</Text>
          {!n.isRead && (
            <Button
              disabled={busy}
              secondary
              title="Đánh dấu đã đọc"
              onPress={() =>
                run(() => api.patch("/notifications/" + n._id + "/read"))
              }
            />
          )}
        </Card>
      ))}
      {!d.loading && !d.data.length && !d.error && (
        <Text>Chưa có thông báo.</Text>
      )}
    </Section>
  );
}
function Chat() {
  const [message, setMessage] = useState(""),
    [history, setHistory] = useState<{ question: string; reply: string }[]>([]),
    [restaurant, setRestaurant] = useState("");
  const catalog = useRemote(listRestaurants, []);
  const { busy, run } = useAction(() => {});
  const select = (id: string) => {
    setRestaurant(id);
    setHistory([]);
  };
  return (
    <Section title="Tư vấn AI">
      <Text>Hỏi về nhà hàng, món ăn, giá và cách đặt bàn. Không nhập mật khẩu, OTP hoặc thông tin thẻ. Chatbot chỉ tư vấn, không thay đổi dữ liệu.</Text>
      <Text style={styles.fieldLabel}>Chọn nhà hàng để tư vấn</Text>
      <Status {...catalog} />
      <View style={styles.row}>
        <Button title="Tất cả" secondary={!!restaurant} disabled={busy} onPress={() => select("")} />
        {catalog.data.map((r) => (
          <Button key={r.id} title={r.name} secondary={restaurant !== r.id} disabled={busy} onPress={() => select(r.id)} />
        ))}
      </View>
      {!history.length && (
        <View style={styles.row}>
          {["Nhà hàng có món gì?", "Hướng dẫn đặt bàn", "Thanh toán và hoàn tiền thế nào?"].map((q) => (
            <Button key={q} title={q} secondary disabled={busy} onPress={() => setMessage(q)} />
          ))}
        </View>
      )}
      {history.map((h, i) => (
        <Card key={i}>
          <Text style={styles.fieldLabel}>Bạn: {h.question}</Text>
          <Text>{h.reply}</Text>
        </Card>
      ))}
      {busy && <ActivityIndicator color="#166534" />}
      <Field label="Câu hỏi của bạn" value={message} onChange={setMessage} />
      <Text>{message.length}/2000 ký tự</Text>
      <View style={styles.row}>
        <Button
          title={busy ? "Đang trả lời..." : "Gửi câu hỏi"}
          disabled={busy || !message.trim() || message.length > 2000}
          onPress={() =>
            run(async () => {
              const q = message.trim(), r = await api.post("/chat", {
                message: q,
                ...(restaurant ? { restaurant } : {}),
                history: history.slice(-4),
              });
              setHistory((v) => [...v, { question: q, reply: r.data.data.reply }]);
              setMessage((v) => v.trim() === q ? "" : v);
            })
          }
        />
        <Button title="Hội thoại mới" secondary disabled={busy} onPress={() => { setHistory([]); setMessage(""); }} />
      </View>
    </Section>
  );
}
const loadInvoices = () => getAllPages<Invoice>("/invoices", "invoices");
const loadPayments = () => getAllPages<Payment>("/payments", "payments");
const queryPayment = async (id: string) => {
  const r = await api.post("/payments/" + id + "/query");
  const p = r.data.data.payment as Payment;
  showAppAlert("Kết quả đối soát",
    p.status === "paid" ? "Backend đã xác minh thanh toán." :
    p.status === "failed" ? "VNPAY đã xác nhận giao dịch thất bại. Có thể tạo lượt thanh toán mới nếu hóa đơn còn hiệu lực." :
    p.status === "refunded" ? "Giao dịch đã hoàn tiền." :
    "Chưa có kết quả cuối cùng. Không thanh toán lại khi giao dịch còn đang xử lý.");
  return p;
};
function Transactions({
  admin = false,
  customer = false,
}: {
  admin?: boolean;
  customer?: boolean;
}) {
  const inv = useRemote(loadInvoices, []),
    payments = useRemote(loadPayments, []);
  const refresh = () => {
    inv.refresh();
    payments.refresh();
  };
  const { busy, run } = useAction(refresh);
  return (
    <Section
      title={customer ? "Lịch sử hóa đơn & thanh toán" : "Hóa đơn và giao dịch"}
    >
      <Status {...inv} />
      <Status {...payments} />
      <Button title="Đối chiếu trạng thái" onPress={refresh} secondary />
      {inv.data.map((i) => (
        <Card key={i._id}>
          <Text style={styles.fieldLabel}>Hóa đơn {i._id.slice(-8)}</Text>
          <Text>Đặt bàn: {i.reservation}</Text>
          <Text>
            Tổng: {currency(i.total)} · Trả trước: {currency(i.amountDue)}
          </Text>
          <Text>
            {stateLabel(i.status)} {i.voided ? "· Đã hủy hóa đơn" : ""}
          </Text>
          <Text>Hoàn tiền: {stateLabel(i.refundStatus)}</Text>
          {admin && i.refundStatus === "requested" && i.currentPayment && (
            <Button
              title="Gửi yêu cầu hoàn tiền VNPAY Sandbox"
              disabled={busy}
              onPress={() =>
                run(async () => {
                  const r = await api.post(
                    "/payments/" + i.currentPayment + "/refund",
                  );
                  showAppAlert(
                    "Kết quả",
                    r.data.data.verified
                      ? "Đã xác minh hoàn tiền."
                      : "Cần đối soát, không gửi lại.",
                  );
                })
              }
            />
          )}
        </Card>
      ))}
      {payments.data.map((p) => (
        <Card key={p._id}>
          <Text style={styles.fieldLabel}>Giao dịch {p._id.slice(-8)}</Text>
          <Text>
            {currency(p.amount)} · {p.method.toUpperCase()} ·{" "}
            {stateLabel(p.status)}
          </Text>
          <Text>
            {p.transactionNo
              ? "Mã VNPAY: " + p.transactionNo
              : "Chưa có mã giao dịch"}
          </Text>
          {p.paidAt && (
            <Text>{new Date(p.paidAt).toLocaleString("vi-VN")}</Text>
          )}
          {p.status === "processing" && (
            <Button title="Đối soát trực tiếp VNPAY" secondary disabled={busy}
              onPress={() => run(() => queryPayment(p._id))} />
          )}
        </Card>
      ))}
      {!inv.loading && !inv.data.length && !inv.error && (
        <Text>Chưa có hóa đơn.</Text>
      )}
    </Section>
  );
}
function BookingExtras({
  reservation,
  restaurant,
}: {
  reservation: string;
  restaurant: string;
}) {
  const inv = useRemote(
    useCallback(
      () => call<Invoice[]>("/invoices", "invoices", { reservation }),
      [reservation],
    ),
    [],
  );
  const order = useRemote(
    useCallback(
      () => call<Order[]>("/orders", "orders", { reservation }),
      [reservation],
    ),
    [],
  );
  const menu = useRemote(
    useCallback(
      () => (restaurant ? getMenu(restaurant) : Promise.resolve([])),
      [restaurant],
    ),
    [],
  );
  const [draft, setDraft] = useState<Record<
      string,
      { quantity: number; note: string }
    > | null>(null),
    [stars, setStars] = useState("5"),
    [comment, setComment] = useState(""),
    [checkout, setCheckout] = useState<{ invoiceId: string; paymentId: string; url: string; expiresAt: string } | null>(null);
  const items =
    draft ??
    Object.fromEntries(
      (order.data[0]?.items ?? []).map((i) => [
        i.menu,
        { quantity: i.quantity, note: i.note ?? "" },
      ]),
    );
  const invoice = inv.data[0],
    currentOrder = order.data[0];
  const selected = Object.entries(items)
    .filter(([, i]) => i.quantity > 0)
    .map(([menu, i]) => ({ menu, ...i }));
  const { busy, run } = useAction(() => {
    inv.refresh();
    order.refresh();
  });
  const update = (id: string, quantity: number, note: string) =>
    setDraft((prev) => ({
      ...(prev ?? items),
      [id]: { quantity: Math.min(50, Math.max(0, quantity)), note },
    }));
  return (
    <>
      <Section title="Đặt món trước">
        <Status {...menu} />
        <Status {...order} />
        {invoice ? (
          <Text>Thực đơn đã khóa vì hóa đơn đã được phát hành.</Text>
        ) : (
          <>
            {menu.data
              .filter((m) => m.isAvailable)
              .map((m) => {
                const current = items[m._id] ?? { quantity: 0, note: "" };
                return (
                  <Card key={m._id}>
                    <Text style={styles.fieldLabel}>
                      {m.name} · {currency(m.price)}
                    </Text>
                    <Text>{m.description}</Text>
                    <View style={styles.row}>
                      <Button
                        disabled={busy}
                        title="−"
                        secondary
                        onPress={() =>
                          update(m._id, current.quantity - 1, current.note)
                        }
                      />
                      <Text>{current.quantity}</Text>
                      <Button
                        disabled={busy}
                        title="+"
                        secondary
                        onPress={() =>
                          update(m._id, current.quantity + 1, current.note)
                        }
                      />
                    </View>
                    {current.quantity > 0 && (
                      <Field
                        label="Ghi chú món"
                        value={current.note}
                        onChange={(note) =>
                          update(m._id, current.quantity, note)
                        }
                      />
                    )}
                  </Card>
                );
              })}
            <Button
              disabled={busy || !selected.length}
              title="Lưu đơn đặt món"
              onPress={() =>
                run(async () => {
                  await api.put("/orders/preorder", {
                    reservation,
                    items: selected,
                  });
                  setDraft(null);
                })
              }
            />
          </>
        )}
        {currentOrder && (
          <Card>
            <Text>Đơn món: {stateLabel(currentOrder.status)}</Text>
            {currentOrder.items.map((i) => (
              <Text key={i.menu}>
                {i.quantity} × {i.name} · {currency(i.quantity * i.unitPrice)}
              </Text>
            ))}
            <Text style={styles.fieldLabel}>
              Tổng đơn món: {currency(currentOrder.total)}
            </Text>
          </Card>
        )}
      </Section>
      <Section title="Hóa đơn và thanh toán trước">
        <Status {...inv} />
        <Button title="Tải lại hóa đơn" secondary onPress={inv.refresh} />
        {invoice?.status === "processing" && invoice.currentPayment && (
          <Button title="Kiểm tra trạng thái trực tiếp VNPAY" disabled={busy} secondary
            onPress={() => run(async () => {
              const p = await queryPayment(invoice.currentPayment!);
              if (p.status !== "processing") setCheckout(null);
            })} />
        )}
        {!invoice ? (
          <Button
            disabled={busy}
            title="Phát hành hóa đơn (khóa đơn món)"
            onPress={() => run(() => api.post("/invoices", { reservation }))}
          />
        ) : (
          <Card>
            <Text>Tổng hóa đơn: {currency(invoice.total)}</Text>
            <Text style={styles.fieldLabel}>
              {invoice.mode === "deposit" ? "Đặt cọc" : "Thanh toán toàn bộ"}:{" "}
              {currency(invoice.amountDue)}
            </Text>
            <Text>
              Số tiền còn lại sau trả trước: {currency(invoice.balanceDue)}
            </Text>
            <Text>Trạng thái: {stateLabel(invoice.status)}</Text>
            {invoice.voided && (
              <Text>
                Đã hủy hóa đơn · Hoàn tiền: {stateLabel(invoice.refundStatus)}
              </Text>
            )}
            {!invoice.voided &&
              ["unpaid", "failed", "processing"].includes(invoice.status) && (
                <Button
                  title={invoice.status === "processing" ? "Lấy lại link thanh toán hiện tại" : "Tạo link thanh toán VNPAY Sandbox"}
                  disabled={busy}
                  onPress={() =>
                    run(async () => {
                      const r = await api.post("/payments/checkout", {
                        invoice: invoice._id,
                        returnToWeb: Platform.OS === "web",
                      });
                      const url = r.data.data.checkoutUrl as string;
                      const target = new URL(url);
                      if (target.protocol !== "https:" || target.username || target.password || target.port ||
                          !["sandbox.vnpayment.vn", "sandbox.vnpaytest.vn"].includes(target.hostname) ||
                          target.pathname !== "/paymentv2/vpcpay.html")
                        throw new Error("URL thanh toán không hợp lệ");
                      setCheckout({ invoiceId: invoice._id, paymentId: r.data.data.payment._id, url, expiresAt: r.data.data.payment.expiresAt });
                    })
                  }
                />
              )}
            {!invoice.voided && invoice.status === "processing" && checkout?.invoiceId === invoice._id && checkout.paymentId === invoice.currentPayment && (
              <Button title="Mở trang thanh toán VNPAY (thẻ test)" disabled={busy}
                onPress={() => {
                  if (!(Date.parse(checkout.expiresAt) > Date.now())) {
                    setCheckout(null);
                    showAppAlert("Link hết hạn", "Kiểm tra trạng thái VNPAY trước khi thử thanh toán lại.");
                    return;
                  }
                  // Navigate in the same web tab so VNPAY returns to the current session.
                  if (Platform.OS === "web" && typeof window !== "undefined") {
                    window.location.assign(checkout.url);
                  } else {
                    Linking.openURL(checkout.url).catch(() => showAppAlert("Lỗi", "Không mở được trình duyệt. Hãy thử lại."));
                  }
                }} />
            )}
            <Text>
              Sandbox chỉ dùng thông tin thẻ thử nghiệm. Trên web, ứng dụng sẽ tự mở trang kết quả nếu đã cấu hình địa chỉ Frontend. Nếu chưa quay về tự động, tải lại hóa đơn; khi đang xử lý, chọn Kiểm tra trạng thái trực tiếp VNPAY. Không thanh toán lại khi kết quả chưa rõ.
            </Text>
          </Card>
        )}
      </Section>
      <Section title="Đánh giá dịch vụ">
        <Text>Chỉ đánh giá được sau khi hoàn thành lượt đặt bàn.</Text>
        <Field label="Số sao (1–5)" value={stars} onChange={setStars} numeric />
        <Field label="Nhận xét" value={comment} onChange={setComment} />
        <Button
          disabled={busy}
          title="Gửi đánh giá"
          onPress={() =>
            run(async () => {
              await api.post("/reviews", {
                reservation,
                stars: Number(stars),
                comment,
              });
              setComment("");
              showAppAlert("Thành công", "Đã lưu đánh giá.");
            })
          }
        />
      </Section>
    </>
  );
}
const loadOrders = () => getAllPages<Order>("/orders", "orders");
function Orders() {
  const remote = useRemote(loadOrders, []),
    { busy, run } = useAction(remote.refresh);
  const next: Record<string, string[]> = {
    pending: ["confirmed", "cancelled"],
    confirmed: ["preparing", "cancelled"],
    preparing: ["ready"],
    ready: ["completed"],
  };
  return (
    <Section title="Xử lý đơn món">
      <Status {...remote} />
      <Button title="Tải lại" secondary onPress={remote.refresh} />
      {remote.data.map((o) => (
        <Card key={o._id}>
          <Text style={styles.fieldLabel}>
            Đơn {o._id.slice(-8)} · {stateLabel(o.status)}
          </Text>
          <Text>Lượt đặt: {o.reservation}</Text>
          {o.items.map((i) => (
            <Text key={i.menu}>
              {i.quantity} × {i.name} · {currency(i.unitPrice * i.quantity)}{" "}
              {i.note ? "· " + i.note : ""}
            </Text>
          ))}
          <Text>Tổng {currency(o.total)}</Text>
          <View style={styles.row}>
            {(next[o.status] ?? []).map((status) => (
              <Button
                key={status}
                title={stateLabel(status)}
                secondary
                disabled={busy}
                onPress={() =>
                  run(() =>
                    api.patch("/orders/" + o._id + "/status", { status }),
                  )
                }
              />
            ))}
          </View>
        </Card>
      ))}
      {!remote.loading && !remote.data.length && !remote.error && (
        <Text>Chưa có đơn.</Text>
      )}
    </Section>
  );
}
const loadRestaurants = () =>
  call<RawRestaurant[]>("/admin/restaurants", "restaurants");
type Form = Record<string, string>;
const restaurantDefault = {
  name: "",
  address: "",
  phone: "",
  category: "Khác",
  description: "",
  openingTime: "08:00",
  closingTime: "22:00",
  image: "",
  price: "0",
  bookingFee: "50000",
  depositAmount: "50000",
  paymentMode: "deposit",
};
const tableDefault = {
  tableNumber: "",
  capacity: "4",
  location: "",
  status: "available",
};
const menuDefault = {
  name: "",
  description: "",
  category: "",
  price: "",
  image: "",
  isAvailable: "true",
};
function CatalogAdmin() {
  const rest = useRemote(loadRestaurants, []);
  const [restaurant, setRestaurant] = useState(""),
    [restId, setRestId] = useState(""),
    [tableId, setTableId] = useState(""),
    [menuId, setMenuId] = useState("");
  const [rf, setRf] = useState<Form>(restaurantDefault),
    [tf, setTf] = useState<Form>(tableDefault),
    [mf, setMf] = useState<Form>(menuDefault);
  const tables = useRemote(
    useCallback(
      () =>
        restaurant
          ? call<RawTable[]>("/admin/tables", "tables", { restaurant })
          : Promise.resolve([]),
      [restaurant],
    ),
    [],
  );
  const menu = useRemote(
    useCallback(
      () => (restaurant ? getMenu(restaurant) : Promise.resolve([])),
      [restaurant],
    ),
    [],
  );
  const { busy, run } = useAction(() => {
    rest.refresh();
    tables.refresh();
    menu.refresh();
  });
  const fields = (
    form: Form,
    set: (f: Form) => void,
    labels: Record<string, string>,
  ) =>
    Object.keys(form).map((k) => (
      <Field
        key={k}
        label={labels[k] ?? k}
        value={form[k]}
        onChange={(v) => set({ ...form, [k]: v })}
      />
    ));
  const select = (r: RawRestaurant) => {
    setRestaurant(r._id);
    setRestId(r._id);
    setRf({
      name: r.name,
      address: r.address,
      phone: r.phone,
      category: r.category ?? "Khác",
      description: r.description ?? "",
      openingTime: r.openingTime,
      closingTime: r.closingTime,
      image: r.images?.[0] ?? "",
      price: String(r.price ?? 0),
      bookingFee: String(r.bookingFee ?? 50000),
      depositAmount: String(r.depositAmount ?? 50000),
      paymentMode: r.paymentMode ?? "deposit",
    });
    setTableId("");
    setMenuId("");
    setTf(tableDefault);
    setMf(menuDefault);
  };
  return (
    <>
      <Section title="Nhà hàng">
        <Status {...rest} />
        {rest.data.map((r) => (
          <Card key={r._id}>
            <Text style={styles.fieldLabel}>
              {r.name} · {r.isActive ? "Hoạt động" : "Đã tắt"}
            </Text>
            <Text>{r.address}</Text>
            <View style={styles.row}>
              <Button title="Chọn / sửa" secondary onPress={() => select(r)} />
              <Button
                title={r.isActive ? "Ngừng hoạt động" : "Mở lại"}
                secondary
                disabled={busy}
                onPress={() =>
                  run(() =>
                    api.patch("/restaurants/" + r._id, {
                      isActive: !r.isActive,
                    }),
                  )
                }
              />
            </View>
          </Card>
        ))}
        <Button
          title="Nhà hàng mới"
          secondary
          onPress={() => {
            setRestId("");
            setRf(restaurantDefault);
          }}
        />
        <Card>
          <Text style={styles.fieldLabel}>
            {restId ? "Sửa nhà hàng" : "Thêm nhà hàng"}
          </Text>
          {fields(rf, setRf, {
            name: "Tên",
            address: "Địa chỉ",
            phone: "Điện thoại",
            category: "Danh mục",
            description: "Mô tả",
            openingTime: "Mở cửa HH:mm",
            closingTime: "Đóng cửa HH:mm",
            image: "URL ảnh",
            price: "Giá tham khảo/người (VND)",
            bookingFee: "Phí đặt bàn (VND)",
            depositAmount: "Tiền cọc (VND)",
            paymentMode: "Cách thanh toán: deposit hoặc full",
          })}
          <Button
            title="Lưu nhà hàng"
            disabled={busy}
            onPress={() =>
              run(async () => {
                const data = {
                  name: rf.name,
                  address: rf.address,
                  phone: rf.phone,
                  category: rf.category,
                  description: rf.description,
                  openingTime: rf.openingTime,
                  closingTime: rf.closingTime,
                  images: rf.image ? [rf.image] : [],
                  price: Number(rf.price),
                  bookingFee: Number(rf.bookingFee),
                  depositAmount: Number(rf.depositAmount),
                  paymentMode: rf.paymentMode,
                };
                if (restId) await api.patch("/restaurants/" + restId, data);
                else {
                  const r = await api.post("/restaurants", data);
                  select(r.data.data.restaurant);
                }
              })
            }
          />
        </Card>
      </Section>
      {restaurant && (
        <>
          <Section title="Bàn của nhà hàng đã chọn">
            <Status {...tables} />
            {tables.data.map((t) => (
              <Card key={t._id}>
                <Text>
                  {t.tableNumber} · {t.capacity} khách · {t.location} ·{" "}
                  {t.isActive ? t.status : "Đã tắt"}
                </Text>
                <View style={styles.row}>
                  <Button
                    title="Sửa"
                    secondary
                    onPress={() => {
                      setTableId(t._id);
                      setTf({
                        tableNumber: t.tableNumber,
                        capacity: String(t.capacity),
                        location: t.location ?? "",
                        status: t.status,
                      });
                    }}
                  />
                  <Button
                    title={t.isActive ? "Xóa mềm" : "Mở lại"}
                    secondary
                    disabled={busy}
                    onPress={() =>
                      run(() =>
                        t.isActive
                          ? api.delete("/tables/" + t._id)
                          : api.patch("/tables/" + t._id, { isActive: true }),
                      )
                    }
                  />
                </View>
              </Card>
            ))}
            <Button
              title="Bàn mới"
              secondary
              onPress={() => {
                setTableId("");
                setTf(tableDefault);
              }}
            />
            <Card>
              {fields(tf, setTf, {
                tableNumber: "Mã bàn",
                capacity: "Sức chứa",
                location: "Vị trí",
                status: "available hoặc maintenance",
              })}
              <Button
                title={tableId ? "Cập nhật bàn" : "Thêm bàn"}
                disabled={busy}
                onPress={() =>
                  run(async () => {
                    const d = {
                      tableNumber: tf.tableNumber,
                      capacity: Number(tf.capacity),
                      location: tf.location,
                      status: tf.status,
                    };
                    if (tableId) await api.patch("/tables/" + tableId, d);
                    else await api.post("/tables", { ...d, restaurant });
                    setTableId("");
                    setTf(tableDefault);
                  })
                }
              />
            </Card>
          </Section>
          <Section title="Thực đơn">
            <Status {...menu} />
            {menu.data.map((m) => (
              <Card key={m._id}>
                <Text>
                  {m.name} · {currency(m.price)} ·{" "}
                  {m.isAvailable ? "Còn món" : "Hết món"}
                </Text>
                <View style={styles.row}>
                  <Button
                    title="Sửa"
                    secondary
                    onPress={() => {
                      setMenuId(m._id);
                      setMf({
                        name: m.name,
                        description: m.description ?? "",
                        category: m.category,
                        price: String(m.price),
                        image: m.image ?? "",
                        isAvailable: String(m.isAvailable),
                      });
                    }}
                  />
                  <Button
                    title="Xóa"
                    secondary
                    disabled={busy}
                    onPress={() => run(() => api.delete("/menu/" + m._id))}
                  />
                </View>
              </Card>
            ))}
            <Button
              title="Món mới"
              secondary
              onPress={() => {
                setMenuId("");
                setMf(menuDefault);
              }}
            />
            <Card>
              {fields(mf, setMf, {
                name: "Tên món",
                description: "Mô tả",
                category: "Danh mục",
                price: "Giá VND",
                image: "URL ảnh",
                isAvailable: "Còn món: true / false",
              })}
              <Button
                title={menuId ? "Cập nhật món" : "Thêm món"}
                disabled={busy}
                onPress={() =>
                  run(async () => {
                    if (!["true", "false"].includes(mf.isAvailable))
                      throw new Error("Trạng thái phải là true hoặc false");
                    const d = {
                      name: mf.name,
                      description: mf.description,
                      category: mf.category,
                      price: Number(mf.price),
                      image: mf.image,
                      isAvailable: mf.isAvailable === "true",
                    };
                    if (menuId) await api.patch("/menu/" + menuId, d);
                    else await api.post("/menu", { ...d, restaurant });
                    setMenuId("");
                    setMf(menuDefault);
                  })
                }
              />
            </Card>
          </Section>
        </>
      )}
    </>
  );
}
const loadReviews = () =>
  call<Review[]>("/reviews/manage", "reviews", { limit: 100 });
function ReviewAdmin() {
  const d = useRemote(loadReviews, []),
    { busy, run } = useAction(d.refresh);
  return (
    <Section title="Kiểm duyệt đánh giá">
      <Status {...d} />
      {d.data.map((r) => (
        <Card key={r._id}>
          <Text style={styles.fieldLabel}>
            {r.customer?.fullName ?? "Khách"} · {r.stars}/5 sao
          </Text>
          <Text>{r.comment}</Text>
          <Button
            title={r.visible ? "Ẩn đánh giá" : "Hiện đánh giá"}
            secondary
            disabled={busy}
            onPress={() =>
              run(() => api.patch("/reviews/" + r._id, { visible: !r.visible }))
            }
          />
        </Card>
      ))}
    </Section>
  );
}
export default function Operations() {
  const { kind, reservation, restaurant } = useLocalSearchParams<{
    kind: string;
    reservation?: string;
    restaurant?: string;
  }>();
  const { user } = useAuth();
  const [tab, setTab] = useState("");
  const allowed =
    kind === "admin"
      ? user?.role === "admin"
      : kind === "staff"
        ? user?.role === "staff" || user?.role === "admin"
        : user?.role === "customer";
  const tabs =
    kind === "admin"
      ? ["Danh mục", "Đơn món", "Giao dịch", "Đánh giá", "Thông báo"]
      : kind === "staff"
        ? ["Đơn món", "Giao dịch", "Thông báo"]
        : kind === "booking"
          ? ["Dịch vụ đặt bàn"]
          : ["Thông báo", "Chatbot AI", "Hóa đơn"];
  const active = tabs.includes(tab) ? tab : tabs[0];
  if (!allowed)
    return (
      <View style={styles.card}>
        <Text>Không có quyền truy cập.</Text>
        <Button title="Quay lại" onPress={() => router.back()} />
      </View>
    );
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Text style={styles.back} onPress={() => router.back()}>
        ‹ Quay lại
      </Text>
      <Text style={styles.title}>
        {kind === "booking"
          ? "Dịch vụ đặt bàn"
          : kind === "admin"
            ? "Quản trị vận hành"
            : kind === "staff"
              ? "Vận hành nhà hàng"
              : "Tiện ích khách hàng"}
      </Text>
      <View style={styles.row}>
        {tabs.map((t) => (
          <Button
            key={t}
            title={t}
            secondary={active !== t}
            onPress={() => setTab(t)}
          />
        ))}
      </View>
      {active === "Danh mục" ? (
        <CatalogAdmin />
      ) : active === "Đơn món" ? (
        <Orders />
      ) : active === "Giao dịch" || active === "Hóa đơn" ? (
        <Transactions admin={kind === "admin"} customer={kind === "customer"} />
      ) : active === "Đánh giá" ? (
        <ReviewAdmin />
      ) : active === "Chatbot AI" ? (
        <Chat />
      ) : active === "Dịch vụ đặt bàn" && reservation ? (
        <BookingExtras
          reservation={reservation}
          restaurant={restaurant ?? ""}
        />
      ) : (
        <Notifications />
      )}
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F4F7F5" },
  content: {
    padding: 18,
    paddingBottom: 50,
    gap: 18,
    maxWidth: 900,
    width: "100%",
    alignSelf: "center",
  },
  title: { fontSize: 25, fontWeight: "800", color: "#163D2C" },
  heading: { fontSize: 19, fontWeight: "700", color: "#163D2C", marginTop: 12 },
  card: {
    backgroundColor: "#fff",
    borderColor: "#DBE7DD",
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 8,
  },
  button: {
    backgroundColor: "#166534",
    borderRadius: 8,
    paddingHorizontal: 13,
    paddingVertical: 11,
    alignItems: "center",
  },
  secondary: {
    backgroundColor: "#EAF2EB",
    borderColor: "#D4E6D6",
    borderWidth: 1,
  },
  buttonText: { color: "white", fontWeight: "700" },
  fieldLabel: { fontWeight: "600", color: "#244432" },
  input: {
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: "#D4E0D7",
    borderRadius: 8,
    padding: 12,
    color: "#142A1D",
  },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  back: { color: "#166534", fontWeight: "700", paddingVertical: 8 },
  error: { color: "#B91C1C" },
});
