import { Stack } from "expo-router";

export default function StaffLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="reservations" />
      <Stack.Screen name="reservation/[id]" />
      <Stack.Screen name="profile" />
    </Stack>
  );
}
