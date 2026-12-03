import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ApiError, apiRequest } from "./api";
import type { User } from "./types";

type Credentials = { email: string; password: string };
type Registration = Credentials & { name: string; phone: string };

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  error: string | null;
  login: (credentials: Credentials) => Promise<void>;
  register: (registration: Registration) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshUser = useCallback(async () => {
    try {
      const result = await apiRequest<{ user: User | null }>("/auth/me");
      setUser(result.user);
      setError(null);
    } catch (requestError) {
      setUser(null);
      if (!(requestError instanceof ApiError && requestError.status === 401)) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not verify your account.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (credentials: Credentials) => {
    const result = await apiRequest<{ user: User }>("/auth/login", {
      method: "POST",
      body: credentials,
    });
    setUser(result.user);
    setError(null);
  }, []);

  const register = useCallback(async (registration: Registration) => {
    const result = await apiRequest<{ user: User }>("/auth/register", {
      method: "POST",
      body: registration,
    });
    setUser(result.user);
    setError(null);
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest<void>("/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({ user, loading, error, login, register, logout }),
    [user, loading, error, login, register, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }
  return context;
}
