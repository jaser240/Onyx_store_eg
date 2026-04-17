import { useState, useEffect, useMemo } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  User, Package, Heart, Link2, Settings, LogOut,
  ChevronLeft, Edit3, Check, X, Star, Clock,
  Truck, CheckCircle, XCircle, Copy, ShoppingBag, Gift, Trophy,
} from "lucide-react";
import { useAuth, updateStoredUser, changeUsername, canChangeUsername, isUsernameTaken } from "@/hooks/useAuth";
import { getOrdersByUser, type SavedOrder } from "@/lib/orders";
import { getRewardsAccount, getRewardsTransactions, getRewardsSettings, getAffiliateLink, getAllRewardsAccounts, getUserId, type RewardsAccount } from "@/lib/rewards";
import { useWishlist } from "@/hooks/useWishlist";
import { useListProducts } from "@workspace/api-client-react";

type Tab = "orders" | "points" | "affiliate" | "wishlist" | "profile";

const STATUS_ICON: Record<string, React.ReactNode> = {
  pending:    <Clock size={14} className="text-yellow-500" />,
  processing: <Package size={14} className="text-blue-500" />,
  shipped:    <Truck size={14} className="text-purple-500" />,
  confirmed:  <CheckCircle size={14} className="text-green-500" />,
  cancelled:  <XCircle size={14} className="text-red-500" />,
};
const STATUS_BADGE: Record<string, string> = {
  pending:    "bg-yellow-50 text-yellow-700 border-yellow-200",
  processing: "bg-blue-50 text-blue-700 border-blue-200",
  shipped:    "bg-purple-50 text-purple-700 border-purple-200",
  confirmed:  "bg-green-50 text-green-700 border-green-200",
  cancelled:  "bg-red-50 text-red-700 border-red-200",
};

