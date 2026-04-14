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
  total: number;
  governorate: string;
  address: string;
  isCart: boolean;
  cartItems?: Array<{ name: string; size: string; color: string; quantity: number; price: number }>;
  createdAt: string;
  status: "pending" | "confirmed" | "cancelled";
}

export function saveOrder(order: Omit<SavedOrder, "id" | "createdAt" | "status">) {
  try {
    const orders = getAllOrders();
    const newOrder: SavedOrder = {
      ...order,
      id: `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt: new Date().toISOString(),
      status: "pending",
    };
    orders.unshift(newOrder);
    localStorage.setItem("onyx_orders_list", JSON.stringify(orders));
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

export function updateOrderStatus(id: string, status: SavedOrder["status"]) {
  try {
    const orders = getAllOrders();
    const updated = orders.map(o => o.id === id ? { ...o, status } : o);
    localStorage.setItem("onyx_orders_list", JSON.stringify(updated));
  } catch {}
}

export function deleteOrder(id: string) {
  try {
    const orders = getAllOrders().filter(o => o.id !== id);
    localStorage.setItem("onyx_orders_list", JSON.stringify(orders));
  } catch {}
}
