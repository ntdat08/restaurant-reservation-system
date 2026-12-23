export type StaffReservationStatus =
  | "pending"
  | "confirmed"
  | "rejected" | "completed"
  | "cancelled";

export interface StaffReservation {
  id: string;
  customerName: string;
  phone: string;
  restaurantName: string;
  date: string;
  time: string;
  guests: number;
  table: string;
  status: StaffReservationStatus;
  checkedInAt?: string;
}

export const getStatusLabel = (
  status: StaffReservationStatus
): string => {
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
    default:
      return "Không xác định";
  }
};
