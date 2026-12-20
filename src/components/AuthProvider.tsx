"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
  useCallback,
} from "react";

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  role: "customer" | "admin" | "staff";
  emailVerified?: boolean;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // ── Validate session against server ─────────────────────────────
  // The signed, httpOnly server cookie is the only authentication credential.
  const validateSession = useCallback(async (): Promise<User | null> => {
    try {
      const res = await fetch("/api/auth/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },

        // Always send cookies
        credentials: "include",
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (data.valid && data.user) return data.user as User;
      return null;
    } catch {
      // A network error is not proof of authentication. Fail closed; the next
      // refresh can validate the signed server cookie again.
      return null;
    }
  }, []);

  // ── Bootstrap auth on mount ──────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        // Only the signed, httpOnly cookie can establish a session.
        const cookieUser = await validateSession();
        setUser(cookieUser);
      } catch {
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    })();
  }, [validateSession]);

  // ── Login ────────────────────────────────────────────────────────
  const login = useCallback(async (email: string, password: string): Promise<User> => {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      credentials: "include",
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error ?? "Invalid email or password");
    const loggedIn = json.data as User;
    setUser(loggedIn);
    return loggedIn;
  }, []);

  // ── Logout ───────────────────────────────────────────────────────
  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } catch {
      // best-effort
    }
    setUser(null);
  }, []);

  // ── Refresh ──────────────────────────────────────────────────────
  const refreshUser = useCallback(async () => {
    if (!user) return;
    const updated = await validateSession();
    if (updated) {
      setUser(updated);
    } else {
      await logout();
    }
  }, [user, validateSession, logout]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAdmin: user?.role === "admin",
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
