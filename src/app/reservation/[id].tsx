import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
  StatusBar,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";

import { useAuth } from "@/contexts/AuthContext";
import {
  getReservationById,
  updateReservationStatus,
  type Reservation,
  type ReservationStatus,
} from "@/services/reservation.service";

const statusInfo: Record<
  ReservationStatus,
  {
    label: string;
    description: string;
    background: string;
    color: string;
  }
> = {
  confirmed: {
    label: "Đã xác nhận",
    description: "Nhà hàng đã xác nhận yêu cầu đặt bàn của bạn.",
    background: "#D8F3DC",
    color: "#15803D",
  },
  pending: {
    label: "Chờ xác nhận",
    description: "Yêu cầu đặt bàn đang chờ nhà hàng xác nhận.",
    background: "#FFF0C2",
    color: "#B45309",
  },
  completed: {
    label: "Đã hoàn thành",
    description: "Bạn đã hoàn thành lượt đặt bàn này.",
    background: "#DCEBFA",
    color: "#1D4ED8",
  },
  rejected: {
    label: "Từ chối",
    description: "Nhà hàng đã từ chối yêu cầu đặt bàn.",
    background: "#FCE0E0",
    color: "#C62828",
  },
  cancelled: {
    label: "Đã hủy",
    description: "Đặt bàn này đã bị hủy và không còn hiệu lực.",
    background: "#FCE0E0",
    color: "#C62828",
  },
};

