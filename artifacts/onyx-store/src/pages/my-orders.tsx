import { useState, useEffect } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Package, ArrowRight, Clock, Truck, CheckCircle, XCircle, ShoppingBag } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { getOrdersByUser, type SavedOrder, ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from "@/lib/orders";

const STATUS_ICONS: Record<string, React.ReactNode> = {
  pending:    <Clock size={20} className="text-yellow-500" />,
  processing: <Package size={20} className="text-blue-500" />,
  shipped:    <Truck size={20} className="text-purple-500" />,
  confirmed:  <CheckCircle size={20} className="text-green-500" />,
  cancelled:  <XCircle size={20} className="text-red-500" />,
};

const STEPS = ["pending", "processing", "shipped", "confirmed"] as const;
const STEP_LABELS = ["تم الاستلام", "قيد التجهيز", "تم الشحن", "مكتمل"];

function OrderProgress({ status }: { status: SavedOrder["status"] }) {
  if (status === "cancelled") return null;
  const currentStep = STEPS.indexOf(status as typeof STEPS[number]);
  return (
    <div className="flex items-center gap-1 mt-4">
      {STEPS.map((step, i) => (
        <div key={step} className="flex items-center flex-1">
          <div className="flex flex-col items-center gap-1 flex-1">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black border-2 transition-all ${
              i <= currentStep
                ? "bg-black border-black text-white"
                : "bg-white border-gray-200 text-gray-300"
            }`}>
              {i < currentStep ? "✓" : i + 1}
            </div>
            <span className={`text-[9px] font-bold text-center leading-tight ${i <= currentStep ? "text-black" : "text-gray-300"}`}>
              {STEP_LABELS[i]}
            </span>
          </div>
          {i < STEPS.length - 1 && (
            <div className={`h-0.5 flex-1 mb-4 transition-all ${i < currentStep ? "bg-black" : "bg-gray-100"}`} />
          )}
        </div>
      ))}
    </div>
  );
}

export default function MyOrders() {
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const [orders, setOrders] = useState<SavedOrder[]>([]);
  const [selected, setSelected] = useState<SavedOrder | null>(null);

  useEffect(() => {
    if (user) {
      setOrders(getOrdersByUser(user.phone, user.email));
    }
  }, [user]);

  useEffect(() => {
    const refresh = () => {
      if (!user) return;
      const updated = getOrdersByUser(user.phone, user.email);
      setOrders(updated);
      setSelected(current => current ? updated.find(order => order.id === current.id) || current : null);
    };
    window.addEventListener("onyx_orders_updated", refresh);
    window.addEventListener("onyx_order_placed", refresh);
    return () => {
      window.removeEventListener("onyx_orders_updated", refresh);
      window.removeEventListener("onyx_order_placed", refresh);
    };
  }, [user]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-8" dir="rtl">
        <div className="text-center max-w-sm">
          <div className="w-20 h-20 bg-black rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Package size={36} className="text-white" />
          </div>
          <h1 className="text-2xl font-black text-black mb-3">تتبع طلباتك</h1>
          <p className="text-gray-500 mb-8">سجّل دخولك لعرض حالة طلباتك</p>
          <button
            onClick={openAuthModal}
            className="bg-black text-white font-black px-10 py-4 hover:bg-gray-800 transition-colors tracking-wider"
          >
            تسجيل الدخول
          </button>
        </div>
      </div>
    );
  }

  if (selected) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4" dir="rtl">
        <div className="max-w-xl mx-auto">
          <button
            onClick={() => setSelected(null)}
            className="flex items-center gap-2 text-gray-500 hover:text-black text-sm font-bold mb-6 transition-colors"
          >
            <ArrowRight size={16} />
            رجوع إلى الطلبات
          </button>

          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-gray-400 font-mono mb-1">{selected.id}</p>
                  <p className="text-sm text-gray-500">{new Date(selected.createdAt).toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" })}</p>
                </div>
                <span className={`text-xs font-black px-3 py-1.5 rounded-full ${ORDER_STATUS_COLORS[selected.status]}`}>
                  {ORDER_STATUS_LABELS[selected.status]}
                </span>
              </div>

              <OrderProgress status={selected.status} />
            </div>

            <div className="p-6 space-y-5">
              <div>
                <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-3">الطلب</p>
                {selected.isCart && selected.cartItems ? (
                  <div className="space-y-3">
                    {selected.cartItems.map((item, i) => (
                      <div key={i} className="flex justify-between items-start py-2 border-b border-gray-50 last:border-0">
                        <div>
                          <p className="font-bold text-gray-900 text-sm">{item.name}</p>
                          <p className="text-gray-400 text-xs mt-0.5">{item.size} · {item.color} · الكمية: {item.quantity}</p>
                        </div>
                        <p className="font-bold text-gray-900 text-sm whitespace-nowrap">{(item.price * item.quantity).toLocaleString()} EGP</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-2">
                    <p className="font-bold text-gray-900">{selected.productName}</p>
                    <p className="text-gray-400 text-sm mt-0.5">{selected.size} · {selected.color} · الكمية: {selected.quantity}</p>
                  </div>
                )}
              </div>

              <div>
                <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-2">عنوان التوصيل</p>
                <p className="font-bold text-gray-900">{selected.governorate}</p>
                <p className="text-gray-500 text-sm mt-0.5">{selected.address}</p>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                <span className="text-gray-500 font-bold">الإجمالي</span>
                <div className="text-left">
                  {selected.discountAmount ? (
                    <p className="text-xs font-bold text-green-600 mb-1">خصم {selected.couponCode}: -{selected.discountAmount.toLocaleString()} EGP</p>
                  ) : null}
                  <span className="text-2xl font-black text-black">{selected.total.toLocaleString()} EGP</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4" dir="rtl">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <p className="text-xs font-black tracking-widest text-gray-400 uppercase mb-1">حسابي</p>
          <h1 className="text-3xl font-black text-black">طلباتي</h1>
          {user && <p className="text-gray-500 mt-1">مرحباً، {user.name}</p>}
        </div>

        {orders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center">
            <ShoppingBag size={48} className="mx-auto text-gray-200 mb-4" />
            <h2 className="text-xl font-black text-gray-900 mb-2">لا توجد طلبات بعد</h2>
            <p className="text-gray-400 mb-8">ابدأ التسوق الآن واستمتع بأفضل المنتجات</p>
            <Link href="/shop">
              <button className="bg-black text-white font-black px-10 py-3 hover:bg-gray-800 transition-colors tracking-wider">
                تسوق الآن
              </button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map(order => (
              <motion.button
                key={order.id}
                onClick={() => setSelected(order)}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full bg-white rounded-2xl border border-gray-100 p-5 text-right hover:shadow-md transition-all"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex-shrink-0">
                      {STATUS_ICONS[order.status]}
                    </div>
                    <div>
                      <p className="font-black text-gray-900 text-sm line-clamp-1">{order.productName}</p>
                      <p className="text-gray-400 text-xs mt-0.5">{new Date(order.createdAt).toLocaleDateString("ar-EG")}</p>
                      <p className="text-xs text-gray-400 font-mono mt-1">{order.id}</p>
                    </div>
                  </div>
                  <div className="text-left flex-shrink-0">
                    <p className="font-black text-gray-900">{order.total.toLocaleString()} EGP</p>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full mt-1 inline-block ${ORDER_STATUS_COLORS[order.status]}`}>
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
                  </div>
                </div>
                <OrderProgress status={order.status} />
              </motion.button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
