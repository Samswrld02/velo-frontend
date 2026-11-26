"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import type { User } from "@/api/types";
import { login as apiLogin, logout as apiLogout, getMe } from "@/api/auth";
import {
  submitTwoFactorChallenge,
  type TwoFactorChallenge,
} from "@/api/twoFactor";

interface AuthContextValue {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  /** Resolves with twoFactor: true when a 2FA code is still needed. */
  login: (email: string, password: string) => Promise<{ twoFactor: boolean }>;
  completeTwoFactorLogin: (challenge: TwoFactorChallenge) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    getMe()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await apiLogin(email, password);
      if (result.twoFactor) {
        return { twoFactor: true };
      }

      setUser(result.user);
      router.push("/dashboard");
      return { twoFactor: false };
    },
    [router],
  );

  const completeTwoFactorLogin = useCallback(
    async (challenge: TwoFactorChallenge) => {
      await submitTwoFactorChallenge(challenge);
      setUser(await getMe());
      router.push("/dashboard");
    },
    [router],
  );

  const logout = useCallback(async () => {
    await apiLogout();
    setUser(null);
    router.push("/login");
  }, [router]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin: user?.is_admin ?? false,
        loading,
        login,
        completeTwoFactorLogin,
        logout,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
