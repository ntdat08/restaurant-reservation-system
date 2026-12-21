import { useAuth } from "@/contexts/AuthContext";
import { createReservation } from "@/services/reservation.service";
import React, { useMemo, useState } from "react";
import { getRestaurantById } from "@/data/restaurants";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  StatusBar,
  Platform,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";

const timeSlots = [
  "10:00", "10:30", "11:00", "11:30",
  "12:00", "12:30", "17:00", "17:30",
  "18:00", "18:30", "19:00", "19:30",
  "20:00", "20:30",
];

const tables = [
  { id: "T01", capacity: 2, area: "Trong nhà" },
  { id: "T02", capacity: 2, area: "Ngoài trời" },
  { id: "T03", capacity: 4, area: "Trong nhà" },
  { id: "T04", capacity: 4, area: "Ngoài trời" },
  { id: "T05", capacity: 6, area: "Trong nhà" },
  { id: "T06", capacity: 8, area: "Phòng riêng" },
];

function getLocalDateValue(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function getNextDates() {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() + index);

    return {
      value: getLocalDateValue(date),
      weekday:
        index === 0
          ? "Hôm nay"
          : date.toLocaleDateString("vi-VN", { weekday: "short" }),
      day: date.getDate(),
      month: date.getMonth() + 1,
    };
  });
}

function getAvailableTimeSlots(dateValue: string): string[] {
  const now = new Date();
  const today = getLocalDateValue(now);

  if (dateValue > today) {
    return timeSlots;
  }

  if (dateValue === today) {
    const currentTime = [
      String(now.getHours()).padStart(2, "0"),
      String(now.getMinutes()).padStart(2, "0"),
    ].join(":");

    return timeSlots.filter((time) => time > currentTime);
  }

  return [];
}

