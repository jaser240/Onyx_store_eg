import { useState, useEffect } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Package, ArrowRight, Clock, Truck, CheckCircle, XCircle, ShoppingBag } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { getOrdersByUser, type SavedOrder, ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from "@/lib/orders";
import { getRewardsAccount, getRewardsSettings, getRewardsTransactions, getUserId, type RewardsAccount } from "@/lib/rewards";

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
  const [rewards, setRewards] = useState<RewardsAccount | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (user) {
      setOrders(getOrdersByUser(user.phone, user.email));
      setRewards(getRewardsAccount(user));
    }
  }, [user]);

  useEffect(() => {
    const refresh = () => {
      if (!user) return;
      const updated = getOrdersByUser(user.phone, user.email);
      setOrders(updated);
      setRewards(getRewardsAccount(user));
      setSelected(current => current ? updated.find(order => order.id === current.id) || current : null);
    };
    window.addEventListener("onyx_orders_updated", refresh);
    window.addEventListener("onyx_order_placed", refresh);
    window.addEventListener("onyx_rewards_updated", refresh);
    return () => {
      window.removeEventListener("onyx_orders_updated", refresh);
      window.removeEventListener("onyx_order_placed", refresh);
      window.removeEventListener("onyx_rewards_updated", refresh);
    };
  }, [user]);

  const settings = getRewardsSettings();
  const userId = getUserId(user);
  const referralLink = userId ? `${window.location.origin}${import.meta.env.BASE_URL || "/"}?ref=${encodeURIComponent(userId)}` : "";
  const recentRewards = userId ? getRewardsTransactions(userId).slice(0, 4) : [];

  const copyReferralLink = async () => {
    if (!referralLink) return;
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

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
                  {selected.pointsDiscount ? (
                    <p className="text-xs font-bold text-cyan-600 mb-1">نقاط مستخدمة: -{selected.pointsDiscount.toLocaleString()} EGP</p>
                  ) : null}
                  {selected.pointsEarned ? (
                    <p className="text-xs font-bold text-amber-600 mb-1">+{selected.pointsEarned} نقطة مكتسبة</p>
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

        <div className="grid md:grid-cols-2 gap-4 mb-8">
          <div className="bg-black text-white rounded-2xl p-6 overflow-hidden relative">
            <div className="absolute -left-10 -top-10 w-32 h-32 bg-white/10 rounded-full" />
            <p className="text-white/50 text-xs font-black uppercase tracking-widest mb-2">نقاطك الحالية</p>
            <p className="text-4xl font-black">{rewards?.points || 0}</p>
            <p className="text-white/60 text-sm mt-2">
              كل {settings.pointsPerAmount} جنيه = 1 نقطة · كل نقطة = {settings.pointValue} جنيه خصم
            </p>
            <div className="grid grid-cols-2 gap-3 mt-5 text-sm">
              <div className="bg-white/10 rounded-xl p-3">
                <p className="text-white/40 text-xs">مكتسبة</p>
                <p className="font-black">{rewards?.lifetimeEarned || 0}</p>
              </div>
              <div className="bg-white/10 rounded-xl p-3">
                <p className="text-white/40 text-xs">مستخدمة</p>
                <p className="font-black">{rewards?.lifetimeRedeemed || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <p className="text-xs font-black tracking-widest text-gray-400 uppercase mb-2">رابط التسويق بالعمولة</p>
            <h2 className="text-xl font-black text-gray-900">اربح {settings.affiliateCommissionPercent}% من كل طلب</h2>
            <p className="text-gray-500 text-sm mt-2">شارك رابطك، وأي طلب من خلاله يضاف لأرباحك تلقائياً.</p>
            <div className="mt-4 bg-gray-50 border border-gray-100 rounded-xl px-3 py-2 text-xs text-gray-500 break-all" dir="ltr">
              {referralLink || "سجّل الدخول لإنشاء الرابط"}
            </div>
            <button onClick={copyReferralLink} className="mt-3 bg-black text-white font-bold rounded-xl px-5 py-2.5 text-sm hover:bg-gray-800 transition-colors">
              {copied ? "تم النسخ" : "نسخ الرابط"}
            </button>
            <div className="grid grid-cols-2 gap-3 mt-5 text-sm">
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-gray-400 text-xs">طلبات من رابطك</p>
                <p className="font-black text-gray-900">{rewards?.referralOrders || 0}</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-gray-400 text-xs">إجمالي الأرباح</p>
                <p className="font-black text-gray-900">{(rewards?.referralEarnings || 0).toLocaleString()} EGP</p>
              </div>
            </div>
          </div>
        </div>

        {recentRewards.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-5 mb-8">
            <p className="font-black text-gray-900 mb-4">آخر حركات النقاط والعمولة</p>
            <div className="space-y-3">
              {recentRewards.map(tx => (
                <div key={tx.id} className="flex items-center justify-between border-b border-gray-50 pb-3 last:border-0 last:pb-0">
                  <div>
                    <p className="text-sm font-bold text-gray-800">{tx.note}</p>
                    <p className="text-xs text-gray-400">{new Date(tx.createdAt).toLocaleDateString("ar-EG")}</p>
                  </div>
                  <p className={`text-sm font-black ${tx.type === "redeem" ? "text-red-600" : "text-green-600"}`}>
                    {tx.points ? `${tx.points > 0 ? "+" : ""}${tx.points} نقطة` : `${(tx.amount || 0).toLocaleString()} EGP`}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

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
