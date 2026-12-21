import type { Href } from "expo-router";

export type UserRole = "customer" | "staff" | "admin";

export const getRoleHome = (role?: string): Href => {
  switch (role) {
    case "staff":
      return "/staff";

    case "admin":
      return "/admin";

    case "customer":
    default:
      return "/(tabs)";
  }
};