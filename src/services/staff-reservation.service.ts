import api from "./api";
import {
  type StaffReservation,
  type StaffReservationStatus,
} from "@/data/staff-reservations";
import { vietnamDateParts, type RawReservation } from "./reservation.service";
export function mapStaff(r: RawReservation): StaffReservation {
  return {
    id: r._id,
    customerName: r.customer?.fullName ?? "Khách hàng",
    phone: r.customer?.phone ?? "",
    restaurantName: r.restaurant?.name ?? "Nhà hàng",
    ...vietnamDateParts(r.startAt),
    guests: r.guestCount,
    table: r.table?.tableNumber ?? "",
    status: r.status,
    checkedInAt: r.checkedInAt,
  };
}
export async function getAllPages<T>(
  path: string,
  key: string,
  params: Record<string, unknown> = {},
): Promise<T[]> {
  const all: T[] = [];
  for (let page = 1; page <= 1000; page++) {
    const r = await api.get(path, { params: { ...params, page, limit: 100 } });
    const current = r.data.data[key] as T[];
    all.push(...current);
    if (current.length < 100 || all.length >= r.data.data.total) return all;
  }
  throw new Error("Quá nhiều dữ liệu; cần lọc theo thời gian.");
}
export async function getStaffReservations(): Promise<StaffReservation[]> {
  return (
    await getAllPages<RawReservation>("/reservations", "reservations")
  ).map(mapStaff);
}
export async function getStaffReservationById(
  id: string,
): Promise<StaffReservation> {
  const r = await api.get("/reservations/" + id);
  return mapStaff(r.data.data.reservation);
}
export async function updateStaffReservationStatus(
  id: string,
  status: StaffReservationStatus,
): Promise<StaffReservation> {
  const r = await api.patch("/reservations/" + id + "/status", { status });
  return mapStaff(r.data.data.reservation);
}
export async function checkInReservation(
  id: string,
): Promise<StaffReservation> {
  const r = await api.post("/reservations/" + id + "/check-in");
  return mapStaff(r.data.data.reservation);
}
