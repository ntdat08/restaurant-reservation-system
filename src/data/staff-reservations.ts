export type StaffReservationStatus =
  | "pending"
  | "confirmed"
  | "completed"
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
}

export const staffReservations: StaffReservation[] = [
  {
    id: "STF001",
    customerName: "Nguyễn Văn An",
    phone: "0905123456",
    restaurantName: "The Garden Restaurant",
    date: "2026-12-21",
    time: "10:00",
    guests: 4,
    table: "Bàn A01",
    status: "pending",
  },
  {
    id: "STF002",
    customerName: "Trần Thị Mai",
    phone: "0912345678",
    restaurantName: "Sushi House",
    date: "2026-12-21",
    time: "11:30",
    guests: 2,
    table: "Bàn B02",
    status: "confirmed",
  },
  {
    id: "STF003",
    customerName: "Lê Hoàng Nam",
    phone: "0935123456",
    restaurantName: "Korean BBQ",
    date: "2026-12-21",
    time: "12:00",
    guests: 6,
    table: "Bàn C03",
    status: "completed",
  },
  {
    id: "STF004",
    customerName: "Phạm Minh Anh",
    phone: "0987654321",
    restaurantName: "The Garden Restaurant",
    date: "2026-12-22",
    time: "18:00",
    guests: 3,
    table: "Bàn A02",
    status: "pending",
  },
  {
    id: "STF005",
    customerName: "Đỗ Quang Huy",
    phone: "0909876543",
    restaurantName: "Seafood Paradise",
    date: "2026-12-22",
    time: "19:00",
    guests: 5,
    table: "Bàn D01",
    status: "cancelled",
  },
  {
    id: "STF006",
    customerName: "Võ Ngọc Linh",
    phone: "0923456789",
    restaurantName: "Sushi House",
    date: "2026-12-23",
    time: "18:30",
    guests: 2,
    table: "Bàn B03",
    status: "confirmed",
  },
];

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
    case "cancelled":
      return "Đã hủy";
    default:
      return "Không xác định";
  }
};
