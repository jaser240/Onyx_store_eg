import type { AuthUser } from "@/hooks/useAuth";

const SETTINGS_KEY = "onyx_rewards_settings";
const ACCOUNTS_KEY = "onyx_rewards_accounts";
const TX_KEY = "onyx_rewards_transactions";
const PENDING_REF_KEY = "onyx_pending_referrer";

export interface RewardsSettings {
  pointsPerAmount: number;
  pointValue: number;
  welcomeBonus: number;
  affiliateCommissionPercent: number;
}

export interface RewardsAccount {
  userId: string;
  name: string;
  phone?: string;
  email?: string;
  points: number;
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  referralOrders: number;
  referralEarnings: number;
  referredBy?: string;
  createdAt: string;
  status?: "active" | "suspended";
  customCommissionPercent?: number;
  lastOrderAt?: string;
}

export interface RewardsTransaction {
  id: string;
  userId: string;
  orderId?: string;
  type: "welcome" | "earn" | "redeem" | "affiliate";
  points?: number;
  amount?: number;
  note: string;
  createdAt: string;
}

const DEFAULT_SETTINGS: RewardsSettings = {
  pointsPerAmount: 10,
  pointValue: 0.5,
  welcomeBonus: 50,
  affiliateCommissionPercent: 10,
};

export function getUserId(user?: Pick<AuthUser, "phone" | "email"> | null): string {
  return (user?.phone || user?.email || "").trim().toLowerCase();
}

function loadAccounts(): Record<string, RewardsAccount> {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveAccounts(accounts: Record<string, RewardsAccount>) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  window.dispatchEvent(new Event("onyx_rewards_updated"));
}

