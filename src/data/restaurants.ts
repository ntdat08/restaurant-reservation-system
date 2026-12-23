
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

export const normalizeSearchText = (value: string): string => {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
};
