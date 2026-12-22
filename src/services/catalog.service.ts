import api from "./api";
import { type Restaurant } from "@/data/restaurants";
export interface RawRestaurant {
  _id: string;
  name: string;
  address: string;
  description?: string;
  phone: string;
  images?: string[];
  category?: string;
  price?: number;
  rating?: number | null;
  openingTime: string;
  closingTime: string;
  isActive: boolean;
  bookingFee?: number;
  depositAmount?: number;
  paymentMode?: "deposit" | "full";
}
export interface RawTable {
  _id: string;
  tableNumber: string;
  capacity: number;
  location?: string;
  isActive: boolean;
  status: "available" | "maintenance";
}
export interface MenuItem {
  _id: string;
  name: string;
  description?: string;
  image?: string;
  category: string;
  price: number;
  isAvailable: boolean;
  restaurant: string;
}
export const mapRestaurant = (r: RawRestaurant): Restaurant => ({
  id: r._id,
  name: r.name,
  address: r.address,
  location: r.address,
  category: r.category ?? "Khác",
  rating: r.rating ?? 0,
  price: r.price ?? 0,
  image: r.images?.[0] ?? "",
  description: r.description ?? "",
  phone: r.phone,
  hours: r.openingTime + " - " + r.closingTime,
});
export async function listRestaurants(): Promise<Restaurant[]> {
  const r = await api.get("/restaurants");
  return (r.data.data.restaurants as RawRestaurant[]).map(mapRestaurant);
}
export async function fetchRestaurant(id: string): Promise<Restaurant | null> {
  if (!id) return null;
  const r = await api.get("/restaurants/" + id);
  return mapRestaurant(r.data.data.restaurant);
}
export async function getTables(
  restaurant: string,
  startAt: string,
  guestCount: number,
): Promise<RawTable[]> {
  const r = await api.get("/tables", {
    params: { restaurant, startAt, guestCount },
  });
  return r.data.data.tables;
}
export async function getMenu(restaurant: string): Promise<MenuItem[]> {
  const r = await api.get("/menu", { params: { restaurant, limit: 200 } });
  return r.data.data.menus;
}
