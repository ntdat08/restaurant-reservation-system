import { showAppAlert } from "@/utils/app-alert";
import { apiError } from "@/hooks/use-remote";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";

import {
  getStaffReservationById,
  updateStaffReservationStatus,
  checkInReservation,
} from "@/services/staff-reservation.service";

import {
  StaffReservation,
  StaffReservationStatus,
  getStatusLabel,
} from "@/data/staff-reservations";

export default function StaffReservationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [reservation, setReservation] = useState<StaffReservation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    let isActive = true;

    const loadReservation = async () => {
      try {
        setIsLoading(true);
        const result = await getStaffReservationById(id);

        if (isActive) {
          setReservation(result ?? null);
        }
      } catch (error) {
        console.error("Lỗi tải chi tiết đặt bàn:", error);
      } finally {
        if (isActive) setIsLoading(false);
      }
    };

    if (id) loadReservation();

    return () => {
      isActive = false;
    };
  }, [id]);

  const handleUpdateStatus = (status: StaffReservationStatus) => {
    if (!reservation || isUpdating) return;

    const actionText =
      status === "confirmed"
        ? "xác nhận"
        : status === "cancelled" || status === "rejected"
          ? "từ chối/hủy"
          : "hoàn thành";

    const message = `Bạn có chắc chắn muốn ${actionText} đặt bàn ${reservation.id}?`;

    const performUpdate = async () => {
      try {
        setIsUpdating(true);

        setReservation(
          await updateStaffReservationStatus(reservation.id, status),
        );

        const successMessage = "Cập nhật trạng thái đặt bàn thành công.";

        if (Platform.OS === "web") {
          window.alert(successMessage);
        } else {
          Alert.alert("Thành công", successMessage);
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error
            ? error.message
            : "Không thể cập nhật trạng thái đặt bàn.";

        if (Platform.OS === "web") {
          window.alert(errorMessage);
        } else {
          Alert.alert("Lỗi", errorMessage);
        }
      } finally {
        setIsUpdating(false);
      }
    };

    if (Platform.OS === "web") {
      if (window.confirm(message)) performUpdate();
    } else {
      Alert.alert("Xác nhận", message, [
        { text: "Quay lại", style: "cancel" },
        { text: "Đồng ý", onPress: performUpdate },
      ]);
    }
  };

  const renderAction = (
    label: string,
    status: StaffReservationStatus,
    color: string,
  ) => (
    <TouchableOpacity
      style={[styles.actionButton, { backgroundColor: color }]}
      onPress={() => handleUpdateStatus(status)}
      disabled={isUpdating}
    >
      <Text style={styles.actionText}>{label}</Text>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1B4332" />
        <Text style={styles.loadingText}>Đang tải thông tin...</Text>
      </View>
    );
  }

  if (!reservation) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyTitle}>Không tìm thấy đặt bàn</Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>Quay lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity style={styles.backLink} onPress={() => router.back()}>
        <Text style={styles.backLinkText}>‹ Quay lại danh sách</Text>
      </TouchableOpacity>

      <Text style={styles.heading}>Chi tiết đặt bàn</Text>
      <Text style={styles.bookingId}>Mã đặt bàn: {reservation.id}</Text>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Trạng thái đặt bàn</Text>
          <View
            style={[
              styles.statusBadge,
              reservation.status === "pending" && styles.pending,
              reservation.status === "confirmed" && styles.confirmed,
              reservation.status === "completed" && styles.completed,
              reservation.status === "cancelled" && styles.cancelled,
            ]}
          >
            <Text style={styles.statusText}>
              {getStatusLabel(reservation.status)}
            </Text>
          </View>
        </View>

        <Text style={styles.restaurantName}>{reservation.restaurantName}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Thông tin khách hàng</Text>
        <InfoRow label="Họ và tên" value={reservation.customerName} />
        <InfoRow label="Số điện thoại" value={reservation.phone} />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Thông tin đặt bàn</Text>
        <InfoRow label="Ngày đặt" value={reservation.date} />
        <InfoRow label="Giờ đặt" value={reservation.time} />
        <InfoRow label="Số lượng khách" value={`${reservation.guests} người`} />
        <InfoRow label="Vị trí bàn" value={reservation.table} />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Xử lý đặt bàn</Text>

        {isUpdating ? (
          <ActivityIndicator color="#1B4332" />
        ) : (
          <>
            {reservation.status === "pending" && (
              <>
                {renderAction("Xác nhận đặt bàn", "confirmed", "#2D9C68")}
                {renderAction("Từ chối đặt bàn", "rejected", "#D9534F")}
              </>
            )}

            {reservation.status === "confirmed" && (
              <>
                {!reservation.checkedInAt ? (
                  <TouchableOpacity
                    style={[
                      styles.actionButton,
                      { backgroundColor: "#2563EB" },
                    ]}
                    onPress={async () => {
                      try {
                        setIsUpdating(true);
                        setReservation(
                          await checkInReservation(reservation.id),
                        );
                      } catch (e) {
                        showAppAlert("Lỗi", apiError(e));
                      } finally {
                        setIsUpdating(false);
                      }
                    }}
                  >
                    <Text style={styles.actionText}>Check-in</Text>
                  </TouchableOpacity>
                ) : (
                  renderAction("Đánh dấu hoàn thành", "completed", "#2D9C68")
                )}
                {!reservation.checkedInAt &&
                  renderAction("Hủy đặt bàn", "cancelled", "#D9534F")}
              </>
            )}

            {reservation.status === "completed" && (
              <Text style={styles.terminalText}>
                Đặt bàn này đã hoàn thành.
              </Text>
            )}

            {(reservation.status === "cancelled" ||
              reservation.status === "rejected") && (
              <Text style={styles.terminalText}>Đặt bàn này đã bị hủy.</Text>
            )}
          </>
        )}
      </View>
    </ScrollView>
  );
}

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
  content: {
    padding: 20,
    paddingBottom: 40,
    maxWidth: 850,
    width: "100%",
    alignSelf: "center",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FAF8F3",
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    color: "#666",
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#333",
    marginBottom: 16,
  },
  backButton: {
    backgroundColor: "#1B4332",
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 10,
  },
  backButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
  backLink: {
    marginBottom: 20,
  },
  backLinkText: {
    color: "#40916C",
    fontSize: 15,
    fontWeight: "600",
  },
  heading: {
    fontSize: 26,
    fontWeight: "700",
    color: "#1B4332",
  },
  bookingId: {
    color: "#777",
    marginTop: 6,
    marginBottom: 20,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#EAE7DF",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#1B4332",
    marginBottom: 14,
  },
  restaurantName: {
    fontSize: 19,
    fontWeight: "700",
    color: "#333",
    marginTop: 8,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  pending: {
    backgroundColor: "#FFF0C2",
  },
  confirmed: {
    backgroundColor: "#D9F2E3",
  },
  completed: {
    backgroundColor: "#DCEBFA",
  },
  cancelled: {
    backgroundColor: "#FBE0DF",
  },
  statusText: {
    color: "#333",
    fontWeight: "600",
    fontSize: 13,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F0EEE8",
    gap: 12,
  },
  infoLabel: {
    color: "#777",
    flex: 1,
  },
  infoValue: {
    color: "#333",
    fontWeight: "600",
    flex: 1,
    textAlign: "right",
  },
  actionButton: {
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 10,
  },
  actionText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },
  terminalText: {
    color: "#666",
    lineHeight: 22,
  },
});
