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
  status: "pending" | "confirmed" | "rejected" | "completed" | "cancelled";
  totalAmount: number;
}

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
    case "rejected":
      return "Từ chối";
    case "cancelled":
      return "Đã hủy";
  }
};