function loadTransactions(): RewardsTransaction[] {
  try {
    return JSON.parse(localStorage.getItem(TX_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveTransactions(transactions: RewardsTransaction[]) {
  localStorage.setItem(TX_KEY, JSON.stringify(transactions));
  window.dispatchEvent(new Event("onyx_rewards_updated"));
}

export function getRewardsSettings(): RewardsSettings {
  try {
    const stored = localStorage.getItem(SETTINGS_KEY);
    if (!stored) {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(DEFAULT_SETTINGS));
      return DEFAULT_SETTINGS;
    }
    return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function updateRewardsSettings(settings: RewardsSettings) {
  const next: RewardsSettings = {
    pointsPerAmount: Math.max(1, Number(settings.pointsPerAmount) || DEFAULT_SETTINGS.pointsPerAmount),
    pointValue: Math.max(0.1, Number(settings.pointValue) || DEFAULT_SETTINGS.pointValue),
    welcomeBonus: Math.max(0, Math.round(Number(settings.welcomeBonus) || 0)),
    affiliateCommissionPercent: Math.max(0, Math.min(100, Number(settings.affiliateCommissionPercent) || 0)),
  };
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event("onyx_rewards_updated"));
  return next;
}

export function captureReferralFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const ref = params.get("ref");
  if (ref) {
    localStorage.setItem(PENDING_REF_KEY, decodeURIComponent(ref).trim().toLowerCase());
  }
}

export function getPendingAffiliateName(): string {
  const refId = (localStorage.getItem(PENDING_REF_KEY) || "").trim().toLowerCase();
  if (!refId) return "";
  const accounts = loadAccounts();
  return accounts[refId]?.name || refId;
}

export function getPendingAffiliateId(): string {
  return (localStorage.getItem(PENDING_REF_KEY) || "").trim().toLowerCase();
}

export function ensureRewardsAccount(user: AuthUser): RewardsAccount | null {
  if (user.isAdmin) return null;
  const userId = getUserId(user);
  if (!userId) return null;
  const accounts = loadAccounts();
  const existing = accounts[userId];
  if (existing) {
    accounts[userId] = { ...existing, name: user.name, phone: user.phone, email: user.email };
    saveAccounts(accounts);
    return accounts[userId];
  }

  const settings = getRewardsSettings();
  const pendingReferrer = (localStorage.getItem(PENDING_REF_KEY) || "").trim().toLowerCase();
  const referredBy = pendingReferrer && pendingReferrer !== userId ? pendingReferrer : undefined;
  const account: RewardsAccount = {
    userId,
    name: user.name,
    phone: user.phone,
    email: user.email,
    points: settings.welcomeBonus,
    lifetimeEarned: settings.welcomeBonus,
    lifetimeRedeemed: 0,
    referralOrders: 0,
    referralEarnings: 0,
    referredBy,
    createdAt: new Date().toISOString(),
    status: "active",
  };
  accounts[userId] = account;
  saveAccounts(accounts);
  if (referredBy) localStorage.removeItem(PENDING_REF_KEY);
  if (settings.welcomeBonus > 0) {
    saveTransactions([
      {
        id: `RW-${Date.now()}-WELCOME`,
        userId,
        type: "welcome",
        points: settings.welcomeBonus,
        note: "هدية أول تسجيل",
        createdAt: new Date().toISOString(),
      },
      ...loadTransactions(),
    ]);
  }
  return account;
}

export function getRewardsAccount(user?: AuthUser | null): RewardsAccount | null {
  const userId = getUserId(user);
  if (!userId) return null;
  return loadAccounts()[userId] || (user ? ensureRewardsAccount(user) : null);
}

export function getAllRewardsAccounts(): RewardsAccount[] {
  return Object.values(loadAccounts()).sort((a, b) => b.referralEarnings - a.referralEarnings);
}

export function getRewardsTransactions(userId?: string): RewardsTransaction[] {
  const tx = loadTransactions();
  return userId ? tx.filter(t => t.userId === userId) : tx;
}

export function calculatePointsDiscount(pointsInput: number, subtotal: number, user?: AuthUser | null) {
  const account = getRewardsAccount(user);
  const settings = getRewardsSettings();
  const requested = Math.max(0, Math.floor(Number(pointsInput) || 0));
  const available = account?.points || 0;
  const maxByTotal = Math.floor(subtotal / settings.pointValue);
  const points = Math.min(requested, available, maxByTotal);
  return {
    points,
    discountAmount: Math.round(points * settings.pointValue),
    available,
    pointValue: settings.pointValue,
  };
}

export function processRewardsForOrder(params: {
  user: AuthUser | null;
  orderId: string;
  orderTotal: number;
  pointsRedeemed: number;
  pointsDiscount: number;
}) {
  if (!params.user) return;
  const account = ensureRewardsAccount(params.user);
  if (!account) return;
  const accounts = loadAccounts();
  const current = accounts[account.userId];
  const transactions = loadTransactions();

  if (transactions.some(t => t.orderId === params.orderId && t.type === "redeem")) return;

  const redeemed = Math.min(params.pointsRedeemed, current.points);
  current.points = Math.max(0, current.points - redeemed);
  current.lifetimeRedeemed += redeemed;
  current.lastOrderAt = new Date().toISOString();

  const newTransactions: RewardsTransaction[] = [];
  if (redeemed > 0) {
    newTransactions.push({
      id: `RW-${params.orderId}-REDEEM`,
      userId: current.userId,
      orderId: params.orderId,
      type: "redeem",
      points: -redeemed,
      amount: params.pointsDiscount,
      note: `استخدام ${redeemed} نقطة كخصم`,
      createdAt: new Date().toISOString(),
    });
  }
  accounts[current.userId] = current;
  saveAccounts(accounts);
  if (newTransactions.length > 0) {
    saveTransactions([...newTransactions, ...transactions]);
  }
}

export function confirmOrderPoints(params: {
  orderId: string;
  userId: string;
  pointsEarned: number;
}) {
  if (!params.userId || params.pointsEarned <= 0) return;
  const accounts = loadAccounts();
  const current = accounts[params.userId];
  if (!current) return;

  const transactions = loadTransactions();
  if (transactions.some(t => t.orderId === params.orderId && t.type === "earn")) return;

  current.points += params.pointsEarned;
  current.lifetimeEarned += params.pointsEarned;
  accounts[params.userId] = current;
  saveAccounts(accounts);
  saveTransactions([
    {
      id: `RW-${params.orderId}-EARN`,
      userId: params.userId,
      orderId: params.orderId,
      type: "earn",
      points: params.pointsEarned,
      note: `نقاط مكتسبة من طلب مؤكد`,
      createdAt: new Date().toISOString(),
    },
    ...transactions,
  ]);
}

export function processAffiliateForOrder(params: {
  buyer: AuthUser | null;
  orderId: string;
  orderTotal: number;
}) {
  const buyerId = getUserId(params.buyer);
  if (!buyerId) return null;
  const accounts = loadAccounts();
  const buyerAccount = accounts[buyerId];
  const referrerId = buyerAccount?.referredBy || "";
  if (!referrerId || referrerId === buyerId || !accounts[referrerId]) return null;

  const referrerAccount = accounts[referrerId];
  if (referrerAccount.status === "suspended") return null;

  const transactions = loadTransactions();
  if (transactions.some(t => t.orderId === params.orderId && t.type === "affiliate")) return null;

  const settings = getRewardsSettings();
  const commissionPercent = referrerAccount.customCommissionPercent ?? settings.affiliateCommissionPercent;
  const commission = Math.round(params.orderTotal * (commissionPercent / 100));
  accounts[referrerId] = {
    ...accounts[referrerId],
    referralOrders: accounts[referrerId].referralOrders + 1,
    referralEarnings: accounts[referrerId].referralEarnings + commission,
  };
  saveAccounts(accounts);
  saveTransactions([
    {
      id: `RW-${params.orderId}-AFF`,
      userId: referrerId,
      orderId: params.orderId,
      type: "affiliate",
      amount: commission,
      note: `عمولة من طلب ${buyerAccount?.name || buyerId}`,
      createdAt: new Date().toISOString(),
    },
    ...transactions,
  ]);
  return {
    referrerId,
    referrerName: referrerAccount.name,
    commission,
    percent: commissionPercent,
  };
}

export function setAffiliateStatus(userId: string, status: "active" | "suspended") {
  const accounts = loadAccounts();
  if (!accounts[userId]) return;
  accounts[userId] = { ...accounts[userId], status };
  saveAccounts(accounts);
}

export function resetAffiliateEarnings(userId: string) {
  const accounts = loadAccounts();
  if (!accounts[userId]) return;
  accounts[userId] = { ...accounts[userId], referralEarnings: 0, referralOrders: 0 };
  saveAccounts(accounts);
}

export function updateAffiliateCommission(userId: string, percent: number) {
  const accounts = loadAccounts();
  if (!accounts[userId]) return;
  const validPercent = Math.max(0, Math.min(100, Number(percent) || 0));
  accounts[userId] = { ...accounts[userId], customCommissionPercent: validPercent };
  saveAccounts(accounts);
}

export function adjustAffiliateEarnings(userId: string, amount: number) {
  const accounts = loadAccounts();
  if (!accounts[userId]) return;
  const current = accounts[userId];
  const newEarnings = Math.max(0, current.referralEarnings + Math.round(Number(amount) || 0));
  accounts[userId] = { ...current, referralEarnings: newEarnings };
  saveAccounts(accounts);
}

export function adminAdjustPoints(userId: string, delta: number, note: string) {
  const accounts = loadAccounts();
  if (!accounts[userId]) return;
  const current = accounts[userId];
  const rounded = Math.round(Number(delta) || 0);
  if (rounded === 0) return;
  const newPoints = Math.max(0, current.points + rounded);
  const newLifetime = rounded > 0 ? current.lifetimeEarned + rounded : current.lifetimeEarned;
  accounts[userId] = {
    ...current,
    points: newPoints,
    lifetimeEarned: newLifetime,
  };
  saveAccounts(accounts);
  const transactions = loadTransactions();
  saveTransactions([
    {
      id: `RW-${Date.now()}-ADMIN`,
      userId,
      type: "earn",
      points: rounded,
      note: note || (rounded > 0 ? `إضافة ${rounded} نقطة يدوياً` : `خصم ${Math.abs(rounded)} نقطة يدوياً`),
      createdAt: new Date().toISOString(),
    },
    ...transactions,
  ]);
}

export function getAffiliateLink(userId: string): string {
  const base = window.location.origin + (import.meta.env.BASE_URL || "/");
  return `${base}?ref=${encodeURIComponent(userId)}`;
}
