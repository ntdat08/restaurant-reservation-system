import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  staffReservations,
  StaffReservation,
  StaffReservationStatus,
} from "@/data/staff-reservations";

const STORAGE_KEY = "@restaurant_staff_reservations_v1";

export async function getStaffReservations(): Promise<StaffReservation[]> {
  try {
    const storedData = await AsyncStorage.getItem(STORAGE_KEY);

    if (storedData) {
      return JSON.parse(storedData) as StaffReservation[];
    }

    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(staffReservations)
    );

    return staffReservations;
  } catch (error) {
    console.error("Lỗi tải danh sách đặt bàn Staff:", error);
    return staffReservations;
  }
}

export async function getStaffReservationById(
  id: string
): Promise<StaffReservation | undefined> {
  const reservations = await getStaffReservations();
  return reservations.find((item) => item.id === id);
}

export async function updateStaffReservationStatus(
  id: string,
  status: StaffReservationStatus
): Promise<StaffReservation[]> {
  const reservations = await getStaffReservations();

  const updatedReservations = reservations.map((item) => {
    if (item.id !== id) return item;

    return {
      ...item,
      status,
    };
  });

  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(updatedReservations)
  );

  return updatedReservations;
}