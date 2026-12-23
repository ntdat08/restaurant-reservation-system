import api from "./api";
export type ReservationStatus =
  "pending" | "confirmed" | "rejected" | "completed" | "cancelled";
export interface Reservation {
  id: string;
  restaurant: string;
  restaurantId?: string;
  address: string;
  date: string;
  time: string;
  guests: number;
  table: string;
  status: ReservationStatus;
  note?: string;
  image?: string;
  createdAt?: string;
  checkedInAt?: string;
}
export interface RawReservation {
  _id: string;
  restaurant: {
    _id: string;
    name: string;
    address: string;
    images?: string[];
  } | null;
  table: { _id: string; tableNumber: string } | null;
  customer?: {
    _id: string;
    fullName: string;
    phone?: string;
    email: string;
  } | null;
  startAt: string;
  endAt: string;
  guestCount: number;
  status: ReservationStatus;
  note?: string;
  createdAt?: string;
  checkedInAt?: string;
}
export function vietnamDateParts(value: string | Date) {
  const date = new Date(new Date(value).getTime() + 7 * 3600000).toISOString();
  return { date: date.slice(0, 10), time: date.slice(11, 16) };
}
export const vietnamISO = (date: string, time: string) =>
  new Date(date + "T" + time + ":00+07:00").toISOString();
export function mapReservation(r: RawReservation): Reservation {
  return {
    id: r._id,
    restaurant: r.restaurant?.name ?? "Nhà hàng",
    restaurantId: r.restaurant?._id,
    address: r.restaurant?.address ?? "",
    ...vietnamDateParts(r.startAt),
    guests: r.guestCount,
    table: r.table?.tableNumber ?? "",
    status: r.status,
    note: r.note,
    image: r.restaurant?.images?.[0],
    createdAt: r.createdAt,
    checkedInAt: r.checkedInAt,
  };
}
export const getReservations = async (
  _userId: string,
): Promise<Reservation[]> => {
  const r = await api.get("/reservations/my-reservations");
  return (r.data.data.reservations as RawReservation[]).map(mapReservation);
};
export const createReservation = async (
  _userId: string,
  data: {
    restaurant: string;
    table: string;
    date: string;
    time: string;
    guests: number;
    note?: string;
  },
) => {
  const r = await api.post("/reservations", {
    restaurant: data.restaurant,
    table: data.table,
    startAt: vietnamISO(data.date, data.time),
    guestCount: data.guests,
    note: data.note,
  });
  return mapReservation(r.data.data.reservation);
};
export const getReservationById = async (_userId: string, id: string) => {
  const r = await api.get("/reservations/my-reservations/" + id);
  return mapReservation(r.data.data.reservation);
};
export const updateReservationStatus = async (
  _userId: string,
  id: string,
  status: ReservationStatus,
) => {
  await api.patch("/reservations/" + id + "/status", { status });
  return true;
};
