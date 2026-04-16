const COUPONS_KEY = "onyx_coupons";

export interface Coupon {
  id: string;
  code: string;
  discountPercent: number;
  expiresAt: string;
  maxUses: number;
  usedCount: number;
  active: boolean;
  createdAt: string;
}

export interface CouponValidation {
  valid: boolean;
  message: string;
  coupon?: Coupon;
  discountAmount: number;
  finalTotal: number;
}

const DEFAULT_COUPONS: Coupon[] = [
  {
    id: "CPN-ONYX10",
    code: "ONYX10",
    discountPercent: 10,
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    maxUses: 100,
    usedCount: 0,
    active: true,
    createdAt: new Date().toISOString(),
  },
];

function normalizeCode(code: string) {
  return code.trim().toUpperCase().replace(/\s+/g, "");
}

function loadCoupons(): Coupon[] {
  try {
    const raw = localStorage.getItem(COUPONS_KEY);
    if (!raw) {
      localStorage.setItem(COUPONS_KEY, JSON.stringify(DEFAULT_COUPONS));
      return DEFAULT_COUPONS;
    }
    return JSON.parse(raw) as Coupon[];
  } catch {
    return DEFAULT_COUPONS;
  }
}

function saveCoupons(coupons: Coupon[]) {
  localStorage.setItem(COUPONS_KEY, JSON.stringify(coupons));
  window.dispatchEvent(new Event("onyx_coupons_updated"));
}

export function getAllCoupons(): Coupon[] {
  return loadCoupons().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function createCoupon(data: Pick<Coupon, "code" | "discountPercent" | "expiresAt" | "maxUses">): Coupon {
  const coupons = loadCoupons();
  const code = normalizeCode(data.code);
  if (!code) throw new Error("كود الخصم مطلوب");
  if (coupons.some(c => c.code === code)) throw new Error("كود الخصم موجود بالفعل");
  if (data.discountPercent <= 0 || data.discountPercent > 100) throw new Error("نسبة الخصم يجب أن تكون بين 1 و 100");
  if (data.maxUses <= 0) throw new Error("عدد مرات الاستخدام يجب أن يكون أكبر من صفر");

  const coupon: Coupon = {
    id: `CPN-${Date.now()}`,
    code,
    discountPercent: Math.round(data.discountPercent),
    expiresAt: data.expiresAt,
    maxUses: Math.round(data.maxUses),
    usedCount: 0,
    active: true,
    createdAt: new Date().toISOString(),
  };
  saveCoupons([coupon, ...coupons]);
  return coupon;
}

export function deleteCoupon(id: string) {
  saveCoupons(loadCoupons().filter(c => c.id !== id));
}

export function toggleCouponActive(id: string) {
  saveCoupons(loadCoupons().map(c => c.id === id ? { ...c, active: !c.active } : c));
}

export function validateCoupon(codeInput: string, subtotal: number): CouponValidation {
  const code = normalizeCode(codeInput);
  if (!code) {
    return { valid: false, message: "اكتب كود الخصم أولاً", discountAmount: 0, finalTotal: subtotal };
  }

  const coupon = loadCoupons().find(c => c.code === code);
  if (!coupon || !coupon.active) {
    return { valid: false, message: "كود الخصم غير صحيح", discountAmount: 0, finalTotal: subtotal };
  }

  if (new Date(coupon.expiresAt).getTime() < Date.now()) {
    return { valid: false, message: "انتهت مدة كود الخصم", discountAmount: 0, finalTotal: subtotal };
  }

  if (coupon.usedCount >= coupon.maxUses) {
    return { valid: false, message: "تم استهلاك عدد استخدامات الكود", discountAmount: 0, finalTotal: subtotal };
  }

  const discountAmount = Math.round(subtotal * (coupon.discountPercent / 100));
  return {
    valid: true,
    message: `تم تطبيق خصم ${coupon.discountPercent}%`,
    coupon,
    discountAmount,
    finalTotal: Math.max(0, subtotal - discountAmount),
  };
}

export function redeemCoupon(codeInput: string): Coupon | null {
  const code = normalizeCode(codeInput);
  const coupons = loadCoupons();
  const coupon = coupons.find(c => c.code === code);
  if (!coupon) return null;
  if (!validateCoupon(code, 1).valid) return null;
  const updatedCoupon = { ...coupon, usedCount: coupon.usedCount + 1 };
  saveCoupons(coupons.map(c => c.id === coupon.id ? updatedCoupon : c));
  return updatedCoupon;
}