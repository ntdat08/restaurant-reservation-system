import {
  adminUsers,
  adminRestaurants,
  adminReservations,
} from "@/data/admin-data";

export async function getAdminOverview() {
  return {
    totalUsers: adminUsers.length,
    totalCustomers: adminUsers.filter(
      (user) => user.role === "customer"
    ).length,
    totalStaff: adminUsers.filter(
      (user) => user.role === "staff"
    ).length,
    totalRestaurants: adminRestaurants.length,
    activeRestaurants: adminRestaurants.filter(
      (restaurant) => restaurant.isActive
    ).length,
    totalReservations: adminReservations.length,
    pendingReservations: adminReservations.filter(
      (item) => item.status === "pending"
    ).length,
    confirmedReservations: adminReservations.filter(
      (item) => item.status === "confirmed"
    ).length,
    completedReservations: adminReservations.filter(
      (item) => item.status === "completed"
    ).length,
    totalRevenue: adminReservations
      .filter((item) => item.status === "completed")
      .reduce((total, item) => total + item.totalAmount, 0),
  };
}

export async function getAdminRecentReservations() {
  return [...adminReservations].sort((a, b) => {
    return (
      new Date(b.date).getTime() -
      new Date(a.date).getTime()
    );
  });
}