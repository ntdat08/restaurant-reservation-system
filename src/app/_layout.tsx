import { useEffect } from "react";
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  useRouter,
  useSegments,
} from "expo-router";
import { useColorScheme } from "react-native";

import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { getRoleHome } from "@/utils/role-navigation";

function RootNavigator() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const segments = useSegments();

  const { user, isLoading, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isLoading) return;

    const firstSegment = segments[0];
    const inAuthGroup = firstSegment === "(auth)";

    if (!isAuthenticated) {
      if (!inAuthGroup) {
        router.replace("/(auth)/login");
      }
      return;
    }

    if (inAuthGroup || firstSegment === undefined) {
      router.replace(getRoleHome(user?.role));
      return;
    }

    const role = user?.role;

    if (
      role === "customer" &&
      (firstSegment === "staff" || firstSegment === "admin")
    ) {
      router.replace("/(tabs)");
      return;
    }

    if (
      role === "staff" &&
      (firstSegment === "(tabs)" || firstSegment === "admin")
    ) {
      router.replace("/staff");
      return;
    }

    if (
      role === "admin" &&
      (firstSegment === "(tabs)" || firstSegment === "staff")
    ) {
      router.replace("/admin");
    }
  }, [isLoading, isAuthenticated, user?.role, segments, router]);

  if (isLoading) return null;

  return (
    <ThemeProvider
      value={colorScheme === "dark" ? DarkTheme : DefaultTheme}
    >
      <AnimatedSplashOverlay />

      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="staff" />
        <Stack.Screen name="admin" />
        <Stack.Screen name="booking/[id]" />
        <Stack.Screen name="restaurant/[id]" />
        <Stack.Screen name="reservation/[id]" />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}
