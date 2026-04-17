const VISIT_KEY = "onyx_visit_count";
const LAST_VISIT_KEY = "onyx_last_visit";
const PRODUCT_VIEWS_KEY = "onyx_product_views";
const SESSION_START_KEY = "onyx_session_start";
const ABANDONED_CART_KEY = "onyx_abandoned_cart_notified";
const CART_MODIFIED_KEY = "onyx_cart_last_modified";

export function trackVisit(): number {
  const count = parseInt(localStorage.getItem(VISIT_KEY) || "0") + 1;
  localStorage.setItem(VISIT_KEY, String(count));
  localStorage.setItem(LAST_VISIT_KEY, Date.now().toString());
  if (!sessionStorage.getItem(SESSION_START_KEY)) {
    sessionStorage.setItem(SESSION_START_KEY, Date.now().toString());
  }
  return count;
}

export function getVisitCount(): number {
  return parseInt(localStorage.getItem(VISIT_KEY) || "0");
}

export function trackProductView(productId: number) {
  try {
    const raw = localStorage.getItem(PRODUCT_VIEWS_KEY) || "{}";
    const views: Record<number, number> = JSON.parse(raw);
    views[productId] = (views[productId] || 0) + 1;
    localStorage.setItem(PRODUCT_VIEWS_KEY, JSON.stringify(views));
    return views[productId];
  } catch {
    return 1;
  }
}

export function getProductViewCount(productId: number): number {
  try {
    const raw = localStorage.getItem(PRODUCT_VIEWS_KEY) || "{}";
    return JSON.parse(raw)[productId] || 0;
  } catch {
    return 0;
  }
}

export function getSessionSeconds(): number {
  const start = parseInt(sessionStorage.getItem(SESSION_START_KEY) || "0");
  if (!start) return 0;
  return Math.floor((Date.now() - start) / 1000);
}

export function markCartModified() {
  localStorage.setItem(CART_MODIFIED_KEY, Date.now().toString());
}

export function getAbandonedCartAge(): number | null {
  const t = localStorage.getItem(CART_MODIFIED_KEY);
  if (!t) return null;
  return Math.floor((Date.now() - parseInt(t)) / 1000 / 60);
}

export function hasAbandonedCartBeenNotified(): boolean {
  return localStorage.getItem(ABANDONED_CART_KEY) === "1";
}

export function markAbandonedCartNotified() {
  localStorage.setItem(ABANDONED_CART_KEY, "1");
}

export function resetAbandonedCartNotification() {
  localStorage.removeItem(ABANDONED_CART_KEY);
  localStorage.removeItem(CART_MODIFIED_KEY);
}
