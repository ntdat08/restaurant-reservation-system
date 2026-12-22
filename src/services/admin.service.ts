import api from "./api";
import {
  type AdminUser,
  type AdminRestaurant,
  type AdminReservation,
} from "@/data/admin-data";
import { type RawReservation, vietnamDateParts } from "./reservation.service";
import { getAllPages } from "./staff-reservation.service";
import { type RawRestaurant } from "./catalog.service";
export interface Overview {
  totalUsers: number;
  totalCustomers: number;
  totalStaff: number;
  totalRestaurants: number;
  activeRestaurants: number;
  totalTables: number;
  activeTables: number;
  totalReservations: number;
  pendingReservations: number;
  confirmedReservations: number;
  completedReservations: number;
  totalRevenue: number;
  grossRevenue: number;
  refundedRevenue: number;
  reservationStatuses: Record<string, number>;
  paymentStatuses: Record<string, number>;
  daily: { _id: string; revenue: number; count: number }[];
  monthly: { _id: string; revenue: number; count: number }[];
}
export async function getAdminOverview(params?: {
  from?: string;
  to?: string;
}): Promise<Overview> {
  return (await api.get("/admin/overview", { params })).data.data.overview;
}
export async function getAdminRecentReservations(): Promise<
  AdminReservation[]
> {
  const [rows, invoices] = await Promise.all([
    getAllPages<RawReservation>("/reservations", "reservations"),
    getAllPages<{ reservation: string; total: number }>(
      "/invoices",
      "invoices",
    ),
  ]);
  const totals = new Map(invoices.map((i) => [i.reservation, i.total]));
  return rows.map((r) => ({
    id: r._id,
    restaurantName: r.restaurant?.name ?? "Nhà hàng",
    customerName: r.customer?.fullName ?? "Khách hàng",
    ...vietnamDateParts(r.startAt),
    guests: r.guestCount,
    status: r.status,
    totalAmount: totals.get(r._id) ?? 0,
  }));
}
export async function getAdminUsers(): Promise<AdminUser[]> {
  return (
    await getAllPages<AdminUser & { _id: string }>("/admin/users", "users")
  ).map((u) => ({ ...u, id: u._id, phone: u.phone ?? "" }));
}
export async function getAdminRestaurants(): Promise<AdminRestaurant[]> {
  const r = await api.get("/admin/restaurants");
  return (r.data.data.restaurants as RawRestaurant[]).map((x) => ({
    id: x._id,
    name: x.name,
    address: x.address,
    category: x.category ?? "Khác",
    rating: x.rating ?? 0,
    isActive: x.isActive,
  }));
}