function formatDate(value: string) {
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

export default function ReservationDetailScreen() {
  const router = useRouter();

  const { id } = useLocalSearchParams<{ id: string }>();

  const { user } = useAuth();
  const userId = user?._id ?? user?.id;

  const [reservation, setReservation] = useState<Reservation | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);

  // Tải thông tin đặt bàn mỗi khi mở màn hình.
  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadReservation = async () => {
        if (!userId || !id) {
          if (active) {
            setReservation(null);
            setError("Không tìm thấy thông tin đặt bàn.");
            setLoading(false);
          }
          return;
        }

        try {
          setLoading(true);
          setError("");

          const data = await getReservationById(
            userId,
            Array.isArray(id) ? id[0] : id,
          );

          if (active) {
            setReservation(data);
          }
        } catch (err) {
          console.error("Load reservation detail error:", err);

          if (active) {
            setError("Không thể tải thông tin đặt bàn.");
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      };

      void loadReservation();

      return () => {
        active = false;
      };
    }, [userId, id]),
  );

  // Xác định có được phép hủy hay không.
  const canCancel =
    !!reservation &&
    !reservation.checkedInAt &&
    (reservation.status === "pending" || reservation.status === "confirmed") &&
    new Date(`${reservation.date}T${reservation.time}:00+07:00`) > new Date();

  // Thực hiện hủy và lưu trạng thái.
  const performCancel = async () => {
    if (!userId || !reservation || cancelling) {
      return;
    }

    try {
      setCancelling(true);

      const success = await updateReservationStatus(
        userId,
        reservation.id,
        "cancelled",
      );

      if (!success) {
        throw new Error("Không tìm thấy lượt đặt bàn.");
      }

      setReservation((current) =>
        current
          ? {
              ...current,
              status: "cancelled",
            }
          : null,
      );

      if (Platform.OS === "web") {
        window.alert("Hủy đặt bàn thành công!");
      } else {
        Alert.alert(
          "Hủy đặt bàn thành công",
          "Trạng thái đặt bàn đã được cập nhật.",
        );
      }
    } catch (err) {
      console.error("Cancel reservation error:", err);

      if (Platform.OS === "web") {
        window.alert("Không thể hủy đặt bàn. Vui lòng thử lại.");
      } else {
        Alert.alert("Lỗi", "Không thể hủy đặt bàn. Vui lòng thử lại.");
      }
    } finally {
      setCancelling(false);
    }
  };

  // Xác nhận trước khi hủy.
  const handleCancel = () => {
    if (!canCancel || cancelling) {
      return;
    }

    if (Platform.OS === "web") {
      const confirmed = window.confirm(
        "Bạn có chắc chắn muốn hủy lượt đặt bàn này không?",
      );

      if (confirmed) {
        void performCancel();
      }

      return;
    }

    Alert.alert(
      "Xác nhận hủy đặt bàn",
      "Bạn có chắc chắn muốn hủy lượt đặt bàn này không?",
      [
        {
          text: "Không",
          style: "cancel",
        },
        {
          text: "Xác nhận hủy",
          style: "destructive",
          onPress: () => {
            void performCancel();
          },
        },
      ],
    );
  };

  // Trạng thái đang tải.
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1B4332" />
        <Text style={styles.loadingText}>Đang tải thông tin đặt bàn...</Text>
      </View>
    );
  }

  // Không tìm thấy dữ liệu.
  if (!reservation || error) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFoundIcon}>🔍</Text>

        <Text style={styles.notFoundTitle}>
          {error ? "Không thể tải dữ liệu" : "Không tìm thấy đặt bàn"}
        </Text>

        <Text style={styles.notFoundDescription}>
          {error || "Mã đặt bàn không tồn tại hoặc dữ liệu không hợp lệ."}
        </Text>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>Quay lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const status = statusInfo[reservation.status];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backIcon}
            onPress={() => router.back()}
          >
            <Text style={styles.backIconText}>‹</Text>
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Chi tiết đặt bàn</Text>

          <View style={styles.headerSpacer} />
        </View>

        {/* Restaurant image */}
        {reservation.image ? (
          <Image
            source={{ uri: reservation.image }}
            style={styles.restaurantImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Text style={styles.imagePlaceholderIcon}>🍽️</Text>
            <Text style={styles.imagePlaceholderText}>Hình ảnh nhà hàng</Text>
          </View>
        )}

        <View style={styles.content}>
          {/* Restaurant information */}
          <View style={styles.restaurantHeader}>
            <View style={styles.restaurantInfo}>
              <Text style={styles.restaurantName}>
                {reservation.restaurant}
              </Text>

              <Text style={styles.address}>{reservation.address}</Text>
            </View>

            <View
              style={[
                styles.statusBadge,
                { backgroundColor: status.background },
              ]}
            >
              <Text style={[styles.statusText, { color: status.color }]}>
                {status.label}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Reservation information */}
          <Text style={styles.sectionTitle}>Thông tin đặt bàn</Text>

          <InfoRow label="Mã đặt bàn" value={reservation.id} />

          <InfoRow label="Ngày đặt" value={formatDate(reservation.date)} />

          <InfoRow label="Giờ đến" value={reservation.time} />

          <InfoRow
            label="Số lượng khách"
            value={`${reservation.guests} người`}
          />

          <InfoRow label="Số bàn" value={reservation.table} />

          <View style={styles.divider} />

          {/* Note */}
          <Text style={styles.sectionTitle}>Ghi chú</Text>

          <View style={styles.noteBox}>
            <Text style={styles.noteText}>
              {reservation.note?.trim() || "Không có ghi chú"}
            </Text>
          </View>

          <View style={styles.divider} />

          {/* Status information */}
          <Text style={styles.sectionTitle}>Thông tin trạng thái</Text>

          <View
            style={[
              styles.statusDescriptionBox,
              { backgroundColor: status.background },
            ]}
          >
            <Text style={[styles.description, { color: status.color }]}>
              {status.description}
            </Text>
          </View>

          {/* Cancel button */}
          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: "/operations/[kind]",
                params: {
                  kind: "booking",
                  reservation: reservation.id,
                  restaurant: reservation.restaurantId ?? "",
                },
              })
            }
            style={{ paddingVertical: 15 }}
          >
            <Text style={{ color: "#166534", fontWeight: "700" }}>
              Đặt món · Hóa đơn · Thanh toán · Đánh giá ›
            </Text>
          </TouchableOpacity>
          {canCancel && (
            <TouchableOpacity
              style={[styles.cancelButton, cancelling && styles.disabledButton]}
              onPress={handleCancel}
              activeOpacity={0.85}
              disabled={cancelling}
            >
              <Text style={styles.cancelButtonText}>
                {cancelling ? "Đang xử lý..." : "Hủy đặt bàn"}
              </Text>
            </TouchableOpacity>
          )}

          {/* Back button */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            activeOpacity={0.85}
          >
            <Text style={styles.backButtonText}>Quay lại danh sách</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

// Component hiển thị thông tin.
function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>

      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAF8F3",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FAF8F3",
    padding: 24,
  },
  loadingText: {
    fontSize: 13,
    color: "#777777",
    marginTop: 12,
  },
  notFoundIcon: {
    fontSize: 45,
    marginBottom: 15,
  },
  notFoundTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1B4332",
    marginBottom: 8,
  },
  notFoundDescription: {
    fontSize: 13,
    color: "#777777",
    textAlign: "center",
    marginBottom: 20,
  },
  header: {
    height: 60,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  backIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#E9F0E9",
    justifyContent: "center",
    alignItems: "center",
  },
  backIconText: {
    fontSize: 32,
    color: "#1B4332",
    lineHeight: 36,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1B4332",
  },
  headerSpacer: {
    width: 40,
  },
  restaurantImage: {
    width: "100%",
    height: 220,
    backgroundColor: "#E8E8E8",
  },
  imagePlaceholder: {
    width: "100%",
    height: 220,
    backgroundColor: "#E9F0E9",
    justifyContent: "center",
    alignItems: "center",
  },
  imagePlaceholderIcon: {
    fontSize: 50,
  },
  imagePlaceholderText: {
    color: "#777777",
    fontSize: 13,
    marginTop: 8,
  },
  content: {
    padding: 20,
  },
  restaurantHeader: {
    gap: 12,
  },
  restaurantInfo: {
    gap: 6,
  },
  restaurantName: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1B4332",
  },
  address: {
    fontSize: 14,
    color: "#777777",
  },
  statusBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "700",
  },
  divider: {
    height: 1,
    backgroundColor: "#E5E1D8",
    marginVertical: 22,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#1B4332",
    marginBottom: 15,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 11,
    gap: 16,
  },
  infoLabel: {
    fontSize: 14,
    color: "#777777",
  },
  infoValue: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: "#333333",
    textAlign: "right",
  },
  noteBox: {
    backgroundColor: "#F0EEE7",
    padding: 15,
    borderRadius: 12,
  },
  noteText: {
    fontSize: 14,
    color: "#444444",
  },
  statusDescriptionBox: {
    padding: 14,
    borderRadius: 12,
  },
  description: {
    fontSize: 14,
    lineHeight: 22,
  },
  cancelButton: {
    backgroundColor: "#FCE0E0",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 25,
  },
  disabledButton: {
    opacity: 0.6,
  },
  cancelButtonText: {
    color: "#C62828",
    fontWeight: "700",
    fontSize: 15,
  },
  backButton: {
    backgroundColor: "#1B4332",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 15,
    width: "100%",
  },
  backButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 15,
  },
});