function OrderCard({ order }: { order: SavedOrder }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-gray-100 rounded-2xl overflow-hidden">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-5 py-4 text-right hover:bg-gray-50/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <ShoppingBag size={16} className="text-gray-500" />
          </div>
          <div>
            <p className="font-bold text-gray-900 text-sm line-clamp-1">{order.productName}</p>
            <p className="text-xs text-gray-400 mt-0.5">{new Date(order.createdAt).toLocaleDateString("ar-EG")}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-left">
            <p className="font-black text-gray-900 text-sm">{order.total.toLocaleString()} EGP</p>
            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${STATUS_BADGE[order.status]}`}>
              {STATUS_ICON[order.status]} {ORDER_STATUS_LABELS[order.status]}
            </span>
          </div>
          <ChevronLeft size={16} className={`text-gray-400 transition-transform ${open ? "-rotate-90" : ""}`} />
        </div>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }}
            className="overflow-hidden border-t border-gray-50"
          >
            <div className="px-5 py-4 space-y-3 text-sm">
              {order.isCart && order.cartItems ? (
                order.cartItems.map((item, i) => (
                  <div key={i} className="flex justify-between items-center py-2 border-b border-gray-50 last:border-0">
                    <div>
                      <p className="font-bold text-gray-900">{item.name}</p>
                      <p className="text-xs text-gray-400">المقاس: {item.size} • اللون: {item.color} • الكمية: {item.quantity}</p>
                    </div>
                    <p className="font-black text-gray-900">{(item.price * item.quantity).toLocaleString()} EGP</p>
                  </div>
                ))
              ) : (
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-bold text-gray-900">{order.productName}</p>
                    <p className="text-xs text-gray-400">المقاس: {order.size} • اللون: {order.color} • الكمية: {order.quantity}</p>
                  </div>
                  <p className="font-black text-gray-900">{order.total.toLocaleString()} EGP</p>
                </div>
              )}
              <div className="bg-gray-50 rounded-xl p-3 space-y-1.5 text-xs">
                <p className="text-gray-500">📍 {order.governorate} — {order.address}</p>
                {order.depositAmount ? <p className="text-yellow-700 font-bold">💳 العربون: {order.depositAmount.toLocaleString()} EGP</p> : null}
                {order.pointsRedeemed ? <p className="text-green-700 font-bold">💎 نقاط مستخدمة: {order.pointsRedeemed} نقطة</p> : null}
                {order.pointsEarned ? (
                  <p className={`font-bold ${order.pointsConfirmed ? "text-green-700" : "text-yellow-700"}`}>
                    ⭐ نقاط مكتسبة: {order.pointsEarned} نقطة {order.pointsConfirmed ? "✅" : "(انتظار موافقة الأدمن)"}
                  </p>
                ) : null}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function EditField({
  label, value, onSave, placeholder, type = "text",
}: {
  label: string; value: string; onSave: (val: string) => Promise<{ ok: boolean; error?: string }>;
  placeholder?: string; type?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(value);
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!val.trim()) { setErr("هذا الحقل مطلوب"); return; }
    setSaving(true);
    const res = await onSave(val.trim());
    setSaving(false);
    if (!res.ok) { setErr(res.error || "حدث خطأ"); return; }
    setEditing(false);
    setErr("");
  };

  return (
    <div className="flex items-start gap-3 py-4 border-b border-gray-50 last:border-0">
      <div className="flex-1">
        <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">{label}</p>
        {editing ? (
          <div className="space-y-2">
            <input
              autoFocus
              type={type}
              value={val}
              onChange={e => { setVal(e.target.value); setErr(""); }}
              placeholder={placeholder}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
              dir={type === "email" ? "ltr" : "rtl"}
            />
            {err && <p className="text-red-500 text-xs">{err}</p>}
            <div className="flex gap-2">
              <button onClick={save} disabled={saving} className="flex items-center gap-1.5 bg-black text-white font-bold rounded-xl px-4 py-2 text-xs hover:bg-gray-800 transition-colors disabled:opacity-50">
                <Check size={13} /> {saving ? "جاري الحفظ..." : "حفظ"}
              </button>
              <button onClick={() => { setEditing(false); setVal(value); setErr(""); }} className="flex items-center gap-1.5 border border-gray-200 text-gray-600 font-bold rounded-xl px-4 py-2 text-xs hover:bg-gray-50 transition-colors">
                <X size={13} /> إلغاء
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm font-bold text-gray-900">{value || <span className="text-gray-400">غير محدد</span>}</p>
        )}
      </div>
      {!editing && (
        <button onClick={() => { setEditing(true); setVal(value); }} className="p-2 rounded-xl border border-gray-200 text-gray-400 hover:text-gray-900 hover:bg-gray-50 transition-colors flex-shrink-0 mt-1">
          <Edit3 size={14} />
        </button>
      )}
    </div>
  );
}

export default function AccountPage() {
  const { user, logout, updateUser, openAuthModal } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>("orders");
  const [orders, setOrders] = useState<SavedOrder[]>([]);
  const [rewards, setRewards] = useState<RewardsAccount | null>(null);
  const [transactions, setTransactions] = useState<ReturnType<typeof getRewardsTransactions>>([]);
  const [copied, setCopied] = useState(false);
  const { ids: wishlistIds } = useWishlist();
  const { data: apiData } = useListProducts({});
  const wishlistProducts = useMemo(() => {
    const all = apiData?.products || [];
    return all.filter((p: any) => wishlistIds.includes(p.id));
  }, [apiData?.products, wishlistIds]);
  const rewardsSettings = getRewardsSettings();

  useEffect(() => {
    if (user && !user.isAdmin) {
      setOrders(getOrdersByUser(user.phone, user.email));
      const acc = getRewardsAccount(user);
      setRewards(acc);
      if (acc) setTransactions(getRewardsTransactions(acc.userId));
    }
  }, [user]);

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center" dir="rtl">
        <div className="text-center space-y-4">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
            <User size={32} className="text-gray-400" />
          </div>
          <p className="text-xl font-black text-gray-900">سجّل دخولك أولاً</p>
          <p className="text-gray-500">يجب تسجيل الدخول للوصول إلى حسابك</p>
          <button
            onClick={openAuthModal}
            className="bg-black text-white font-black px-8 py-3 rounded-xl hover:bg-gray-800 transition-colors"
          >
            تسجيل الدخول
          </button>
        </div>
      </div>
    );
  }

  const affiliateLink = getAffiliateLink((user.phone || user.email || "").trim().toLowerCase());
  const pendingOrders = orders.filter(o => o.status === "pending" || o.status === "processing").length;
  const confirmedOrders = orders.filter(o => o.status === "confirmed").length;

  const tabs: { id: Tab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "orders", label: "طلباتي", icon: <Package size={18} />, badge: pendingOrders },
    { id: "points", label: "نقاطي", icon: <Star size={18} /> },
    { id: "affiliate", label: "رابط الإحالة", icon: <Link2 size={18} /> },
    { id: "wishlist", label: "المفضلة", icon: <Heart size={18} />, badge: wishlistIds.length },
    { id: "profile", label: "الملف الشخصي", icon: <Settings size={18} /> },
  ];

  const copyLink = () => {
    navigator.clipboard.writeText(affiliateLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 bg-black rounded-2xl flex items-center justify-center flex-shrink-0">
              <span className="text-white font-black text-2xl">{user.name.charAt(0).toUpperCase()}</span>
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-black text-gray-900 truncate">مرحباً، {user.name} 👋</h1>
              <p className="text-gray-400 text-sm mt-0.5 truncate">{user.phone || user.email}</p>
              {rewards && (
                <div className="flex items-center gap-4 mt-2">
                  <span className="text-xs font-bold text-orange-600 bg-orange-50 px-3 py-1 rounded-full">
                    💎 {rewards.points.toLocaleString()} نقطة
                  </span>
                  <span className="text-xs font-bold text-gray-500">
                    {orders.length} طلب
                  </span>
                  {confirmedOrders > 0 && (
                    <span className="text-xs font-bold text-green-600">
                      ✅ {confirmedOrders} مكتمل
                    </span>
                  )}
                </div>
              )}
            </div>
            <button
              onClick={logout}
              className="flex items-center gap-2 text-red-500 hover:text-red-700 text-sm font-bold transition-colors flex-shrink-0"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-4 overflow-x-auto">
          <div className="flex gap-1 pb-0 min-w-max">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-bold transition-all border-b-2 whitespace-nowrap relative ${
                  activeTab === tab.id
                    ? "text-gray-900 border-black"
                    : "text-gray-400 border-transparent hover:text-gray-700"
                }`}
              >
                {tab.icon}
                {tab.label}
                {tab.badge && tab.badge > 0 ? (
                  <span className="bg-black text-white text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center">
                    {tab.badge > 9 ? "9+" : tab.badge}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">

        {activeTab === "orders" && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "إجمالي الطلبات", value: orders.length, color: "text-gray-900" },
                { label: "قيد التجهيز", value: pendingOrders, color: "text-blue-600" },
                { label: "مكتملة", value: confirmedOrders, color: "text-green-600" },
              ].map(stat => (
                <div key={stat.label} className="bg-white border border-gray-100 rounded-2xl p-4 text-center">
                  <p className={`text-2xl font-black ${stat.color}`}>{stat.value}</p>
                  <p className="text-xs text-gray-500 mt-1 font-medium">{stat.label}</p>
                </div>
              ))}
            </div>

            {orders.length === 0 ? (
              <div className="bg-white border border-gray-100 rounded-2xl p-16 text-center">
                <ShoppingBag size={40} className="mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500 font-bold">لا توجد طلبات بعد</p>
                <Link href="/shop">
                  <button className="mt-4 bg-black text-white font-black px-6 py-2.5 rounded-xl text-sm hover:bg-gray-800 transition-colors">
                    تسوّق الآن
                  </button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map(order => <OrderCard key={order.id} order={order} />)}
              </div>
            )}
          </div>
        )}

        {activeTab === "points" && (
          <div className="space-y-4">
            <div className="bg-black rounded-2xl p-6 text-white">
              <p className="text-sm text-white/60 font-medium">رصيدك الحالي</p>
              <p className="text-5xl font-black mt-1">{rewards?.points.toLocaleString() || 0}</p>
              <p className="text-white/50 text-sm mt-1">نقطة = {Math.round((rewards?.points || 0) * rewardsSettings.pointValue).toLocaleString()} EGP</p>
              <div className="mt-4 pt-4 border-t border-white/10 grid grid-cols-2 gap-4">
                <div>
                  <p className="text-white/50 text-xs font-medium">إجمالي المكتسبة</p>
                  <p className="text-xl font-black">{rewards?.lifetimeEarned.toLocaleString() || 0}</p>
                </div>
                <div>
                  <p className="text-white/50 text-xs font-medium">إجمالي المستخدمة</p>
                  <p className="text-xl font-black">{rewards?.lifetimeRedeemed.toLocaleString() || 0}</p>
                </div>
              </div>
            </div>

            <div className="bg-white border border-gray-100 rounded-2xl p-5 space-y-3">
              <p className="font-black text-gray-900 text-sm">⚙️ كيف تعمل النقاط</p>
              <div className="space-y-2 text-sm">
                <div className="flex items-start gap-2.5">
                  <div className="w-6 h-6 bg-orange-50 text-orange-600 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-black">1</div>
                  <p className="text-gray-600">كل <strong>{rewardsSettings.pointsPerAmount} جنيه</strong> تشتري بيها = نقطة واحدة</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <div className="w-6 h-6 bg-orange-50 text-orange-600 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-black">2</div>
                  <p className="text-gray-600">النقطة = <strong>{rewardsSettings.pointValue} جنيه</strong> عند الاستخدام</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <div className="w-6 h-6 bg-yellow-50 text-yellow-600 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-black">⚠</div>
                  <p className="text-gray-600">النقاط تُضاف فقط بعد <strong>موافقة الأدمن</strong> على الطلب</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <div className="w-6 h-6 bg-green-50 text-green-600 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-black">✓</div>
                  <p className="text-gray-600">استخدمها كـ<strong>خصم</strong> في أي طلب قادم</p>
                </div>
              </div>
            </div>

            {transactions.length > 0 && (
              <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-50">
                  <p className="font-black text-gray-900 text-sm">سجل النقاط</p>
                </div>
                <div className="divide-y divide-gray-50">
                  {transactions.slice(0, 15).map(tx => (
                    <div key={tx.id} className="px-5 py-3.5 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-gray-900">{tx.note}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{new Date(tx.createdAt).toLocaleDateString("ar-EG")}</p>
                      </div>
                      <span className={`text-sm font-black ${(tx.points || 0) >= 0 ? "text-green-600" : "text-red-500"}`}>
                        {(tx.points || 0) >= 0 ? "+" : ""}{tx.points} نقطة
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "affiliate" && (() => {
          const allAffiliates = getAllRewardsAccounts().filter(a => a.referralOrders > 0 || a.referralEarnings > 0);
          const myId = getUserId(user);
          const myRank = allAffiliates.findIndex(a => a.userId === myId) + 1;
          const topAffiliates = allAffiliates.slice(0, 5);

          return (
          <div className="space-y-4">
            <div className="bg-black rounded-2xl p-6 text-white">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
                  <Gift size={20} />
                </div>
                <div>
                  <p className="font-black text-lg">لوحة تحكم المسوق</p>
                  <p className="text-white/50 text-xs">شارك رابطك واكسب عمولة على كل طلب</p>
                </div>
              </div>
              <div className="bg-white/10 rounded-xl p-3 flex items-center gap-3 mb-4">
                <p className="flex-1 text-xs text-white/70 font-mono truncate" dir="ltr">{affiliateLink}</p>
                <button
                  onClick={copyLink}
                  className={`flex items-center gap-2 font-bold text-xs px-4 py-2 rounded-lg transition-colors flex-shrink-0 ${
                    copied ? "bg-green-500 text-white" : "bg-white text-black hover:bg-gray-100"
                  }`}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? "تم النسخ!" : "نسخ الرابط"}
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/10">
                <div className="bg-white/5 rounded-xl p-3 text-center">
                  <p className="text-white/50 text-[11px] font-medium mb-1">الطلبات</p>
                  <p className="text-2xl font-black">{rewards?.referralOrders || 0}</p>
                </div>
                <div className="bg-white/5 rounded-xl p-3 text-center">
                  <p className="text-white/50 text-[11px] font-medium mb-1">العمولة</p>
                  <p className="text-xl font-black">{(rewards?.referralEarnings || 0).toLocaleString()}</p>
                  <p className="text-white/30 text-[10px]">EGP</p>
                </div>
                <div className="bg-white/5 rounded-xl p-3 text-center">
                  <p className="text-white/50 text-[11px] font-medium mb-1">ترتيبك</p>
                  <p className="text-2xl font-black">{myRank > 0 ? `#${myRank}` : "-"}</p>
                </div>
                <div className="bg-white/5 rounded-xl p-3 text-center">
                  <p className="text-white/50 text-[11px] font-medium mb-1">الحالة</p>
                  <p className="text-sm font-black text-green-400">{rewards?.status === "suspended" ? "موقوف" : "نشط"}</p>
                </div>
              </div>
            </div>

            {topAffiliates.length > 1 && (
              <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-2">
                  <Trophy size={16} className="text-yellow-500" />
                  <p className="font-black text-gray-900 text-sm">أفضل المسوقين</p>
                </div>
                <div className="divide-y divide-gray-50">
                  {topAffiliates.map((aff, idx) => (
                    <div key={aff.userId} className={`px-5 py-3.5 flex items-center gap-3 ${aff.userId === myId ? "bg-yellow-50" : ""}`}>
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black flex-shrink-0 ${
                        idx === 0 ? "bg-yellow-400 text-white" : idx === 1 ? "bg-gray-300 text-gray-700" : idx === 2 ? "bg-amber-600 text-white" : "bg-gray-100 text-gray-500"
                      }`}>
                        {idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `${idx + 1}`}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-gray-900 text-sm truncate">{aff.name}{aff.userId === myId ? " (أنت)" : ""}</p>
                        <p className="text-xs text-gray-400">{aff.referralOrders} طلب</p>
                      </div>
                      <div className="text-right">
                        <p className="font-black text-gray-900 text-sm">{aff.referralEarnings.toLocaleString()} EGP</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white border border-gray-100 rounded-2xl p-5 space-y-3">
              <p className="font-black text-gray-900 text-sm">🤝 كيف تكسب أكثر؟</p>
              <div className="space-y-3 text-sm">
                {[
                  { n: "1", text: "انسخ رابطك الشخصي وشاركه على واتساب أو سوشيال ميديا", icon: "📋" },
                  { n: "2", text: "كل شخص يدخل من رابطك ويشتري — تكسب عمولة تلقائياً", icon: "💰" },
                  { n: "3", text: "كلما زادت طلبات العملاء من رابطك، كلما ارتفع ترتيبك", icon: "🏆" },
                  { n: "4", text: "تابع أرباحك وترتيبك في اللوحة أعلاه", icon: "📊" },
                ].map(step => (
                  <div key={step.n} className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-gray-50 rounded-xl flex items-center justify-center flex-shrink-0 text-base">{step.icon}</div>
                    <p className="text-gray-600 mt-1">{step.text}</p>
                  </div>
                ))}
              </div>
            </div>

            {rewards?.referredBy && (
              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5">
                <p className="text-sm font-black text-blue-900 mb-1">أنت تابع لمسوق</p>
                <p className="text-blue-700 text-sm">تم تسجيلك عبر رابط إحالة — المسوق يحصل على عمولة من طلباتك تلقائياً.</p>
              </div>
            )}
          </div>
          );
        })()}

        {activeTab === "wishlist" && (
          <div className="space-y-4">
            {wishlistProducts.length === 0 ? (
              <div className="bg-white border border-gray-100 rounded-2xl p-16 text-center">
                <Heart size={40} className="mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500 font-bold">قائمة المفضلة فارغة</p>
                <Link href="/shop">
                  <button className="mt-4 bg-black text-white font-black px-6 py-2.5 rounded-xl text-sm hover:bg-gray-800 transition-colors">
                    تصفح المنتجات
                  </button>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {wishlistProducts.map((product: any) => (
                  <Link key={product.id} href={`/product/${product.id}`}>
                    <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden hover:shadow-md transition-shadow cursor-pointer">
                      <div className="aspect-square bg-gray-100 relative overflow-hidden">
                        <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="p-3">
                        <p className="font-bold text-gray-900 text-sm line-clamp-1">{product.name}</p>
                        <p className="font-black text-gray-900 text-sm mt-1">{product.price.toLocaleString()} EGP</p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "profile" && (
          <div className="space-y-4">
            <div className="bg-white border border-gray-100 rounded-2xl px-5 py-2">
              <EditField
                label="اسم المستخدم (@username)"
                value={user.username || ""}
                placeholder="username"
                onSave={async (val) => {
                  const cleanVal = val.toLowerCase().replace(/\s/g, "");
                  if (cleanVal.length < 3) return { ok: false, error: "اسم المستخدم يجب أن يكون 3 أحرف على الأقل" };
                  if (isUsernameTaken(cleanVal) && cleanVal !== user.username?.toLowerCase()) {
                    return { ok: false, error: "اسم المستخدم مستخدم بالفعل" };
                  }
                  const { canChange, daysLeft } = canChangeUsername(user.phone, user.email);
                  if (!canChange) return { ok: false, error: `لا يمكنك تعديل اسم المستخدم الآن، انتظر ${daysLeft} يوم` };
                  const res = changeUsername(user.phone, user.email, cleanVal);
                  if (res.ok) updateUser({ username: cleanVal });
                  return res;
                }}
              />
              <EditField
                label="الاسم الكامل"
                value={user.name}
                placeholder="اسمك الكامل"
                onSave={async (val) => {
                  const res = updateStoredUser(user.phone, user.email, { name: val });
                  if (res.ok) updateUser({ name: val });
                  return res;
                }}
              />
              <EditField
                label="رقم الهاتف"
                value={user.phone || ""}
                placeholder="01XXXXXXXXX"
                onSave={async (val) => {
                  const cleaned = val.replace(/\s/g, "");
                  if (!/^\d{10,}$/.test(cleaned)) return { ok: false, error: "رقم الهاتف يجب أن يكون 10 أرقام على الأقل" };
                  const res = updateStoredUser(user.phone, user.email, { phone: cleaned });
                  if (res.ok) updateUser({ phone: cleaned });
                  return res;
                }}
              />
              <EditField
                label="البريد الإلكتروني"
                value={user.email || ""}
                type="email"
                placeholder="email@example.com"
                onSave={async (val) => {
                  if (!val.includes("@") || !val.includes(".")) return { ok: false, error: "أدخل بريد إلكتروني صحيح" };
                  const res = updateStoredUser(user.phone, user.email, { email: val.toLowerCase() });
                  if (res.ok) updateUser({ email: val.toLowerCase() });
                  return res;
                }}
              />
              <div className="py-4">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">تاريخ الانضمام</p>
                <p className="text-sm font-bold text-gray-900">
                  {user.registeredAt ? new Date(user.registeredAt).toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" }) : "—"}
                </p>
              </div>
            </div>

            <button
              onClick={logout}
              className="w-full flex items-center justify-center gap-3 py-3.5 border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 font-bold rounded-2xl text-sm transition-colors"
            >
              <LogOut size={16} />
              تسجيل الخروج
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
