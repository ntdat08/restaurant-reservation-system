export type AdminUserRole = "customer" | "staff" | "admin";

export interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: AdminUserRole;
  isActive: boolean;
}

export interface AdminRestaurant {
  id: string;
  name: string;
  address: string;
  category: string;
  rating: number;
  isActive: boolean;
}

export interface AdminReservation {
  id: string;
  customerName: string;
  restaurantName: string;
  date: string;
  time: string;
  guests: number;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  totalAmount: number;
}

export const adminUsers: AdminUser[] = [
  {
    id: "USR001",
    fullName: "Nguyễn Văn An",
    email: "an@example.com",
    phone: "0905123456",
    role: "customer",
    isActive: true,
  },
  {
    id: "USR002",
    fullName: "Trần Thị Mai",
    email: "mai@example.com",
    phone: "0912345678",
    role: "customer",
    isActive: true,
  },
  {
    id: "USR003",
    fullName: "Lê Hoàng Nam",
    email: "nam@example.com",
    phone: "0935123456",
    role: "staff",
    isActive: true,
  },
  {
    id: "USR004",
    fullName: "Phạm Minh Anh",
    email: "anh@example.com",
    phone: "0987654321",
    role: "staff",
    isActive: true,
  },
  {
    id: "USR005",
    fullName: "Đỗ Quang Huy",
    email: "huy@example.com",
    phone: "0909876543",
    role: "customer",
    isActive: false,
  },
];

export const adminRestaurants: AdminRestaurant[] = [
  {
    id: "1",
    name: "The Garden Restaurant",
    address: "Hải Châu, Đà Nẵng",
    category: "Ẩm thực Việt Nam",
    rating: 4.8,
    isActive: true,
  },
  {
    id: "2",
    name: "Sushi House",
    address: "Sơn Trà, Đà Nẵng",
    category: "Ẩm thực Nhật Bản",
    rating: 4.7,
    isActive: true,
  },
  {
    id: "3",
    name: "Korean BBQ",
    address: "Ngũ Hành Sơn, Đà Nẵng",
    category: "Ẩm thực Hàn Quốc",
    rating: 4.9,
    isActive: true,
  },
  {
    id: "4",
    name: "Seafood Paradise",
    address: "Mỹ Khê, Đà Nẵng",
    category: "Hải sản",
    rating: 4.6,
    isActive: true,
  },
  {
    id: "5",
    name: "BBQ Garden",
    address: "Thanh Khê, Đà Nẵng",
    category: "Đồ nướng",
    rating: 4.5,
    isActive: false,
  },
];

export const adminReservations: AdminReservation[] = [
  {
    id: "ADM001",
    customerName: "Nguyễn Văn An",
    restaurantName: "The Garden Restaurant",
    date: "2026-12-21",
    time: "10:00",
    guests: 4,
    status: "pending",
    totalAmount: 800000,
  },
  {
    id: "ADM002",
    customerName: "Trần Thị Mai",
    restaurantName: "Sushi House",
    date: "2026-12-21",
    time: "11:30",
    guests: 2,
    status: "confirmed",
    totalAmount: 600000,
  },
  {
    id: "ADM003",
    customerName: "Lê Hoàng Nam",
    restaurantName: "Korean BBQ",
    date: "2026-12-20",
    time: "18:00",
    guests: 6,
    status: "completed",
    totalAmount: 1500000,
  },
  {
    id: "ADM004",
    customerName: "Phạm Minh Anh",
    restaurantName: "Seafood Paradise",
    date: "2026-12-22",
    time: "19:00",
    guests: 3,
    status: "pending",
    totalAmount: 900000,
  },
  {
    id: "ADM005",
    customerName: "Đỗ Quang Huy",
    restaurantName: "BBQ Garden",
    date: "2026-12-19",
    time: "18:30",
    guests: 5,
    status: "cancelled",
    totalAmount: 1200000,
  },
];

export const getAdminRoleLabel = (role: AdminUserRole) => {
  switch (role) {
    case "customer":
      return "Khách hàng";
    case "staff":
      return "Nhân viên";
    case "admin":
      return "Quản trị viên";
  }
};

export const getAdminReservationStatusLabel = (
  status: AdminReservation["status"]
) => {
  switch (status) {
    case "pending":
      return "Chờ xác nhận";
    case "confirmed":
      return "Đã xác nhận";
    case "completed":
      return "Hoàn thành";
    case "cancelled":
      return "Đã hủy";
  }
};