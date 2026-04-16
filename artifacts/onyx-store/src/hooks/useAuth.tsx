import { createContext, useContext, useState, ReactNode } from "react";
import { ensureRewardsAccount } from "@/lib/rewards";

export interface AuthUser {
  name: string;
  phone?: string;
  email?: string;
  isAdmin?: boolean;
  registeredAt?: string;
}

interface StoredUser {
  name: string;
  phone?: string;
  email?: string;
  password: string;
  registeredAt: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (user: AuthUser) => void;
  logout: () => void;
  updateUser: (updates: Partial<Pick<AuthUser, "name" | "phone" | "email">>) => void;
  showAuthModal: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  pendingAction: (() => void) | null;
  requireAuth: (action: () => void) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

const REGISTRY_KEY = "onyx_users_registry_v2";
const PHONE_INDEX_KEY = "onyx_phone_index";
const EMAIL_INDEX_KEY = "onyx_email_index";

function loadRegistry(): Record<string, StoredUser> {
  try { return JSON.parse(localStorage.getItem(REGISTRY_KEY) || "{}"); } catch { return {}; }
}

function saveRegistry(reg: Record<string, StoredUser>) {
  localStorage.setItem(REGISTRY_KEY, JSON.stringify(reg));
}

function loadPhoneIndex(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(PHONE_INDEX_KEY) || "{}"); } catch { return {}; }
}

function loadEmailIndex(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(EMAIL_INDEX_KEY) || "{}"); } catch { return {}; }
}

function saveIndexes(reg: Record<string, StoredUser>) {
  const phoneIdx: Record<string, string> = {};
  const emailIdx: Record<string, string> = {};
  for (const [id, user] of Object.entries(reg)) {
    if (user.phone) phoneIdx[user.phone.replace(/\s/g, "")] = id;
    if (user.email) emailIdx[user.email.toLowerCase()] = id;
  }
  localStorage.setItem(PHONE_INDEX_KEY, JSON.stringify(phoneIdx));
  localStorage.setItem(EMAIL_INDEX_KEY, JSON.stringify(emailIdx));
}

export function isPhoneTaken(phone: string): boolean {
  const cleaned = phone.replace(/\s/g, "");
  return !!loadPhoneIndex()[cleaned];
}

export function isEmailTaken(email: string): boolean {
  return !!loadEmailIndex()[email.toLowerCase()];
}

