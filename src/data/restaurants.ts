
export interface Restaurant {
  id: string;
  name: string;
  address: string;
  location: string;
  category: string;
  rating: number;
  price: number;
  priceRange?: string;
  image: string;
  description: string;
  phone: string;
  hours: string;
}

export const restaurantCategories = [
  "Tất cả",
  "Việt Nam",
  "Hàn Quốc",
  "Nhật Bản",
  "Đồ nướng",
  "Hải sản",
];

export const restaurants: Restaurant[] = [
  {
    id: "1",
    name: "The Garden Restaurant",
    address: "Hải Châu, Đà Nẵng",
    location: "Hải Châu",
    category: "Việt Nam",
    rating: 4.8,
    price: 250000,
    priceRange: "150.000đ - 300.000đ",
    image:
      "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1000",
    description:
      "Không gian ấm cúng, phù hợp cho những buổi gặp mặt gia đình và bạn bè. Nhà hàng phục vụ các món ăn Việt Nam đa dạng.",
    phone: "0905123456",
    hours: "09:00 - 22:00",
  },
  {
    id: "2",
    name: "Sushi House",
    address: "Sơn Trà, Đà Nẵng",
    location: "Sơn Trà",
    category: "Nhật Bản",
    rating: 4.7,
    price: 300000,
    priceRange: "200.000đ - 400.000đ",
    image:
      "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=1000",
    description:
      "Thưởng thức ẩm thực Nhật Bản với sushi, sashimi và nhiều món ăn đặc trưng.",
    phone: "0905123457",
    hours: "10:00 - 22:00",
  },
  {
    id: "3",
    name: "Korean BBQ",
    address: "Ngũ Hành Sơn, Đà Nẵng",
    location: "Ngũ Hành Sơn",
    category: "Hàn Quốc",
    rating: 4.9,
    price: 220000,
    priceRange: "180.000đ - 350.000đ",
    image:
      "https://images.unsplash.com/photo-1544025162-d76694265947?w=1000",
    description:
      "Nhà hàng buffet nướng phong cách Hàn Quốc, phù hợp cho các buổi tụ họp.",
    phone: "0905123458",
    hours: "10:00 - 23:00",
  },
  {
    id: "4",
    name: "Seafood Paradise",
    address: "Mỹ Khê, Đà Nẵng",
    location: "Mỹ Khê",
    category: "Hải sản",
    rating: 4.6,
    price: 350000,
    image:
      "https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1000",
    description:
      "Không gian thoáng mát với thực đơn hải sản phong phú và đa dạng.",
    phone: "0905123459",
    hours: "10:00 - 22:00",
  },
  {
    id: "5",
    name: "BBQ Garden",
    address: "Thanh Khê, Đà Nẵng",
    location: "Thanh Khê",
    category: "Đồ nướng",
    rating: 4.5,
    price: 180000,
    image:
      "https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=1000",
    description:
      "Địa điểm thưởng thức các món nướng hấp dẫn trong không gian thoải mái.",
    phone: "0905123460",
    hours: "11:00 - 23:00",
  },
];

export const getRestaurantById = (
  id: string
): Restaurant | undefined => {
  return restaurants.find((restaurant) => restaurant.id === id);
};

export const normalizeSearchText = (value: string): string => {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
};
