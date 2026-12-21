import AsyncStorage from "@react-native-async-storage/async-storage";

export type ReservationStatus =
  | "pending"
  | "confirmed"
  | "completed"
  | "cancelled";

export interface Reservation {
  id: string;
  restaurant: string;
  address: string;
  date: string;
  time: string;
  guests: number;
  table: string;
  status: ReservationStatus;
  note?: string;
  image?: string;
  createdAt?: string;
}

export type NewReservation = Omit<Reservation, "id" | "status"> & {
  status?: ReservationStatus;
};

const STORAGE_PREFIX = "@restaurant_reservations:";

const getStorageKey = (userId: string): string => {
  if (!userId) {
    throw new Error("Không tìm thấy ID người dùng.");
  }

  return `${STORAGE_PREFIX}${userId}`;
};

// Lấy toàn bộ đặt bàn của người dùng
export const getReservations = async (
  userId: string
): Promise<Reservation[]> => {
  const data = await AsyncStorage.getItem(getStorageKey(userId));

  if (!data) {
    return [];
  }

  const reservations = JSON.parse(data);

  if (!Array.isArray(reservations)) {
    throw new Error("Dữ liệu đặt bàn không hợp lệ.");
  }

  return reservations as Reservation[];
};

// Tạo đặt bàn mới
export const createReservation = async (
  userId: string,
  data: NewReservation
): Promise<Reservation> => {
  const reservations = await getReservations(userId);

  const newReservation: Reservation = {
    ...data,
    id: `RSV${Date.now()}`,
    status: data.status ?? "pending",
    createdAt: new Date().toISOString(),
  };

  await AsyncStorage.setItem(
    getStorageKey(userId),
    JSON.stringify([newReservation, ...reservations])
  );

  return newReservation;
};

// Lấy thông tin một đặt bàn
export const getReservationById = async (
  userId: string,
  reservationId: string
): Promise<Reservation | null> => {
  const reservations = await getReservations(userId);

  return (
    reservations.find((item) => item.id === reservationId) ?? null
  );
};

// Cập nhật trạng thái đặt bàn
export const updateReservationStatus = async (
  userId: string,
  reservationId: string,
  status: ReservationStatus
): Promise<boolean> => {
  const reservations = await getReservations(userId);

  const index = reservations.findIndex(
    (item) => item.id === reservationId
  );

  if (index === -1) {
    return false;
  }

  reservations[index] = {
    ...reservations[index],
    status,
  };

  await AsyncStorage.setItem(
    getStorageKey(userId),
    JSON.stringify(reservations)
  );

  return true;
};
export const initializeReservations = async (
  userId: string,
  initialReservations: Reservation[]
): Promise<Reservation[]> => {
  const key = getStorageKey(userId);

  const existingData = await AsyncStorage.getItem(key);

  // Nếu tài khoản đã có dữ liệu thì giữ nguyên, không khởi tạo lại.
  if (existingData !== null) {
    return getReservations(userId);
  }

  // Nếu chưa có dữ liệu thì lưu danh sách mẫu ban đầu.
  await AsyncStorage.setItem(
    key,
    JSON.stringify(initialReservations)
  );

  return initialReservations;
};
