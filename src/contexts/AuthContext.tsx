import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

import {
  AuthUser,
  getCurrentUser,
  getStoredToken,
  login as loginService,
  logout as logoutService,
  register as registerService,
} from "@/services/auth.service";

interface LoginData {
  email: string;
  password: string;
}

interface RegisterData {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (data: LoginData) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const response = await getCurrentUser();

    const currentUser =
      response?.data?.user ??
      response?.data ??
      response?.user;

    if (!currentUser) {
      throw new Error("Không tìm thấy thông tin người dùng.");
    }

    setUser(currentUser);
  }, []);

  // Kiểm tra token khi mở ứng dụng
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const token = await getStoredToken();

        if (token) {
          await refreshUser();
        }
      } catch {
        try { await logoutService(); } catch { /* local token already cleared */ }
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, [refreshUser]);

  const login = async (data: LoginData) => {
    const result = await loginService(data);

    if (result.user) {
      setUser(result.user);
    } else {
      await refreshUser();
    }
  };

  const register = async (data: RegisterData) => {
    await registerService(data);
  };

  const logout = async () => {
    try { await logoutService(); } finally { setUser(null); }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth phải được sử dụng bên trong AuthProvider.");
  }

  return context;
}
