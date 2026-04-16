import { createContext, useContext, useState, ReactNode } from "react";
import { ensureRewardsAccount } from "@/lib/rewards";

export interface AuthUser {
  name: string;
  phone?: string;
  email?: string;
  isAdmin?: boolean;
  registeredAt?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (user: AuthUser) => void;
  logout: () => void;
  showAuthModal: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  pendingAction: (() => void) | null;
  requireAuth: (action: () => void) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function registerUser(user: AuthUser) {
  if (user.isAdmin) return;
  try {
    const key = user.phone || user.email || "";
    const existing = JSON.parse(localStorage.getItem("onyx_users_registry") || "{}");
    if (!existing[key]) {
      existing[key] = { ...user, registeredAt: new Date().toISOString() };
      localStorage.setItem("onyx_users_registry", JSON.stringify(existing));
    }
    ensureRewardsAccount(user);
  } catch {}
}

export function getAllUsers(): AuthUser[] {
  try {
    const registry = JSON.parse(localStorage.getItem("onyx_users_registry") || "{}");
    return Object.values(registry) as AuthUser[];
  } catch {
    return [];
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const stored = localStorage.getItem("onyx_user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const login = (u: AuthUser) => {
    setUser(u);
    localStorage.setItem("onyx_user", JSON.stringify(u));
    registerUser(u);
    ensureRewardsAccount(u);
    setShowAuthModal(false);
    if (pendingAction) {
      const action = pendingAction;
      setPendingAction(null);
      setTimeout(action, 100);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("onyx_user");
    localStorage.removeItem("onyx_admin_auth");
  };

  const openAuthModal = () => setShowAuthModal(true);
  const closeAuthModal = () => {
    setShowAuthModal(false);
    setPendingAction(null);
  };

  const requireAuth = (action: () => void) => {
    if (user) {
      action();
    } else {
      setPendingAction(() => action);
      setShowAuthModal(true);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout, showAuthModal, openAuthModal, closeAuthModal, pendingAction, requireAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