export function registerUser(data: { name: string; phone?: string; email?: string; password: string }): { ok: boolean; error?: string } {
  const registry = loadRegistry();
  const phone = data.phone?.replace(/\s/g, "");
  const email = data.email?.toLowerCase();

  if (phone && isPhoneTaken(phone)) return { ok: false, error: "رقم الهاتف مسجل مسبقاً بحساب آخر" };
  if (email && isEmailTaken(email)) return { ok: false, error: "البريد الإلكتروني مسجل مسبقاً بحساب آخر" };

  const userId = `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const stored: StoredUser = {
    name: data.name.trim(),
    phone,
    email,
    password: data.password,
    registeredAt: new Date().toISOString(),
  };
  registry[userId] = stored;
  saveRegistry(registry);
  saveIndexes(registry);
  return { ok: true };
}

export function loginWithCredentials(identifier: string, password: string): { ok: boolean; user?: AuthUser; error?: string } {
  const registry = loadRegistry();
  const cleaned = identifier.replace(/\s/g, "");

  let found: [string, StoredUser] | undefined;

  if (cleaned.includes("@")) {
    const id = loadEmailIndex()[cleaned.toLowerCase()];
    if (id && registry[id]) found = [id, registry[id]];
  } else {
    const id = loadPhoneIndex()[cleaned];
    if (id && registry[id]) found = [id, registry[id]];
  }

  if (!found) return { ok: false, error: "لا يوجد حساب بهذا الرقم أو البريد الإلكتروني" };
  if (found[1].password !== password) return { ok: false, error: "كلمة المرور غير صحيحة" };

  const [, storedUser] = found;
  return {
    ok: true,
    user: {
      name: storedUser.name,
      phone: storedUser.phone,
      email: storedUser.email,
      registeredAt: storedUser.registeredAt,
    },
  };
}

export function resetPassword(identifier: string, newPassword: string): { ok: boolean; error?: string } {
  const registry = loadRegistry();
  const cleaned = identifier.replace(/\s/g, "");
  let userId: string | undefined;

  if (cleaned.includes("@")) {
    userId = loadEmailIndex()[cleaned.toLowerCase()];
  } else {
    userId = loadPhoneIndex()[cleaned];
  }

  if (!userId || !registry[userId]) return { ok: false, error: "لا يوجد حساب بهذا الرقم أو البريد الإلكتروني" };

  registry[userId].password = newPassword;
  saveRegistry(registry);
  return { ok: true };
}

export function updateStoredUser(phone: string | undefined, email: string | undefined, updates: { name?: string; phone?: string; email?: string }): { ok: boolean; error?: string } {
  const registry = loadRegistry();
  const identifier = (phone || email || "").replace(/\s/g, "");
  let userId: string | undefined;

  if (phone) userId = loadPhoneIndex()[phone.replace(/\s/g, "")];
  else if (email) userId = loadEmailIndex()[email.toLowerCase()];

  if (!userId || !registry[userId]) return { ok: false, error: "الحساب غير موجود" };

  const current = registry[userId];

  if (updates.phone && updates.phone !== current.phone) {
    if (isPhoneTaken(updates.phone)) return { ok: false, error: "رقم الهاتف مسجل مسبقاً" };
  }
  if (updates.email && updates.email.toLowerCase() !== current.email) {
    if (isEmailTaken(updates.email)) return { ok: false, error: "البريد الإلكتروني مسجل مسبقاً" };
  }

  if (updates.name) current.name = updates.name.trim();
  if (updates.phone) current.phone = updates.phone.replace(/\s/g, "");
  if (updates.email) current.email = updates.email.toLowerCase();

  registry[userId] = current;
  saveRegistry(registry);
  saveIndexes(registry);
  return { ok: true };
}

export function ensureUserInRegistry(user: AuthUser) {
  if (user.isAdmin) return;
  const identifier = (user.phone || user.email || "").replace(/\s/g, "");
  if (!identifier) return;
  const registry = loadRegistry();
  const existsPhone = user.phone ? loadPhoneIndex()[user.phone.replace(/\s/g, "")] : undefined;
  const existsEmail = user.email ? loadEmailIndex()[user.email.toLowerCase()] : undefined;
  if (existsPhone || existsEmail) return;

  const userId = `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  registry[userId] = {
    name: user.name,
    phone: user.phone?.replace(/\s/g, ""),
    email: user.email?.toLowerCase(),
    password: "",
    registeredAt: user.registeredAt || new Date().toISOString(),
  };
  saveRegistry(registry);
  saveIndexes(registry);
}

export function getAllUsers(): AuthUser[] {
  const registry = loadRegistry();
  return Object.values(registry).map(u => ({ name: u.name, phone: u.phone, email: u.email, registeredAt: u.registeredAt }));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const stored = localStorage.getItem("onyx_user");
      return stored ? JSON.parse(stored) : null;
    } catch { return null; }
  });
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const login = (u: AuthUser) => {
    setUser(u);
    localStorage.setItem("onyx_user", JSON.stringify(u));
    ensureUserInRegistry(u);
    if (!u.isAdmin) ensureRewardsAccount(u);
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

  const updateUser = (updates: Partial<Pick<AuthUser, "name" | "phone" | "email">>) => {
    if (!user) return;
    const next = { ...user, ...updates };
    setUser(next);
    localStorage.setItem("onyx_user", JSON.stringify(next));
  };

  const openAuthModal = () => setShowAuthModal(true);
  const closeAuthModal = () => {
    setShowAuthModal(false);
    setPendingAction(null);
  };

  const requireAuth = (action: () => void) => {
    if (user) { action(); }
    else { setPendingAction(() => action); setShowAuthModal(true); }
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout, updateUser, showAuthModal, openAuthModal, closeAuthModal, pendingAction, requireAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
