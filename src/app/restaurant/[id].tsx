import React from "react";
import { getRestaurantById } from "@/data/restaurants";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  StatusBar,
  Alert,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";

export default function RestaurantDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const restaurant = getRestaurantById(
  Array.isArray(id) ? id[0] : id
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

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <ScrollView showsVerticalScrollIndicator={false}>
        <View>
          <Image source={{ uri: restaurant.image }} style={styles.image} />

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>‹</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <Text style={styles.category}>{restaurant.category}</Text>

          <Text style={styles.name}>{restaurant.name}</Text>

          <View style={styles.ratingRow}>
            <Text style={styles.rating}>★ {restaurant.rating}</Text>
            <Text style={styles.ratingDescription}>
              Đánh giá nhà hàng
            </Text>
          </View>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>Thông tin nhà hàng</Text>

          <InfoRow label="Địa chỉ" value={restaurant.address} />
          <InfoRow label="Giờ mở cửa" value={restaurant.hours} />
          <InfoRow label="Điện thoại" value={restaurant.phone} />
          <InfoRow label="Mức giá" value={
           restaurant.priceRange ??
          `${restaurant.price.toLocaleString("vi-VN")}đ/người`
          } />

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>Giới thiệu</Text>
          <Text style={styles.description}>
            {restaurant.description}
          </Text>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>Thực đơn</Text>
          <Text style={styles.description}>
            Thông tin thực đơn sẽ được cập nhật.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.priceLabel}>Mức giá tham khảo</Text>
          <Text style={styles.price}>
          {restaurant.priceRange ??
          `${restaurant.price.toLocaleString("vi-VN")}đ/người`}
        </Text>
        </View>

        <TouchableOpacity
          style={styles.bookingButton}
          onPress={() =>
          router.push({
          pathname: "/booking/[id]",
          params: {
          id: restaurant.id,
  },
})
	      }
        >
          <Text style={styles.bookingButtonText}>Đặt bàn ngay</Text>
        </TouchableOpacity>
      </View>
    </View>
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
  image: {
    width: "100%",
    height: 280,
    resizeMode: "cover",
  },
  backButton: {
    position: "absolute",
    top: 50,
    left: 20,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
  backButtonText: {
    fontSize: 32,
    color: "#1B4332",
    lineHeight: 36,
  },
  content: {
    padding: 20,
    paddingBottom: 35,
  },
  category: {
    color: "#40916C",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  name: {
    fontSize: 25,
    fontWeight: "bold",
    color: "#1B4332",
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    gap: 8,
  },
  rating: {
    color: "#D97706",
    fontWeight: "bold",
    fontSize: 16,
  },
  ratingDescription: {
    color: "#777777",
    fontSize: 13,
  },
  divider: {
    height: 1,
    backgroundColor: "#E8E5DC",
    marginVertical: 22,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#1B4332",
    marginBottom: 15,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    gap: 16,
  },
  infoLabel: {
    color: "#777777",
    fontSize: 14,
  },
  infoValue: {
    color: "#333333",
    fontSize: 14,
    fontWeight: "500",
    flexShrink: 1,
    textAlign: "right",
  },
  description: {
    fontSize: 15,
    lineHeight: 24,
    color: "#666666",
  },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E8E5DC",
    gap: 12,
  },
  priceLabel: {
    fontSize: 11,
    color: "#777777",
    marginBottom: 5,
  },
  price: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#1B4332",
  },
  bookingButton: {
    backgroundColor: "#1B4332",
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  bookingButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
  },
});
