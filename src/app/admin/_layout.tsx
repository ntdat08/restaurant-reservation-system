import { Stack } from "expo-router";

export default function AdminLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="reservations" />
      <Stack.Screen name="users" />
      <Stack.Screen name="restaurants" />
      <Stack.Screen name="reports" />
      <Stack.Screen name="profile" />
    </Stack>
  );
}
