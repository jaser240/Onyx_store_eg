export type OrderStatus = "pending" | "processing" | "shipped" | "confirmed" | "cancelled";

export interface SavedOrder {
  id: string;
  userName: string;
  userPhone?: string;
  userEmail?: string;
  productName: string;
  size: string;
  color: string;
  quantity: number;
  price: number;
  subtotal?: number;
  couponCode?: string;
  discountPercent?: number;
  discountAmount?: number;
  pointsRedeemed?: number;
  pointsDiscount?: number;
  pointsEarned?: number;
  pointsConfirmed?: boolean;
  depositAmount?: number;
  referrerId?: string;
  affiliateName?: string;
  affiliateCommission?: number;
  total: number;
  governorate: string;
  address: string;
  isCart: boolean;
  cartItems?: Array<{ name: string; size: string; color: string; quantity: number; price: number }>;
  createdAt: string;
  status: OrderStatus;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "تم الاستلام",
  processing: "قيد التجهيز",
  shipped: "تم الشحن",
  confirmed: "مكتمل",
  cancelled: "ملغي",
};

export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  processing: "bg-blue-100 text-blue-700",
  shipped: "bg-purple-100 text-purple-700",
  confirmed: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
};

export function saveOrder(order: Omit<SavedOrder, "id" | "createdAt" | "status">): SavedOrder | null {
  try {
    const orders = getAllOrders();
    const newOrder: SavedOrder = {
      ...order,
      id: `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt: new Date().toISOString(),
      status: "pending",
      pointsConfirmed: false,
    };
    orders.unshift(newOrder);
    localStorage.setItem("onyx_orders_list", JSON.stringify(orders));
    localStorage.setItem("onyx_new_orders_flag", Date.now().toString());
    return newOrder;
  } catch {
    return null;
  }
}

export function getAllOrders(): SavedOrder[] {
  try {
    return JSON.parse(localStorage.getItem("onyx_orders_list") || "[]");
  } catch {
    return [];
  }
}

export function getOrdersByUser(phone?: string, email?: string): SavedOrder[] {
  if (!phone && !email) return [];
  return getAllOrders().filter(o =>
    (phone && o.userPhone === phone) || (email && o.userEmail === email)
  );
}

export function updateOrderStatus(id: string, status: OrderStatus) {
  try {
    const orders = getAllOrders();
    const updated = orders.map(o => o.id === id ? { ...o, status } : o);
    localStorage.setItem("onyx_orders_list", JSON.stringify(updated));
    window.dispatchEvent(new Event("onyx_orders_updated"));
  } catch {}
}

export function markOrderPointsConfirmed(id: string) {
  try {
    const orders = getAllOrders();
    const updated = orders.map(o => o.id === id ? { ...o, pointsConfirmed: true } : o);
    localStorage.setItem("onyx_orders_list", JSON.stringify(updated));
    window.dispatchEvent(new Event("onyx_orders_updated"));
  } catch {}
}

export function deleteOrder(id: string) {
  try {
    const orders = getAllOrders().filter(o => o.id !== id);
    localStorage.setItem("onyx_orders_list", JSON.stringify(orders));
    window.dispatchEvent(new Event("onyx_orders_updated"));
  } catch {}
}

export function getNewOrdersCount(): number {
  try {
    return parseInt(localStorage.getItem("onyx_new_orders_count") || "0", 10);
  } catch { return 0; }
}

export function clearNewOrdersFlag() {
  localStorage.removeItem("onyx_new_orders_flag");
  localStorage.removeItem("onyx_new_orders_count");
}
