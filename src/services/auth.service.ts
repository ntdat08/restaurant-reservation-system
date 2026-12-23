import api from "./api";
import { saveToken, getToken, removeToken } from "./token.service";

export interface AuthUser {
  _id?: string;
  id?: string;
  fullName: string;
  email: string;
  phone?: string;
  role: "customer" | "staff" | "admin";
  isActive?: boolean;
}

interface AuthResult {
  user?: AuthUser;
  token?: string;
  accessToken?: string;
}

interface RegisterData {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

interface LoginData {
  email: string;
  password: string;
}

function extractAuthResult(response: unknown): AuthResult {
  const root = response as Record<string, any>;
  const data = root?.data ?? root;

  return {
    user: data?.user ?? root?.user,
    token: data?.accessToken ?? data?.token ?? root?.accessToken ?? root?.token,
    accessToken:
      data?.accessToken ?? data?.token ?? root?.accessToken ?? root?.token,
  };
}

export const register = async (payload: RegisterData) => {
  const response = await api.post("/auth/register", payload);
  return response.data;
};

export const login = async (payload: LoginData) => {
  const response = await api.post("/auth/login", payload);

  const result = extractAuthResult(response.data);
  const token = result.accessToken ?? result.token;

  if (!token) {
    throw new Error("Không tìm thấy JWT token trong phản hồi API.");
  }

  await saveToken(token);

  return {
    user: result.user,
    token,
  };
};

export const getCurrentUser = async () => {
  const response = await api.get("/auth/me");
  return response.data;
};

export const logout = async () => {
  try {
    if (await getToken()) await api.post("/auth/logout");
  } finally {
    await removeToken();
  }
};

export const getStoredToken = async () => {
  return getToken();
};