export default function BookingScreen() {
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();

  const restaurant = getRestaurantById(
  Array.isArray(id) ? id[0] : id
  );
  const dates = useMemo(() => getNextDates(), []);

  const [selectedDate, setSelectedDate] = useState(dates[0].value);

  const [selectedTime, setSelectedTime] = useState(
    () => getAvailableTimeSlots(dates[0].value)[0] ?? ""
  );

  const [guestCount, setGuestCount] = useState(2);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [note, setNote] = useState("");

  const availableTimeSlots = getAvailableTimeSlots(selectedDate);

  const suitableTables = tables.filter(
    (table) => table.capacity >= guestCount
  );

  const selectedDateLabel = dates.find(
    (date) => date.value === selectedDate
  );

  if (!restaurant) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFound}>Không tìm thấy nhà hàng.</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>Quay lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleBooking = () => {
    const today = getLocalDateValue(new Date());

    // 1. Kiểm tra ngày đặt bàn
    if (
      !dates.some((date) => date.value === selectedDate) ||
      selectedDate < today
    ) {
      Alert.alert(
        "Ngày không hợp lệ",
        "Vui lòng chọn ngày đặt bàn hợp lệ."
      );
      return;
    }

    // 2. Kiểm tra giờ đặt bàn
    if (!getAvailableTimeSlots(selectedDate).includes(selectedTime)) {
      Alert.alert(
        "Giờ không hợp lệ",
        "Khung giờ này đã qua hoặc không còn khả dụng."
      );
      return;
    }

    // 3. Kiểm tra số lượng khách
    if (
      !Number.isInteger(guestCount) ||
      guestCount < 1 ||
      guestCount > 20
    ) {
      Alert.alert(
        "Số lượng khách không hợp lệ",
        "Số lượng khách phải từ 1 đến 20 người."
      );
      return;
    }

    // 4. Kiểm tra bàn
    const table = suitableTables.find(
      (item) => item.id === selectedTable
    );

    if (!table || table.capacity < guestCount) {
      Alert.alert(
        "Bàn không phù hợp",
        "Vui lòng chọn bàn có sức chứa phù hợp."
      );
      return;
    }

    // 5. Kiểm tra ghi chú
    if (note.length > 300) {
      Alert.alert(
        "Ghi chú quá dài",
        "Ghi chú không được vượt quá 300 ký tự."
      );
      return;
    }

    // 6. Kiểm tra tài khoản
    const userId = user?._id ?? user?.id;

    if (!userId) {
      Alert.alert(
        "Không tìm thấy tài khoản",
        "Vui lòng đăng nhập lại trước khi đặt bàn."
      );
      return;
    }

    const dateText = new Date(
      `${selectedDate}T00:00:00`
    ).toLocaleDateString("vi-VN");

    const bookingInfo =
      `Nhà hàng: ${restaurant.name}\n` +
      `Ngày: ${dateText}\n` +
      `Giờ: ${selectedTime}\n` +
      `Số khách: ${guestCount}\n` +
      `Bàn: ${table.id}\n` +
      `Ghi chú: ${note.trim() || "Không có"}`;

    // 7. Hàm lưu đặt bàn
    const saveBooking = async () => {
      try {
        await createReservation(userId, {
          restaurant: restaurant.name,
          address: restaurant.address,
          date: selectedDate,
          time: selectedTime,
          guests: guestCount,
          table: table.id,
          note: note.trim() || "Không có",
        });

        if (Platform.OS === "web") {
          window.alert("Đặt bàn thành công!");

          router.replace("/(tabs)/reservations");
        } else {
          Alert.alert(
            "Đặt bàn thành công",
            "Thông tin đặt bàn đã được lưu.",
            [
              {
                text: "Đóng",
                onPress: () => {
                  router.replace("/(tabs)/reservations");
                },
              },
            ]
          );
        }
      } catch (error) {
        console.error("Booking error:", error);

        if (Platform.OS === "web") {
          window.alert(
            "Không thể lưu đặt bàn. Vui lòng thử lại."
          );
        } else {
          Alert.alert(
            "Lỗi",
            "Không thể lưu đặt bàn. Vui lòng thử lại."
          );
        }
      }
    };

    // 8. Hiển thị xác nhận khi người dùng nhấn nút
    if (Platform.OS === "web") {
      const confirmed = window.confirm(
        `XÁC NHẬN ĐẶT BÀN\n\n${bookingInfo}`
      );

      if (confirmed) {
        void saveBooking();
      }
    } else {
      Alert.alert("Xác nhận đặt bàn", bookingInfo, [
        {
          text: "Kiểm tra lại",
          style: "cancel",
        },
        {
          text: "Xác nhận",
          onPress: () => {
            void saveBooking();
          },
        },
      ]);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerBack}
          onPress={() => router.back()}
        >
          <Text style={styles.headerBackText}>‹</Text>
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Đặt bàn</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.restaurantCard}>
          <View style={styles.restaurantIcon}>
            <Text style={styles.restaurantIconText}>R</Text>
          </View>

          <View style={styles.restaurantInfo}>
            <Text style={styles.restaurantName}>{restaurant.name}</Text>
            <Text style={styles.restaurantAddress}>
              {restaurant.address}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>1. Chọn ngày đặt bàn</Text>
        <Text style={styles.sectionDescription}>
          Chọn ngày bạn muốn đến nhà hàng.
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dateList}
        >
          {dates.map((date) => {
            const active = selectedDate === date.value;

            return (
              <TouchableOpacity
                key={date.value}
                style={[styles.dateCard, active && styles.dateCardActive]}
                onPress={() => {
                  setSelectedDate(date.value);
                  setSelectedTime(
                    getAvailableTimeSlots(date.value)[0] ?? ""
                  );
                  setSelectedTable(null);
                }}
              >
                <Text style={[styles.dateWeekday, active && styles.activeText]}>
                  {date.weekday}
                </Text>

                <Text style={[styles.dateDay, active && styles.activeText]}>
                  {date.day}
                </Text>

                <Text style={[styles.dateMonth, active && styles.activeText]}>
                  Tháng {date.month}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Text style={styles.sectionTitle}>2. Chọn giờ đến</Text>
        <Text style={styles.sectionDescription}>
          Các khung giờ phục vụ được hiển thị bên dưới.
        </Text>

        <View style={styles.timeGrid}>
          {availableTimeSlots.map((time) => {
            const active = selectedTime === time;

            return (
              <TouchableOpacity
                key={time}
                style={[styles.timeCard, active && styles.timeCardActive]}
                onPress={() => {
                  setSelectedTime(time);
                  setSelectedTable(null);
                }}
              >
                <Text style={[styles.timeText, active && styles.activeText]}>
                  {time}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {availableTimeSlots.length === 0 && (
          <Text style={styles.emptyText}>
            Hôm nay đã hết khung giờ đặt bàn. Vui lòng chọn ngày khác.
          </Text>
        )}

        <Text style={styles.sectionTitle}>3. Số lượng khách</Text>

        <View style={styles.guestCard}>
          <View>
            <Text style={styles.guestTitle}>Số người tham gia</Text>
            <Text style={styles.guestDescription}>
              Bao gồm cả người lớn và trẻ em.
            </Text>
          </View>

          <View style={styles.counter}>
            <TouchableOpacity
              style={styles.counterButton}
              disabled={guestCount <= 1}
              onPress={() => {
                setGuestCount((current) => Math.max(1, current - 1));
                setSelectedTable(null);
              }}
            >
              <Text style={styles.counterButtonText}>−</Text>
            </TouchableOpacity>

            <Text style={styles.guestCount}>{guestCount}</Text>

            <TouchableOpacity
              style={styles.counterButton}
              disabled={guestCount >= 20}
              onPress={() => {
                setGuestCount((current) => Math.min(20, current + 1));
                setSelectedTable(null);
              }}
            >
              <Text style={styles.counterButtonText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.sectionTitle}>4. Chọn bàn</Text>
        <Text style={styles.sectionDescription}>
          Các bàn dưới đây phù hợp với số lượng khách của bạn.
        </Text>

        {suitableTables.length === 0 ? (
          <Text style={styles.emptyText}>
            Không có bàn phù hợp với số lượng khách đã chọn.
          </Text>
        ) : (
          <View style={styles.tableGrid}>
            {suitableTables.map((table) => {
              const active = selectedTable === table.id;

              return (
                <TouchableOpacity
                  key={table.id}
                  style={[styles.tableCard, active && styles.tableCardActive]}
                  onPress={() => setSelectedTable(table.id)}
                >
                  <Text style={[styles.tableName, active && styles.activeText]}>
                    {table.id}
                  </Text>

                  <Text style={[styles.tableCapacity, active && styles.activeText]}>
                    {table.capacity} khách
                  </Text>

                  <Text style={[styles.tableArea, active && styles.activeText]}>
                    {table.area}
                  </Text>

                  <Text style={[styles.tableSelect, active && styles.activeText]}>
                    {active ? "✓ Đã chọn" : "Chọn bàn"}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <Text style={styles.sectionTitle}>5. Ghi chú</Text>
        <Text style={styles.sectionDescription}>
          Hãy cho nhà hàng biết những yêu cầu đặc biệt của bạn.
        </Text>

        <TextInput
          style={styles.noteInput}
          value={note}
          onChangeText={setNote}
          placeholder="Ví dụ: Tôi muốn ngồi gần cửa sổ..."
          placeholderTextColor="#999999"
          multiline
          maxLength={300}
          textAlignVertical="top"
        />

        <Text style={styles.noteCounter}>{note.length}/300</Text>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Tóm tắt đặt bàn</Text>

          <SummaryRow label="Nhà hàng" value={restaurant.name} />

          <SummaryRow
            label="Ngày"
            value={
              selectedDateLabel
                ? `${selectedDateLabel.day}/${selectedDateLabel.month}`
                : "Chưa chọn"
            }
          />

          <SummaryRow
            label="Giờ"
            value={selectedTime || "Chưa chọn"}
          />

          <SummaryRow label="Số khách" value={`${guestCount} người`} />

          <SummaryRow label="Bàn" value={selectedTable ?? "Chưa chọn"} />
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <View style={styles.bottomInfo}>
          <Text style={styles.bottomLabel}>Thông tin đặt bàn</Text>
          <Text style={styles.bottomValue}>
            {guestCount} khách · {selectedTime || "Chưa chọn giờ"}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.confirmButton}
          onPress={handleBooking}
        >
          <Text style={styles.confirmButtonText}>Xác nhận đặt bàn</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function SummaryRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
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
  },
  notFound: {
    fontSize: 18,
    color: "#1B4332",
    marginBottom: 16,
  },
  backText: {
    color: "#40916C",
    fontWeight: "600",
  },
  header: {
    height: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E8E5DC",
  },
  headerBack: {
    width: 36,
    height: 36,
    justifyContent: "center",
  },
  headerBackText: {
    fontSize: 34,
    color: "#1B4332",
    lineHeight: 38,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1B4332",
  },
  headerPlaceholder: {
    width: 36,
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 30,
  },
  restaurantCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 15,
    borderRadius: 15,
    marginBottom: 25,
    gap: 12,
  },
  restaurantIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#D8F3DC",
    justifyContent: "center",
    alignItems: "center",
  },
  restaurantIconText: {
    fontSize: 23,
    fontWeight: "bold",
    color: "#1B4332",
  },
  restaurantInfo: {
    flex: 1,
  },
  restaurantName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1B4332",
    marginBottom: 5,
  },
  restaurantAddress: {
    fontSize: 13,
    color: "#777777",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1B4332",
    marginTop: 21,
    marginBottom: 7,
  },
  sectionDescription: {
    fontSize: 13,
    color: "#777777",
    lineHeight: 20,
    marginBottom: 13,
  },
  dateList: {
    gap: 10,
    paddingBottom: 5,
  },
  dateCard: {
    width: 76,
    height: 94,
    borderRadius: 13,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8E5DC",
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
  },
  dateCardActive: {
    backgroundColor: "#1B4332",
    borderColor: "#1B4332",
  },
  dateWeekday: {
    fontSize: 12,
    color: "#777777",
  },
  dateDay: {
    fontSize: 23,
    fontWeight: "bold",
    color: "#1B4332",
  },
  dateMonth: {
    fontSize: 11,
    color: "#777777",
  },
  activeText: {
    color: "#FFFFFF",
  },
  timeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  timeCard: {
    width: "22%",
    minWidth: 68,
    paddingVertical: 12,
    alignItems: "center",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E8E5DC",
    backgroundColor: "#FFFFFF",
  },
  timeCardActive: {
    backgroundColor: "#1B4332",
    borderColor: "#1B4332",
  },
  timeText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1B4332",
  },
  guestCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 15,
    borderRadius: 13,
    gap: 10,
  },
  guestTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333333",
  },
  guestDescription: {
    fontSize: 11,
    color: "#888888",
    marginTop: 5,
  },
  counter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  counterButton: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: "#D8F3DC",
    justifyContent: "center",
    alignItems: "center",
  },
  counterButtonText: {
    fontSize: 21,
    color: "#1B4332",
    fontWeight: "600",
  },
  guestCount: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#1B4332",
    minWidth: 18,
    textAlign: "center",
  },
  tableGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 11,
  },
  tableCard: {
    width: "47%",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8E5DC",
    borderRadius: 13,
    padding: 13,
  },
  tableCardActive: {
    backgroundColor: "#1B4332",
    borderColor: "#1B4332",
  },
  tableName: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#1B4332",
    marginBottom: 5,
  },
  tableCapacity: {
    fontSize: 13,
    color: "#555555",
    marginBottom: 4,
  },
  tableArea: {
    fontSize: 12,
    color: "#888888",
    marginBottom: 10,
  },
  tableSelect: {
    fontSize: 12,
    color: "#40916C",
    fontWeight: "bold",
  },
  emptyText: {
    color: "#B45309",
    backgroundColor: "#FEF3C7",
    padding: 13,
    borderRadius: 10,
  },
  noteInput: {
    minHeight: 105,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8E5DC",
    borderRadius: 12,
    padding: 13,
    fontSize: 14,
    color: "#333333",
  },
  noteCounter: {
    textAlign: "right",
    fontSize: 11,
    color: "#999999",
    marginTop: 5,
  },
  summaryCard: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 14,
    marginTop: 24,
  },
  summaryTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#1B4332",
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    gap: 12,
  },
  summaryLabel: {
    fontSize: 13,
    color: "#777777",
  },
  summaryValue: {
    fontSize: 13,
    color: "#333333",
    fontWeight: "600",
    flexShrink: 1,
    textAlign: "right",
  },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E8E5DC",
    paddingHorizontal: 15,
    paddingVertical: 12,
    gap: 10,
  },
  bottomInfo: {
    flex: 1,
  },
  bottomLabel: {
    fontSize: 11,
    color: "#888888",
    marginBottom: 4,
  },
  bottomValue: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#1B4332",
  },
  confirmButton: {
    backgroundColor: "#1B4332",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 11,
  },
  confirmButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 13,
  },
});
