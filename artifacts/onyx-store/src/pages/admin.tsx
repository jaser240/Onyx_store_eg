import { useState, useEffect, useRef, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  useGetStoreStats,
  getGetStoreStatsQueryKey, setAuthTokenGetter
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getAllLocalProducts, createLocalProduct, updateLocalProduct, deleteLocalProduct,
  DEFAULT_SIZES, DEFAULT_COLORS,
  type LocalProduct
} from "@/lib/localProducts";
import { getColorHex, COLOR_MAP } from "@/lib/colorMap";
import {
  Loader2, Plus, Edit, Trash2, LayoutDashboard, Package, Users, ShoppingBag,
  LogOut, X, Upload, ChevronRight, Check, AlertCircle, Search, RefreshCw,
  ArrowLeft, Bell, Tag, Image, BadgePercent, TrendingUp, Banknote, Link2,
  UserCheck, UserX, RotateCcw, MessageCircle, Trophy, Calendar
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { getAllUsers } from "@/hooks/useAuth";
import {
  getAllOrders, updateOrderStatus, deleteOrder, markOrderPointsConfirmed,
  type SavedOrder, type OrderStatus,
  ORDER_STATUS_LABELS, ORDER_STATUS_COLORS
} from "@/lib/orders";
import {
  createCoupon, deleteCoupon, getAllCoupons, toggleCouponActive,
  type Coupon
} from "@/lib/coupons";
import {
  getAllRewardsAccounts,
  getRewardsSettings,
  updateRewardsSettings,
  confirmOrderPoints,
  setAffiliateStatus,
  resetAffiliateEarnings,
  updateAffiliateCommission,
  adjustAffiliateEarnings,
  adminAdjustPoints,
  getAffiliateLink,
  getUserId,
  type RewardsAccount,
  type RewardsSettings
} from "@/lib/rewards";
import { getLocalCategories, addLocalCategory, deleteLocalCategory } from "@/lib/localCategories";
import { useLocation, Link } from "wouter";

const ADMIN_EMAIL = "onyxstore.1eg@gmail.com";
const ADMIN_PASS_HASH = "015512705935mki";

type AdminTab = "dashboard" | "products" | "users" | "orders" | "categories" | "coupons" | "rewards" | "affiliates";

const BASE_URL = import.meta.env.BASE_URL || "/";

async function uploadFile(file: File, type: "image" | "video"): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const apiBase = BASE_URL.replace(/\/$/, "");
  const res = await fetch(`${apiBase}/api/uploads/${type}`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) throw new Error("Upload failed");
  const data = await res.json();
  return data.url;
}

function Toast({ message, type, onClose }: { message: string; type: "success" | "error"; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [onClose]);
  return (
    <div className={`fixed bottom-6 right-6 z-[9999] flex items-center gap-3 px-5 py-4 rounded-2xl shadow-2xl border text-sm font-bold transition-all animate-in slide-in-from-bottom-4 ${
      type === "success"
        ? "bg-green-600 text-white border-green-500"
        : "bg-red-600 text-white border-red-500"
    }`} dir="rtl">
      {type === "success" ? <Check size={18} /> : <AlertCircle size={18} />}
      <span>{message}</span>
      <button onClick={onClose} className="mr-2 opacity-70 hover:opacity-100"><X size={14} /></button>
    </div>
  );
}

export default function Admin() {
  const { user, logout: authLogout } = useAuth();
  const [, navigate] = useLocation();
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    if (user?.isAdmin) return true;
    return localStorage.getItem("onyx_admin_auth") === "true";
  });
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [newOrdersBadge, setNewOrdersBadge] = useState(0);

  const showToast = useCallback((message: string, type: "success" | "error") => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (user?.isAdmin) {
      setIsAuthenticated(true);
      localStorage.setItem("onyx_admin_auth", "true");
    }
  }, [user]);

  useEffect(() => {
    if (isAuthenticated) setAuthTokenGetter(() => "ONYX_ADMIN_2024");
    return () => { setAuthTokenGetter(null); };
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const check = () => {
      const lastSeen = parseInt(localStorage.getItem("onyx_admin_last_seen") || "0", 10);
      const orders = getAllOrders();
      const newCount = orders.filter(o => new Date(o.createdAt).getTime() > lastSeen).length;
      setNewOrdersBadge(newCount);
    };
    check();
    const interval = setInterval(check, 5000);
    const handler = () => check();
    window.addEventListener("onyx_order_placed", handler);
    return () => { clearInterval(interval); window.removeEventListener("onyx_order_placed", handler); };
  }, [isAuthenticated]);

  const handleOrdersTabClick = () => {
    setActiveTab("orders");
    setSidebarOpen(false);
    localStorage.setItem("onyx_admin_last_seen", Date.now().toString());
    setNewOrdersBadge(0);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    const cleaned = phone.trim().toLowerCase();
    if (cleaned === ADMIN_EMAIL && password === ADMIN_PASS_HASH) {
      setIsAuthenticated(true);
      localStorage.setItem("onyx_admin_auth", "true");
      setAuthTokenGetter(() => "ONYX_ADMIN_2024");
    } else {
      setLoginError("البريد الإلكتروني أو كلمة المرور غير صحيحة");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("onyx_admin_auth");
    setIsAuthenticated(false);
    authLogout();
    navigate("/");
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6" dir="rtl">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-black rounded-2xl mb-4">
              <span className="text-white font-black text-xl">O</span>
            </div>
            <h1 className="text-2xl font-black text-gray-900">لوحة التحكم</h1>
            <p className="text-gray-500 mt-1 text-sm">ONYX Admin Panel</p>
          </div>

          <form onSubmit={handleLogin} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 space-y-5">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">البريد الإلكتروني</label>
              <input
                type="email"
                value={phone}
                onChange={e => { setPhone(e.target.value); setLoginError(""); }}
                placeholder="onyxstore.1eg@gmail.com"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black transition-all"
                dir="ltr"
                autoComplete="email"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">كلمة المرور</label>
              <input
                type="password"
                value={password}
                onChange={e => { setPassword(e.target.value); setLoginError(""); }}
                placeholder="••••••••••••"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black transition-all"
                autoComplete="current-password"
              />
            </div>
            {loginError && (
              <div className="flex items-center gap-2 text-red-600 bg-red-50 rounded-xl px-4 py-3">
                <AlertCircle size={16} />
                <span className="text-sm font-medium">{loginError}</span>
              </div>
            )}
            <button type="submit" className="w-full bg-black text-white font-bold rounded-xl py-3 hover:bg-gray-800 transition-colors">
              دخول
            </button>
          </form>
        </div>
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "dashboard", label: "الرئيسية", icon: <LayoutDashboard size={18} /> },
    { id: "orders", label: "الطلبات", icon: <ShoppingBag size={18} />, badge: newOrdersBadge },
    { id: "affiliates", label: "المسوقون", icon: <Trophy size={18} /> },
    { id: "products", label: "المنتجات", icon: <Package size={18} /> },
    { id: "categories", label: "الفئات", icon: <Tag size={18} /> },
    { id: "coupons", label: "الكوبونات", icon: <BadgePercent size={18} /> },
    { id: "rewards", label: "النقاط", icon: <TrendingUp size={18} /> },
    { id: "users", label: "المستخدمون", icon: <Users size={18} /> },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex" dir="rtl">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/30 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`fixed md:static top-0 right-0 h-full w-64 bg-white border-l border-gray-100 z-50 flex flex-col transition-transform duration-300 ${sidebarOpen ? "translate-x-0" : "translate-x-full md:translate-x-0"}`}>
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-black rounded-xl flex items-center justify-center">
              <span className="text-white font-black text-sm">O</span>
            </div>
            <div>
              <p className="font-black text-gray-900 text-sm">ONYX</p>
              <p className="text-gray-400 text-xs">لوحة التحكم</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={item.id === "orders" ? handleOrdersTabClick : () => { setActiveTab(item.id as AdminTab); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all text-right ${activeTab === item.id ? "bg-black text-white" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
            >
              {item.icon}
              <span className="flex-1">{item.label}</span>
              {item.badge && item.badge > 0 ? (
                <span className="bg-red-500 text-white text-xs font-black w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0">
                  {item.badge > 9 ? "9+" : item.badge}
                </span>
              ) : null}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-100 space-y-1">
          <Link href="/">
            <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-gray-500 hover:bg-gray-50 hover:text-gray-900 transition-colors">
              <ArrowLeft size={18} />
              رجوع للمتجر
            </button>
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut size={18} />
            تسجيل الخروج
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button className="md:hidden p-2 rounded-lg hover:bg-gray-50" onClick={() => setSidebarOpen(!sidebarOpen)}>
              <LayoutDashboard size={20} className="text-gray-600" />
            </button>
            <h1 className="text-lg font-black text-gray-900">
              {navItems.find(n => n.id === activeTab)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setActiveTab("orders");
                localStorage.setItem("onyx_admin_last_seen", Date.now().toString());
                setNewOrdersBadge(0);
              }}
              className="relative p-2 rounded-xl hover:bg-gray-50 transition-colors"
              title="الطلبات الجديدة"
            >
              <Bell size={20} className="text-gray-500" />
              {newOrdersBadge > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center">
                  {newOrdersBadge > 9 ? "9+" : newOrdersBadge}
                </span>
              )}
            </button>
            <div className="text-sm text-gray-400">مرحباً، Admin</div>
          </div>
        </header>

        <div className="flex-1 p-6">
          {activeTab === "dashboard" && <DashboardTab onNavigate={(tab) => { setActiveTab(tab as AdminTab); if (tab === "orders") { localStorage.setItem("onyx_admin_last_seen", Date.now().toString()); setNewOrdersBadge(0); } }} />}
          {activeTab === "products" && <ProductsTab showToast={showToast} />}
          {activeTab === "categories" && <CategoriesTab showToast={showToast} />}
          {activeTab === "coupons" && <CouponsTab showToast={showToast} />}
          {activeTab === "rewards" && <RewardsTab showToast={showToast} />}
          {activeTab === "affiliates" && <AffiliatesTab showToast={showToast} />}
          {activeTab === "users" && <UsersTab />}
          {activeTab === "orders" && <OrdersTab showToast={showToast} />}
        </div>
      </main>
    </div>
  );
}

function StatCard({ title, value, icon, color = "gray", onClick }: { title: string; value: number | string; icon: React.ReactNode; color?: string; onClick?: () => void }) {
  const colors: Record<string, string> = {
    gray: "bg-gray-50 text-gray-600",
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    orange: "bg-orange-50 text-orange-600",
    red: "bg-red-50 text-red-600",
  };
  return (
    <button
      onClick={onClick}
      className={`bg-white rounded-2xl border border-gray-100 p-6 text-right w-full hover:shadow-md transition-shadow ${onClick ? "cursor-pointer" : "cursor-default"}`}
    >
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${colors[color]}`}>
        {icon}
      </div>
      <p className="text-3xl font-black text-gray-900 mb-1">{value}</p>
      <p className="text-sm text-gray-500">{title}</p>
    </button>
  );
}

function DashboardTab({ onNavigate }: { onNavigate: (tab: AdminTab) => void }) {
  const { data: stats, isLoading } = useGetStoreStats();
  const [orders, setOrders] = useState<SavedOrder[]>(getAllOrders);
  const [users, setUsers] = useState(getAllUsers);
  const [categories, setCategories] = useState(getLocalCategories);
  const [products, setProducts] = useState<LocalProduct[]>(getAllLocalProducts);
  const [coupons, setCoupons] = useState<Coupon[]>(getAllCoupons);
  const [rewardAccounts, setRewardAccounts] = useState<RewardsAccount[]>(getAllRewardsAccounts);

  useEffect(() => {
    const refresh = () => {
      setOrders(getAllOrders());
      setUsers(getAllUsers());
      setCategories(getLocalCategories());
      setProducts(getAllLocalProducts());
      setCoupons(getAllCoupons());
      setRewardAccounts(getAllRewardsAccounts());
    };
    const interval = setInterval(refresh, 5000);
    window.addEventListener("onyx_order_placed", refresh);
    window.addEventListener("onyx_orders_updated", refresh);
    window.addEventListener("onyx_coupons_updated", refresh);
    window.addEventListener("onyx_rewards_updated", refresh);
    return () => {
      clearInterval(interval);
      window.removeEventListener("onyx_order_placed", refresh);
      window.removeEventListener("onyx_orders_updated", refresh);
      window.removeEventListener("onyx_coupons_updated", refresh);
      window.removeEventListener("onyx_rewards_updated", refresh);
    };
  }, []);

  const today = new Date().toDateString();
  const todayOrders = orders.filter(o => new Date(o.createdAt).toDateString() === today);
  const revenue = orders
    .filter(order => order.status !== "cancelled")
    .reduce((sum, order) => sum + order.total, 0);
  const bestSellingProduct = (() => {
    const totals: Record<string, number> = {};
    orders.forEach(order => {
      if (order.status === "cancelled") return;
      if (order.isCart && order.cartItems) {
        order.cartItems.forEach(item => {
          totals[item.name] = (totals[item.name] || 0) + item.quantity;
        });
      } else {
        totals[order.productName] = (totals[order.productName] || 0) + order.quantity;
      }
    });
    const [name, qty] = Object.entries(totals).sort((a, b) => b[1] - a[1])[0] || ["لا يوجد بعد", 0];
    return { name, qty };
  })();
  const couponUses = coupons.reduce((sum, coupon) => sum + coupon.usedCount, 0);
  const totalPoints = rewardAccounts.reduce((sum, account) => sum + account.points, 0);
  const activeAffiliates = rewardAccounts.filter(a => a.referralOrders > 0);
  const affiliateEarnings = rewardAccounts.reduce((sum, account) => sum + account.referralEarnings, 0);
  const productCount = products.length || (isLoading ? "..." : (stats?.totalProducts ?? 0));
  const pendingPoints = orders.filter(o => !o.pointsConfirmed && o.status !== "cancelled" && (o.pointsEarned || 0) > 0);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="إجمالي الطلبات" value={orders.length} icon={<ShoppingBag size={20} />} color="orange" onClick={() => onNavigate("orders")} />
        <StatCard title="طلبات اليوم" value={todayOrders.length} icon={<Calendar size={20} />} color="blue" onClick={() => onNavigate("orders")} />
        <StatCard title="المستخدمون" value={users.length} icon={<Users size={20} />} color="green" onClick={() => onNavigate("users")} />
        <StatCard title="المسوقون النشطون" value={activeAffiliates.length} icon={<Trophy size={20} />} color="orange" onClick={() => onNavigate("affiliates")} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard title="إجمالي المبيعات" value={`${revenue.toLocaleString()} EGP`} icon={<TrendingUp size={20} />} color="green" onClick={() => onNavigate("orders")} />
        <StatCard title="أكثر منتج مبيعاً" value={bestSellingProduct.qty ? `${bestSellingProduct.name} (${bestSellingProduct.qty})` : bestSellingProduct.name} icon={<Package size={20} />} color="blue" onClick={() => onNavigate("orders")} />
        <StatCard title="عمولات المسوقين" value={`${affiliateEarnings.toLocaleString()} EGP`} icon={<Trophy size={20} />} color="orange" onClick={() => onNavigate("affiliates")} />
        <StatCard title="النقاط المتاحة" value={totalPoints} icon={<TrendingUp size={20} />} color="gray" onClick={() => onNavigate("rewards")} />
        <StatCard title="استخدام الكوبونات" value={couponUses} icon={<BadgePercent size={20} />} color="red" onClick={() => onNavigate("coupons")} />
        <StatCard title="إجمالي المنتجات" value={productCount} icon={<Package size={20} />} color="blue" onClick={() => onNavigate("products")} />
      </div>

      {pendingPoints.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-5 flex items-center gap-4">
          <div className="w-10 h-10 bg-yellow-100 text-yellow-700 rounded-xl flex items-center justify-center flex-shrink-0">
            <TrendingUp size={20} />
          </div>
          <div>
            <p className="font-bold text-yellow-800 text-sm">{pendingPoints.length} طلب بانتظار تأكيد النقاط</p>
            <p className="text-yellow-600 text-xs mt-0.5">يمكنك تأكيد أو رفض النقاط من قسم الطلبات</p>
          </div>
          <button onClick={() => onNavigate("orders")} className="mr-auto text-xs font-bold text-yellow-700 bg-yellow-100 hover:bg-yellow-200 px-3 py-2 rounded-lg transition-colors">
            إدارة الطلبات
          </button>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-black text-gray-900">آخر الطلبات</h3>
            <button onClick={() => onNavigate("orders")} className="text-sm text-gray-400 hover:text-gray-600 flex items-center gap-1">
              عرض الكل <ChevronRight size={14} />
            </button>
          </div>
          {orders.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-6">لا توجد طلبات بعد</p>
          ) : (
            <div className="space-y-3">
              {orders.slice(0, 5).map(order => (
                <div key={order.id} className="flex items-center justify-between py-2 border-b border-gray-50">
                  <div>
                    <p className="text-sm font-bold text-gray-900">{order.userName}</p>
                    <p className="text-xs text-gray-400">{order.productName}</p>
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-bold text-gray-900">{order.total.toLocaleString()} EGP</p>
                    <OrderStatusBadge status={order.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-black text-gray-900">🤖 أداء الـ AI</h3>
          </div>
          {(() => {
            const aiMetrics = (() => { try { return JSON.parse(localStorage.getItem("onyx_ai_metrics") || "{}"); } catch { return {}; } })();
            const visitCount = parseInt(localStorage.getItem("onyx_visit_count") || "0");
            const orderCount = orders.filter(o => o.status !== "cancelled").length;
            const convRate = visitCount > 0 ? ((orderCount / visitCount) * 100).toFixed(1) : "0.0";
            return (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-purple-50 rounded-xl p-3 text-center">
                    <p className="text-2xl font-black text-purple-700">{aiMetrics.sessions || 0}</p>
                    <p className="text-xs text-purple-500 font-medium mt-0.5">محادثات AI</p>
                  </div>
                  <div className="bg-blue-50 rounded-xl p-3 text-center">
                    <p className="text-2xl font-black text-blue-700">{aiMetrics.orders || 0}</p>
                    <p className="text-xs text-blue-500 font-medium mt-0.5">طلبات من AI</p>
                  </div>
                  <div className="bg-green-50 rounded-xl p-3 text-center">
                    <p className="text-2xl font-black text-green-700">{visitCount}</p>
                    <p className="text-xs text-green-500 font-medium mt-0.5">إجمالي الزيارات</p>
                  </div>
                  <div className="bg-orange-50 rounded-xl p-3 text-center">
                    <p className="text-2xl font-black text-orange-700">{convRate}%</p>
                    <p className="text-xs text-orange-500 font-medium mt-0.5">معدل التحويل</p>
                  </div>
                </div>
                {aiMetrics.lastUsed && (
                  <p className="text-xs text-gray-400 text-center">آخر استخدام: {new Date(aiMetrics.lastUsed).toLocaleString("ar-EG")}</p>
                )}
              </div>
            );
          })()}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <h3 className="font-black text-gray-900 mb-4">🏆 أفضل المسوقين</h3>
        {activeAffiliates.length === 0 ? (
          <p className="text-gray-400 text-sm text-center py-4">لا توجد إحالات بعد</p>
        ) : (
          <div className="divide-y divide-gray-50">
            {activeAffiliates.slice(0, 5).map((aff, i) => (
              <div key={aff.userId} className="flex items-center gap-3 py-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm flex-shrink-0 ${
                  i === 0 ? "bg-yellow-400 text-white" : i === 1 ? "bg-gray-300 text-gray-700" : i === 2 ? "bg-amber-600 text-white" : "bg-gray-100 text-gray-500 font-bold"
                }`}>
                  {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}`}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-gray-900 text-sm truncate">{aff.name}</p>
                  <p className="text-xs text-gray-400">{aff.referralOrders} طلب</p>
                </div>
                <p className="font-black text-gray-900 text-sm">{aff.referralEarnings.toLocaleString()} EGP</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {(() => {
        const notifications: Array<{ type: "warning" | "info" | "success"; text: string; action?: string; tab?: AdminTab }> = [];
        const pendingOrds = orders.filter(o => o.status === "pending");
        if (pendingOrds.length > 0) notifications.push({ type: "warning", text: `${pendingOrds.length} طلب جديد بانتظار المعالجة`, action: "إدارة الطلبات", tab: "orders" });
        const outOfStock = products.filter(p => !p.inStock);
        if (outOfStock.length > 0) notifications.push({ type: "warning", text: `${outOfStock.length} منتج غير متوفر`, action: "إدارة المنتجات", tab: "products" });
        if (activeAffiliates.length > 0) notifications.push({ type: "success", text: `${activeAffiliates.length} مسوق نشط حالياً — أفضل أداء: ${activeAffiliates[0]?.name}` });
        if (notifications.length === 0) return null;
        return (
          <div className="space-y-3">
            <h3 className="font-black text-gray-900">🔔 التنبيهات</h3>
            {notifications.map((n, i) => (
              <div key={i} className={`flex items-center gap-4 rounded-2xl p-4 border ${
                n.type === "warning" ? "bg-yellow-50 border-yellow-200" : n.type === "success" ? "bg-green-50 border-green-200" : "bg-blue-50 border-blue-200"
              }`}>
                <div className={`text-lg flex-shrink-0`}>{n.type === "warning" ? "⚠️" : n.type === "success" ? "✅" : "ℹ️"}</div>
                <p className={`flex-1 text-sm font-bold ${n.type === "warning" ? "text-yellow-800" : n.type === "success" ? "text-green-800" : "text-blue-800"}`}>{n.text}</p>
                {n.action && n.tab && (
                  <button onClick={() => onNavigate(n.tab!)} className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-colors ${
                    n.type === "warning" ? "bg-yellow-100 text-yellow-700 hover:bg-yellow-200" : "bg-green-100 text-green-700 hover:bg-green-200"
                  }`}>{n.action}</button>
                )}
              </div>
            ))}
          </div>
        );
      })()}
    </div>
  );
}

function PointsAdjustPanel({
  account,
  onAdjust,
  onClose,
}: {
  account: RewardsAccount;
  onAdjust: (userId: string, delta: number, note: string) => void;
  onClose: () => void;
}) {
  const [delta, setDelta] = useState("");
  const [note, setNote] = useState("");
  const num = Number(delta);
  const isValid = delta !== "" && !isNaN(num) && num !== 0;
  return (
    <div className="border border-gray-100 rounded-2xl bg-gray-50 p-4 space-y-3 mt-2">
      <p className="text-xs font-black text-gray-600">تعديل نقاط: {account.name}</p>
      <div className="flex gap-2">
        <input
          type="number"
          value={delta}
          onChange={e => setDelta(e.target.value)}
          placeholder="مثال: +100 أو -50"
          className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black/10 bg-white"
        />
      </div>
      <input
        value={note}
        onChange={e => setNote(e.target.value)}
        placeholder="سبب التعديل (اختياري)"
        className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black/10 bg-white"
      />
      <div className="flex gap-2">
        <button
          onClick={() => { if (isValid) { onAdjust(account.userId, num, note); onClose(); } }}
          disabled={!isValid}
          className={`flex-1 py-2 rounded-xl text-sm font-bold transition-colors ${
            isValid && num > 0 ? "bg-green-600 text-white hover:bg-green-700" :
            isValid && num < 0 ? "bg-red-500 text-white hover:bg-red-600" :
            "bg-gray-200 text-gray-400 cursor-not-allowed"
          }`}
        >
          {isValid ? (num > 0 ? `إضافة ${num} نقطة` : `خصم ${Math.abs(num)} نقطة`) : "أدخل قيمة"}
        </button>
        <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-bold border border-gray-200 text-gray-500 hover:bg-white transition-colors">
          إلغاء
        </button>
      </div>
    </div>
  );
}

function RewardsTab({ showToast }: { showToast: (msg: string, type: "success" | "error") => void }) {
  const [settings, setSettings] = useState<RewardsSettings>(getRewardsSettings);
  const [accounts, setAccounts] = useState<RewardsAccount[]>(getAllRewardsAccounts);
  const [search, setSearch] = useState("");
  const [adjustingId, setAdjustingId] = useState<string | null>(null);

  const refresh = () => {
    setSettings(getRewardsSettings());
    setAccounts(getAllRewardsAccounts());
  };

  useEffect(() => {
    const handler = () => refresh();
    window.addEventListener("onyx_rewards_updated", handler);
    return () => window.removeEventListener("onyx_rewards_updated", handler);
  }, []);

  const handleSave = () => {
    const updated = updateRewardsSettings(settings);
    setSettings(updated);
    showToast("تم حفظ إعدادات النقاط", "success");
  };

  const handleAdjust = (userId: string, delta: number, note: string) => {
    adminAdjustPoints(userId, delta, note);
    refresh();
    showToast(delta > 0 ? `تم إضافة ${delta} نقطة ✅` : `تم خصم ${Math.abs(delta)} نقطة`, delta > 0 ? "success" : "error");
  };

  const totalPoints = accounts.reduce((sum, a) => sum + a.points, 0);
  const filtered = accounts.filter(a =>
    a.name.toLowerCase().includes(search.toLowerCase()) ||
    (a.phone || "").includes(search) ||
    (a.email || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard title="عدد الحسابات" value={accounts.length} icon={<Users size={20} />} color="blue" />
        <StatCard title="إجمالي النقاط" value={totalPoints.toLocaleString()} icon={<TrendingUp size={20} />} color="orange" />
        <StatCard title="قيمة النقطة" value={`${settings.pointValue} EGP`} icon={<Banknote size={20} />} color="green" />
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 bg-orange-50 text-orange-600 rounded-xl flex items-center justify-center">
            <TrendingUp size={20} />
          </div>
          <div>
            <h2 className="text-lg font-black text-gray-900">⚙️ إعدادات نظام النقاط</h2>
            <p className="text-sm text-gray-400">تحكم كامل في قواعد النقاط والعمولة — النقاط لا تُضاف إلا بعد موافقة الأدمن</p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-gray-50 rounded-xl p-4">
            <label className="block text-xs font-black text-gray-500 mb-2 uppercase tracking-wide">كل كم جنيه = 1 نقطة</label>
            <input
              type="number"
              min={1}
              value={settings.pointsPerAmount}
              onChange={e => setSettings(prev => ({ ...prev, pointsPerAmount: Number(e.target.value) }))}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black/10 bg-white font-bold"
            />
            <p className="text-xs text-gray-400 mt-2">مثال: 10 يعني كل 10 جنيه = 1 نقطة</p>
          </div>
          <div className="bg-gray-50 rounded-xl p-4">
            <label className="block text-xs font-black text-gray-500 mb-2 uppercase tracking-wide">قيمة النقطة بالجنيه</label>
            <input
              type="number"
              min={0.1}
              step={0.1}
              value={settings.pointValue}
              onChange={e => setSettings(prev => ({ ...prev, pointValue: Number(e.target.value) }))}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black/10 bg-white font-bold"
            />
            <p className="text-xs text-gray-400 mt-2">كل نقطة = كذا جنيه عند الاستبدال</p>
          </div>
          <div className="bg-gray-50 rounded-xl p-4">
            <label className="block text-xs font-black text-gray-500 mb-2 uppercase tracking-wide">هدية أول تسجيل</label>
            <input
              type="number"
              min={0}
              value={settings.welcomeBonus}
              onChange={e => setSettings(prev => ({ ...prev, welcomeBonus: Number(e.target.value) }))}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black/10 bg-white font-bold"
            />
            <p className="text-xs text-gray-400 mt-2">نقاط هدية عند أول تسجيل</p>
          </div>
          <div className="bg-gray-50 rounded-xl p-4">
            <label className="block text-xs font-black text-gray-500 mb-2 uppercase tracking-wide">نسبة عمولة المسوقين %</label>
            <input
              type="number"
              min={0}
              max={100}
              value={settings.affiliateCommissionPercent}
              onChange={e => setSettings(prev => ({ ...prev, affiliateCommissionPercent: Number(e.target.value) }))}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black/10 bg-white font-bold"
            />
            <p className="text-xs text-gray-400 mt-2">النسبة الافتراضية لكل المسوقين</p>
          </div>
        </div>

        <div className="mt-5 p-4 bg-yellow-50 border border-yellow-200 rounded-xl text-sm text-yellow-800 font-medium">
          ⚠️ النقاط لا تُضاف تلقائياً — فقط عند ضغط زر "تأكيد + إعطاء النقاط" في صفحة الطلبات
        </div>

        <button onClick={handleSave} className="mt-4 bg-black text-white font-bold rounded-xl px-6 py-3 hover:bg-gray-800 transition-colors text-sm">
          💾 حفظ الإعدادات
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between gap-4">
          <p className="font-black text-gray-900">💎 إدارة نقاط المستخدمين</p>
          <div className="relative flex-1 max-w-sm">
            <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="بحث بالاسم أو الهاتف..."
              className="w-full border border-gray-200 rounded-xl pr-9 pl-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
            />
          </div>
          <button onClick={refresh} className="p-2 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors">
            <RefreshCw size={15} />
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Users size={36} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-400 text-sm font-medium">لا توجد حسابات بعد</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {filtered.map(account => (
              <div key={account.userId} className="px-6 py-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center flex-shrink-0">
                      <span className="text-orange-600 font-black text-sm">{account.name.charAt(0)}</span>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900">{account.name}</p>
                      <p className="text-xs text-gray-400">{account.phone || account.email}</p>
                      {account.lastOrderAt && (
                        <p className="text-xs text-gray-300 mt-0.5">آخر طلب: {new Date(account.lastOrderAt).toLocaleDateString("ar-EG")}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-left">
                      <p className="text-xl font-black text-gray-900">{account.points.toLocaleString()}</p>
                      <p className="text-xs text-gray-400">نقطة = {Math.round(account.points * settings.pointValue).toLocaleString()} EGP</p>
                    </div>
                    <button
                      onClick={() => setAdjustingId(adjustingId === account.userId ? null : account.userId)}
                      className={`p-2.5 rounded-xl border text-sm font-bold transition-colors ${
                        adjustingId === account.userId
                          ? "bg-black text-white border-black"
                          : "border-gray-200 text-gray-600 hover:bg-gray-50"
                      }`}
                    >
                      ✏️
                    </button>
                  </div>
                </div>
                {adjustingId === account.userId && (
                  <PointsAdjustPanel
                    account={account}
                    onAdjust={handleAdjust}
                    onClose={() => setAdjustingId(null)}
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function AffiliateCard({
  account,
  orders,
  defaultCommission,
  onUpdate,
  showToast,
}: {
  account: RewardsAccount;
  orders: SavedOrder[];
  defaultCommission: number;
  onUpdate: () => void;
  showToast: (msg: string, type: "success" | "error") => void;
}) {
  const [showOrders, setShowOrders] = useState(false);
  const [editingCommission, setEditingCommission] = useState(false);
  const [commissionVal, setCommissionVal] = useState("");
  const [editingEarnings, setEditingEarnings] = useState(false);
  const [earningsVal, setEarningsVal] = useState("");
  const link = getAffiliateLink(account.userId);
  const affOrders = orders.filter(o => o.referrerId === account.userId);
  const commission = account.customCommissionPercent ?? defaultCommission;
  const isSuspended = account.status === "suspended";

  const copyLink = () => {
    navigator.clipboard.writeText(link);
    showToast("✅ تم نسخ رابط المسوق", "success");
  };

  const saveCommission = () => {
    const val = Number(commissionVal);
    if (isNaN(val) || val < 0 || val > 100) { showToast("نسبة غير صحيحة", "error"); return; }
    updateAffiliateCommission(account.userId, val);
    onUpdate();
    setEditingCommission(false);
    setCommissionVal("");
    showToast(`تم تحديث عمولة ${account.name} إلى ${val}%`, "success");
  };

  const saveEarnings = () => {
    const delta = Number(earningsVal);
    if (!earningsVal || isNaN(delta)) { showToast("أدخل قيمة صحيحة", "error"); return; }
    adjustAffiliateEarnings(account.userId, delta);
    onUpdate();
    setEditingEarnings(false);
    setEarningsVal("");
    showToast(delta > 0 ? `تمت إضافة ${delta} EGP` : `تم خصم ${Math.abs(delta)} EGP`, "success");
  };

  const toggleStatus = () => {
    const next = isSuspended ? "active" : "suspended";
    setAffiliateStatus(account.userId, next);
    onUpdate();
    showToast(next === "active" ? `✅ تم تفعيل ${account.name}` : `⛔ تم إيقاف ${account.name}`, "success");
  };

  const resetEarnings = () => {
    if (!confirm(`تصفير أرباح ${account.name}؟`)) return;
    resetAffiliateEarnings(account.userId);
    onUpdate();
    showToast("تم تصفير الأرباح", "success");
  };

  return (
    <div className={`bg-white rounded-2xl border transition-all ${isSuspended ? "border-red-100 opacity-75" : "border-gray-100"}`}>
      <div className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-black text-lg flex-shrink-0 ${isSuspended ? "bg-red-50 text-red-400" : "bg-black text-white"}`}>
              {account.name.charAt(0)}
            </div>
            <div>
              <p className="font-black text-gray-900 text-sm leading-tight">{account.name}</p>
              <p className="text-gray-400 text-xs mt-0.5">{account.phone || account.email}</p>
            </div>
          </div>
          <span className={`text-[11px] font-black px-2.5 py-1 rounded-full flex-shrink-0 ${isSuspended ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}>
            {isSuspended ? "⛔ موقوف" : "✅ نشط"}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="bg-gray-50 rounded-xl p-3 text-center">
            <p className="text-xl font-black text-gray-900">{account.referralOrders}</p>
            <p className="text-[11px] text-gray-500 mt-0.5">طلب</p>
          </div>
          <div className="bg-green-50 rounded-xl p-3 text-center">
            <p className="text-base font-black text-green-700 leading-tight">{account.referralEarnings.toLocaleString()}</p>
            <p className="text-[11px] text-gray-500 mt-0.5">EGP ربح</p>
          </div>
          <div className={`rounded-xl p-3 text-center cursor-pointer ${editingCommission ? "bg-black" : "bg-blue-50 hover:bg-blue-100"} transition-colors`} onClick={() => { setEditingCommission(true); setCommissionVal(String(commission)); }}>
            <p className={`text-xl font-black ${editingCommission ? "text-white" : "text-blue-700"}`}>{commission}%</p>
            <p className={`text-[11px] mt-0.5 ${editingCommission ? "text-blue-200" : "text-gray-500"}`}>عمولة</p>
          </div>
        </div>

        {editingCommission && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 mb-3 space-y-2">
            <p className="text-xs font-black text-blue-800">تعديل نسبة عمولة {account.name}</p>
            <div className="flex gap-2">
              <input
                type="number"
                autoFocus
                min={0} max={100}
                value={commissionVal}
                onChange={e => setCommissionVal(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") saveCommission(); if (e.key === "Escape") setEditingCommission(false); }}
                placeholder="النسبة % (0-100)"
                className="flex-1 border border-blue-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 bg-white font-bold"
              />
              <button onClick={saveCommission} className="bg-blue-600 text-white font-bold rounded-xl px-4 py-2 text-sm hover:bg-blue-700 transition-colors">حفظ</button>
              <button onClick={() => setEditingCommission(false)} className="border border-blue-200 text-blue-600 font-bold rounded-xl px-3 py-2 text-sm hover:bg-white transition-colors">✕</button>
            </div>
          </div>
        )}

        {editingEarnings && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-3 mb-3 space-y-2">
            <p className="text-xs font-black text-green-800">تعديل أرباح {account.name} (+إضافة / -خصم)</p>
            <div className="flex gap-2">
              <input
                type="number"
                autoFocus
                value={earningsVal}
                onChange={e => setEarningsVal(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") saveEarnings(); if (e.key === "Escape") setEditingEarnings(false); }}
                placeholder="مثال: +500 أو -200"
                className="flex-1 border border-green-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-300 bg-white font-bold"
              />
              <button onClick={saveEarnings} className="bg-green-600 text-white font-bold rounded-xl px-4 py-2 text-sm hover:bg-green-700 transition-colors">حفظ</button>
              <button onClick={() => setEditingEarnings(false)} className="border border-green-200 text-green-700 font-bold rounded-xl px-3 py-2 text-sm hover:bg-white transition-colors">✕</button>
            </div>
          </div>
        )}

        <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 mb-3">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-wide mb-2">🔗 رابط المسوق</p>
          <div className="flex items-center gap-2">
            <p className="flex-1 text-[11px] text-gray-500 truncate font-mono" dir="ltr">{link}</p>
            <button
              onClick={copyLink}
              className="flex items-center gap-1.5 bg-black text-white font-black text-xs px-3 py-1.5 rounded-lg hover:bg-gray-800 transition-colors flex-shrink-0"
            >
              <Link2 size={12} />
              نسخ
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-2">
          <button
            onClick={() => setEditingCommission(v => !v)}
            className="flex items-center justify-center gap-1.5 border border-blue-200 text-blue-700 bg-blue-50 hover:bg-blue-100 font-bold rounded-xl py-2 text-xs transition-colors"
          >
            <TrendingUp size={13} />
            تعديل العمولة
          </button>
          <button
            onClick={() => setEditingEarnings(v => !v)}
            className="flex items-center justify-center gap-1.5 border border-green-200 text-green-700 bg-green-50 hover:bg-green-100 font-bold rounded-xl py-2 text-xs transition-colors"
          >
            <Banknote size={13} />
            تعديل الأرباح
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={toggleStatus}
            className={`flex items-center justify-center gap-1 font-bold rounded-xl py-2 text-xs transition-colors border ${
              isSuspended
                ? "border-green-200 text-green-700 bg-green-50 hover:bg-green-100"
                : "border-orange-200 text-orange-700 bg-orange-50 hover:bg-orange-100"
            }`}
          >
            {isSuspended ? <UserCheck size={13} /> : <UserX size={13} />}
            {isSuspended ? "تفعيل" : "إيقاف"}
          </button>
          <button
            onClick={resetEarnings}
            className="flex items-center justify-center gap-1 border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 font-bold rounded-xl py-2 text-xs transition-colors"
          >
            <RotateCcw size={13} />
            تصفير
          </button>
          <button
            onClick={() => setShowOrders(v => !v)}
            className={`flex items-center justify-center gap-1 font-bold rounded-xl py-2 text-xs transition-colors border ${
              showOrders ? "bg-black text-white border-black" : "border-gray-200 text-gray-600 hover:bg-gray-50"
            }`}
          >
            <ShoppingBag size={13} />
            {affOrders.length > 0 ? `${affOrders.length} طلب` : "الطلبات"}
          </button>
        </div>
      </div>

      {showOrders && (
        <div className="border-t border-gray-100">
          {affOrders.length === 0 ? (
            <p className="text-center py-6 text-sm text-gray-400">لا توجد طلبات بعد</p>
          ) : (
            <div className="divide-y divide-gray-50">
              {affOrders.map(order => (
                <div key={order.id} className="px-5 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-gray-900">{order.userName}</p>
                    <p className="text-xs text-gray-400 line-clamp-1">{order.productName}</p>
                    <p className="text-xs text-gray-300">{new Date(order.createdAt).toLocaleDateString("ar-EG")}</p>
                  </div>
                  <div className="text-left flex-shrink-0">
                    <p className="text-sm font-black text-gray-900">{order.total.toLocaleString()} EGP</p>
                    {order.affiliateCommission ? <p className="text-xs font-black text-green-600">+{order.affiliateCommission.toLocaleString()} EGP</p> : null}
                    <OrderStatusBadge status={order.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function AffiliatesTab({ showToast }: { showToast: (msg: string, type: "success" | "error") => void }) {
  const [accounts, setAccounts] = useState<RewardsAccount[]>(getAllRewardsAccounts);
  const [orders, setOrders] = useState<SavedOrder[]>(getAllOrders);
  const [settings, setSettings] = useState<RewardsSettings>(getRewardsSettings);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "suspended">("all");

  const refresh = () => {
    setAccounts(getAllRewardsAccounts());
    setOrders(getAllOrders());
    setSettings(getRewardsSettings());
  };

  useEffect(() => {
    const handler = () => refresh();
    window.addEventListener("onyx_rewards_updated", handler);
    window.addEventListener("onyx_orders_updated", handler);
    return () => {
      window.removeEventListener("onyx_rewards_updated", handler);
      window.removeEventListener("onyx_orders_updated", handler);
    };
  }, []);

  const allAffiliates = accounts;
  const activeCount = allAffiliates.filter(a => a.status !== "suspended").length;
  const totalEarnings = allAffiliates.reduce((s, a) => s + a.referralEarnings, 0);
  const totalOrders = allAffiliates.reduce((s, a) => s + a.referralOrders, 0);

  const filtered = allAffiliates.filter(a => {
    const matchSearch =
      a.name.toLowerCase().includes(search.toLowerCase()) ||
      (a.phone || "").includes(search) ||
      (a.email || "").toLowerCase().includes(search.toLowerCase());
    const matchFilter =
      filter === "all" ? true :
      filter === "active" ? a.status !== "suspended" :
      a.status === "suspended";
    return matchSearch && matchFilter;
  });

  return (
    <div className="space-y-5" dir="rtl">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white border border-gray-100 rounded-2xl p-4 text-center">
          <p className="text-2xl font-black text-gray-900">{allAffiliates.length}</p>
          <p className="text-xs text-gray-500 mt-1 font-medium">إجمالي المستخدمين</p>
        </div>
        <div className="bg-white border border-green-100 rounded-2xl p-4 text-center">
          <p className="text-2xl font-black text-green-700">{activeCount}</p>
          <p className="text-xs text-gray-500 mt-1 font-medium">مسوق نشط</p>
        </div>
        <div className="bg-white border border-blue-100 rounded-2xl p-4 text-center">
          <p className="text-2xl font-black text-blue-700">{totalOrders}</p>
          <p className="text-xs text-gray-500 mt-1 font-medium">إجمالي الطلبات</p>
        </div>
        <div className="bg-white border border-orange-100 rounded-2xl p-4 text-center">
          <p className="text-lg font-black text-orange-700">{totalEarnings.toLocaleString()}</p>
          <p className="text-xs text-gray-500 mt-1 font-medium">EGP إجمالي العمولات</p>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-start gap-3">
        <Link2 size={18} className="text-blue-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-black text-blue-900">كيف تعمل روابط المسوقين؟</p>
          <p className="text-xs text-blue-700 mt-1 leading-relaxed">كل مستخدم مسجل لديه رابط خاص. شارك الرابط مع المسوق — عندما يشتري أي شخص عبر رابطه، يحصل تلقائياً على عمولته. اضغط زر <strong>نسخ</strong> على أي كارت لنسخ الرابط.</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="بحث بالاسم أو الهاتف أو الإيميل..."
            className="w-full border border-gray-200 rounded-xl pr-10 pl-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black/10 bg-white"
          />
        </div>
        <div className="flex gap-2">
          {(["all", "active", "suspended"] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2.5 rounded-xl text-sm font-bold border transition-colors ${filter === f ? "bg-black text-white border-black" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}
            >
              {f === "all" ? "الكل" : f === "active" ? "النشطون" : "الموقوفون"}
            </button>
          ))}
          <button onClick={refresh} className="p-2.5 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors">
            <RefreshCw size={15} />
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center">
          <Trophy size={40} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500 font-bold">لا توجد نتائج</p>
          <p className="text-gray-400 text-sm mt-1">جرب تغيير كلمة البحث أو الفلتر</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-400 font-medium">{filtered.length} مستخدم — اضغط على أي كارت للتحكم أو نسخ الرابط</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map(account => (
              <AffiliateCard
                key={account.userId}
                account={account}
                orders={orders}
                defaultCommission={settings.affiliateCommissionPercent}
                onUpdate={refresh}
                showToast={showToast}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function CouponsTab({ showToast }: { showToast: (msg: string, type: "success" | "error") => void }) {
  const [coupons, setCoupons] = useState<Coupon[]>(getAllCoupons);
  const [code, setCode] = useState("");
  const [discountPercent, setDiscountPercent] = useState(10);
  const [maxUses, setMaxUses] = useState(50);
  const [expiresAt, setExpiresAt] = useState(() => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));

  const refresh = () => setCoupons(getAllCoupons());

  useEffect(() => {
    const handler = () => refresh();
    window.addEventListener("onyx_coupons_updated", handler);
    return () => window.removeEventListener("onyx_coupons_updated", handler);
  }, []);

  const handleCreate = () => {
    try {
      createCoupon({
        code,
        discountPercent,
        maxUses,
        expiresAt: new Date(`${expiresAt}T23:59:59`).toISOString(),
      });
      setCode("");
      setDiscountPercent(10);
      setMaxUses(50);
      refresh();
      showToast("تم إنشاء كود الخصم بنجاح", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "حدث خطأ أثناء إنشاء الكوبون", "error");
    }
  };

  const handleDelete = (id: string) => {
    deleteCoupon(id);
    refresh();
    showToast("تم حذف الكوبون", "success");
  };

  const handleToggle = (id: string) => {
    toggleCouponActive(id);
    refresh();
    showToast("تم تحديث حالة الكوبون", "success");
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 bg-red-50 text-red-600 rounded-xl flex items-center justify-center">
            <BadgePercent size={20} />
          </div>
          <div>
            <h2 className="text-lg font-black text-gray-900">كوبون جديد</h2>
            <p className="text-sm text-gray-400">أنشئ كود خصم بنسبة ومدة وعدد استخدامات محدد</p>
          </div>
        </div>

        <div className="grid md:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-bold text-gray-400 mb-2">اسم الكود</label>
            <input
              value={code}
              onChange={e => setCode(e.target.value.toUpperCase())}
              placeholder="ONYX10"
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 mb-2">نسبة الخصم %</label>
            <input
              type="number"
              min={1}
              max={100}
              value={discountPercent}
              onChange={e => setDiscountPercent(Number(e.target.value))}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 mb-2">تاريخ الانتهاء</label>
            <input
              type="date"
              value={expiresAt}
              onChange={e => setExpiresAt(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 mb-2">عدد الاستخدامات</label>
            <input
              type="number"
              min={1}
              value={maxUses}
              onChange={e => setMaxUses(Number(e.target.value))}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
            />
          </div>
        </div>

        <button
          onClick={handleCreate}
          className="mt-5 flex items-center gap-2 bg-black text-white font-bold rounded-xl px-5 py-2.5 hover:bg-gray-800 transition-colors text-sm"
        >
          <Plus size={16} />
          إنشاء الكوبون
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between">
          <p className="text-sm font-bold text-gray-500">{coupons.length} كوبون</p>
          <button onClick={refresh} className="p-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-500">
            <RefreshCw size={16} />
          </button>
        </div>
        {coupons.length === 0 ? (
          <div className="p-16 text-center">
            <BadgePercent size={40} className="mx-auto text-gray-200 mb-3" />
            <p className="text-gray-400 font-medium">لا توجد كوبونات</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {coupons.map(coupon => {
              const expired = new Date(coupon.expiresAt).getTime() < Date.now();
              const exhausted = coupon.usedCount >= coupon.maxUses;
              return (
                <div key={coupon.id} className="px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${coupon.active && !expired && !exhausted ? "bg-green-50 text-green-600" : "bg-gray-100 text-gray-400"}`}>
                      <BadgePercent size={18} />
                    </div>
                    <div>
                      <p className="font-black text-gray-900 tracking-wider" dir="ltr">{coupon.code}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        خصم {coupon.discountPercent}% · مستخدم {coupon.usedCount}/{coupon.maxUses} · ينتهي {new Date(coupon.expiresAt).toLocaleDateString("ar-EG")}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-black px-2 py-1 rounded-full ${expired ? "bg-red-100 text-red-700" : exhausted ? "bg-orange-100 text-orange-700" : coupon.active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                      {expired ? "منتهي" : exhausted ? "مستهلك" : coupon.active ? "نشط" : "متوقف"}
                    </span>
                    <button onClick={() => handleToggle(coupon.id)} className="px-3 py-2 rounded-xl text-xs font-bold border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors">
                      {coupon.active ? "إيقاف" : "تفعيل"}
                    </button>
                    <button onClick={() => handleDelete(coupon.id)} className="p-2 rounded-xl text-red-400 hover:bg-red-50 hover:text-red-600 transition-colors">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${ORDER_STATUS_COLORS[status]}`}>
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}

function CategoriesTab({ showToast }: { showToast: (msg: string, type: "success" | "error") => void }) {
  const [categories, setCategories] = useState(getLocalCategories);
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const refresh = () => setCategories(getLocalCategories());

  const handleAdd = () => {
    if (!newName.trim()) return;
    try {
      addLocalCategory(newName.trim());
      refresh();
      setNewName("");
      setAdding(false);
      showToast("تم إضافة الفئة بنجاح", "success");
    } catch {
      showToast("حدث خطأ أثناء إضافة الفئة", "error");
    }
  };

  const handleDelete = (id: string) => {
    try {
      deleteLocalCategory(id);
      refresh();
      setDeleteConfirm(null);
      showToast("تم حذف الفئة بنجاح", "success");
    } catch {
      showToast("حدث خطأ أثناء الحذف", "error");
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{categories.length} فئة</p>
        <button
          onClick={() => setAdding(true)}
          className="flex items-center gap-2 bg-black text-white font-bold rounded-xl px-5 py-2.5 hover:bg-gray-800 transition-colors text-sm"
        >
          <Plus size={16} />
          إضافة فئة
        </button>
      </div>

      {adding && (
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <h3 className="font-black text-gray-900 mb-4">فئة جديدة</h3>
          <div className="flex gap-3">
            <input
              type="text"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="اسم الفئة (مثال: هوديز)"
              className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
              autoFocus
              onKeyDown={e => e.key === "Enter" && handleAdd()}
            />
            <button onClick={handleAdd} disabled={!newName.trim()} className="bg-black text-white font-bold rounded-xl px-5 py-2.5 text-sm hover:bg-gray-800 transition-colors disabled:opacity-40">
              حفظ
            </button>
            <button onClick={() => { setAdding(false); setNewName(""); }} className="border border-gray-200 text-gray-600 font-bold rounded-xl px-4 py-2.5 text-sm hover:bg-gray-50 transition-colors">
              إلغاء
            </button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {categories.length === 0 ? (
          <div className="p-16 text-center">
            <Tag size={40} className="mx-auto text-gray-200 mb-3" />
            <p className="text-gray-400 font-medium">لا توجد فئات</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {categories.map(cat => (
              <div key={cat.id} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50/50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center">
                    <Tag size={14} className="text-gray-500" />
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-sm">{cat.name}</p>
                    <p className="text-xs text-gray-400 font-mono mt-0.5">{cat.slug}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {deleteConfirm === cat.id ? (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleDelete(cat.id)}
                        className="text-xs font-bold text-red-600 bg-red-50 px-3 py-1.5 rounded-lg hover:bg-red-100 transition-colors"
                      >
                        تأكيد الحذف
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(null)}
                        className="text-xs text-gray-400 hover:text-gray-600 px-2 py-1.5"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setDeleteConfirm(cat.id)}
                      className="p-2 rounded-lg text-red-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SectionBadge({ section }: { section: string }) {
  const styles: Record<string, string> = {
    new_collection: "bg-blue-100 text-blue-700",
    best_sellers: "bg-green-100 text-green-700",
    limited_edition: "bg-purple-100 text-purple-700",
  };
  const labels: Record<string, string> = {
    new_collection: "كولكشن جديد",
    best_sellers: "الأكثر مبيعاً",
    limited_edition: "إصدار محدود",
  };
  return (
    <span className={`text-xs font-bold px-3 py-1 rounded-full ${styles[section] || "bg-gray-100 text-gray-600"}`}>
      {labels[section] || section}
    </span>
  );
}

function ProductsTab({ showToast }: { showToast: (msg: string, type: "success" | "error") => void }) {
  const [products, setProducts] = useState<LocalProduct[]>(() => getAllLocalProducts());
  const [showForm, setShowForm] = useState(false);
  const [editData, setEditData] = useState<LocalProduct | null>(null);
  const [search, setSearch] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const refresh = () => setProducts(getAllLocalProducts());

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.category || "").toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = (id: number) => {
    try {
      deleteLocalProduct(id);
      refresh();
      setDeleteConfirm(null);
      showToast("تم حذف المنتج بنجاح", "success");
    } catch {
      showToast("فشل حذف المنتج", "error");
    }
  };

  if (showForm || editData) {
    return (
      <ProductFormPage
        initialData={editData}
        onBack={() => { setShowForm(false); setEditData(null); }}
        onSuccess={(msg) => {
          setShowForm(false);
          setEditData(null);
          refresh();
          showToast(msg || "تم الحفظ بنجاح ✓", "success");
        }}
        onError={(msg) => showToast(msg || "حدث خطأ أثناء الحفظ", "error")}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="relative flex-1">
          <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="بحث في المنتجات..."
            className="w-full border border-gray-200 rounded-xl pr-10 pl-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
          />
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-black text-white font-bold rounded-xl px-5 py-2.5 hover:bg-gray-800 transition-colors text-sm whitespace-nowrap"
        >
          <Plus size={16} />
          إضافة منتج
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center">
          <Package size={40} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500 font-medium">{search ? "لا توجد نتائج للبحث" : "لا توجد منتجات"}</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-right text-xs font-bold text-gray-400 px-6 py-4 uppercase tracking-wide">المنتج</th>
                  <th className="text-right text-xs font-bold text-gray-400 px-4 py-4 uppercase tracking-wide">السعر</th>
                  <th className="text-right text-xs font-bold text-gray-400 px-4 py-4 uppercase tracking-wide">القسم</th>
                  <th className="text-right text-xs font-bold text-gray-400 px-4 py-4 uppercase tracking-wide">المخزون</th>
                  <th className="px-4 py-4"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(product => (
                  <tr key={product.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-4">
                        <img src={product.imageUrl} alt={product.name} className="w-12 h-14 object-cover rounded-lg bg-gray-100 flex-shrink-0" />
                        <div>
                          <p className="font-bold text-gray-900">{product.name}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{product.category || "—"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 font-bold text-gray-900 whitespace-nowrap">{product.price.toLocaleString()} EGP</td>
                    <td className="px-4 py-4"><SectionBadge section={product.section} /></td>
                    <td className="px-4 py-4">
                      {product.inStock ? (
                        <span className="flex items-center gap-1.5 text-green-600 text-xs font-bold">
                          <span className="w-1.5 h-1.5 bg-green-500 rounded-full" />متوفر
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-red-500 text-xs font-bold">
                          <span className="w-1.5 h-1.5 bg-red-500 rounded-full" />نفد
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2 justify-end">
                        <button onClick={() => setEditData(product)} className="p-2 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors" title="تعديل">
                          <Edit size={15} />
                        </button>
                        {deleteConfirm === product.id ? (
                          <div className="flex items-center gap-1">
                            <button onClick={() => handleDelete(product.id)} className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition-colors font-bold text-xs">تأكيد</button>
                            <button onClick={() => setDeleteConfirm(null)} className="p-2 rounded-lg text-gray-400 hover:bg-gray-50 transition-colors text-xs">إلغاء</button>
                          </div>
                        ) : (
                          <button onClick={() => setDeleteConfirm(product.id)} className="p-2 rounded-lg text-red-500 hover:bg-red-50 transition-colors" title="حذف">
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

const productSchema = z.object({
  name: z.string().min(1, "الاسم مطلوب"),
  description: z.string().optional(),
  price: z.coerce.number().min(0, "السعر يجب أن يكون موجباً"),
  deposit: z.coerce.number().min(0).optional().default(0),
  imageUrl: z.string().min(1, "صورة المنتج مطلوبة"),
  category: z.string().optional().default(""),
  section: z.enum(["new_collection", "best_sellers", "limited_edition"]),
  inStock: z.boolean().default(true),
  limitedEditionExpiry: z.string().optional().nullable(),
});

type ProductFormValues = z.infer<typeof productSchema>;

function ProductFormPage({ initialData, onBack, onSuccess, onError }: {
  initialData?: LocalProduct | null;
  onBack: () => void;
  onSuccess: (msg?: string) => void;
  onError: (msg?: string) => void;
}) {
  const categories = getLocalCategories();
  const [isSaving, setIsSaving] = useState(false);
  const [sizes, setSizes] = useState<string[]>(initialData?.sizes ?? DEFAULT_SIZES);
  const [colors, setColors] = useState<string[]>(initialData?.colors ?? DEFAULT_COLORS);
  const [sizeInput, setSizeInput] = useState("");
  const [colorInput, setColorInput] = useState("");

  const addSize = (val: string) => {
    const trimmed = val.trim().toUpperCase();
    if (!trimmed || sizes.includes(trimmed)) { setSizeInput(""); return; }
    setSizes(prev => [...prev, trimmed]);
    setSizeInput("");
  };
  const removeSize = (s: string) => setSizes(prev => prev.filter(x => x !== s));

  const addColor = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed || colors.some(c => c.toLowerCase() === trimmed.toLowerCase())) { setColorInput(""); return; }
    const matched = Object.keys(COLOR_MAP).find(k => k.toLowerCase() === trimmed.toLowerCase()) || trimmed;
    setColors(prev => [...prev, matched]);
    setColorInput("");
  };
  const removeColor = (c: string) => setColors(prev => prev.filter(x => x !== c));

  const [imageUploading, setImageUploading] = useState(false);
  const [videoUploading, setVideoUploading] = useState(false);
  const [imagePreview, setImagePreview] = useState(initialData?.imageUrl || "");
  const [videoUrl, setVideoUrl] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const imgRef = useRef<HTMLInputElement>(null);
  const vidRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: initialData ? {
      name: initialData.name,
      description: initialData.description || "",
      price: initialData.price,
      deposit: initialData.deposit || 0,
      imageUrl: initialData.imageUrl,
      category: initialData.category || "",
      section: initialData.section,
      inStock: initialData.inStock,
      limitedEditionExpiry: initialData.limitedEditionExpiry || "",
    } : {
      name: "", description: "", price: 0, deposit: 0, imageUrl: "", category: "",
      section: "new_collection", inStock: true, limitedEditionExpiry: "",
    },
  });

  const processImageFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setUploadError("يرجى اختيار ملف صورة صحيح");
      return;
    }
    setImageUploading(true);
    setUploadError("");
    try {
      const url = await uploadFile(file, "image");
      const fullUrl = `${window.location.origin}${url}`;
      form.setValue("imageUrl", fullUrl);
      setImagePreview(fullUrl);
    } catch {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        form.setValue("imageUrl", dataUrl);
        setImagePreview(dataUrl);
      };
      reader.readAsDataURL(file);
    } finally {
      setImageUploading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processImageFile(file);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) await processImageFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoUploading(true);
    setUploadError("");
    try {
      const url = await uploadFile(file, "video");
      setVideoUrl(`${window.location.origin}${url}`);
    } catch {
      setUploadError("فشل رفع الفيديو، تأكد أن الملف mp4/webm");
    } finally {
      setVideoUploading(false);
    }
  };

  const onSubmit = (data: ProductFormValues) => {
    setIsSaving(true);
    try {
      const payload = {
        name: data.name,
        description: data.description || "",
        price: data.price,
        deposit: data.deposit || 0,
        imageUrl: data.imageUrl,
        category: data.category || "general",
        section: data.section,
        inStock: data.inStock,
        limitedEditionExpiry:
          data.section === "limited_edition" && data.limitedEditionExpiry
            ? new Date(data.limitedEditionExpiry).toISOString()
            : null,
        sizes: sizes.length > 0 ? sizes : DEFAULT_SIZES,
        colors: colors.length > 0 ? colors : DEFAULT_COLORS,
      };
      if (initialData) {
        updateLocalProduct(initialData.id, payload);
        onSuccess("تم تحديث المنتج بنجاح ✓");
      } else {
        createLocalProduct(payload);
        onSuccess("تم إضافة المنتج بنجاح ✓");
      }
    } catch {
      onError("حدث خطأ أثناء حفظ المنتج");
    } finally {
      setIsSaving(false);
    }
  };

  const isPending = isSaving;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <button onClick={onBack} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 transition-colors font-medium">
        <ChevronRight size={16} className="rotate-180" />
        رجوع إلى المنتجات
      </button>

      <div className="bg-white rounded-2xl border border-gray-100 p-8">
        <h2 className="text-xl font-black text-gray-900 mb-6">{initialData ? "تعديل المنتج" : "إضافة منتج جديد"}</h2>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-2 gap-5">
            <div className="col-span-2">
              <label className="block text-sm font-bold text-gray-700 mb-2">اسم المنتج <span className="text-red-500">*</span></label>
              <input {...form.register("name")} className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-black/10" />
              {form.formState.errors.name && <p className="text-red-500 text-xs mt-1">{form.formState.errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">السعر (جنيه) <span className="text-red-500">*</span></label>
              <input type="number" {...form.register("price")} className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-black/10" />
              {form.formState.errors.price && <p className="text-red-500 text-xs mt-1">{form.formState.errors.price.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-1.5">
                <Banknote size={14} className="text-yellow-600" />
                العربون (جنيه) <span className="text-gray-400 font-normal">(اختياري)</span>
              </label>
              <input type="number" min={0} {...form.register("deposit")} placeholder="0" className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-black/10" />
              <p className="text-xs text-gray-400 mt-1">القيمة التي يجب على العميل دفعها مقدماً لتأكيد الطلب</p>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">الفئة <span className="text-gray-400 font-normal">(اختياري)</span></label>
              <select {...form.register("category")} className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-black/10 bg-white">
                <option value="">بدون فئة</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.slug}>{cat.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">القسم</label>
              <select {...form.register("section")} className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-black/10 bg-white">
                <option value="new_collection">كولكشن جديد</option>
                <option value="best_sellers">الأكثر مبيعاً</option>
                <option value="limited_edition">إصدار محدود</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">حالة المخزون</label>
              <div className="flex items-center gap-3 mt-3">
                <button type="button" onClick={() => form.setValue("inStock", true)}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-bold border transition-all ${form.watch("inStock") ? "bg-green-600 text-white border-green-600" : "border-gray-200 text-gray-500"}`}>
                  متوفر
                </button>
                <button type="button" onClick={() => form.setValue("inStock", false)}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-bold border transition-all ${!form.watch("inStock") ? "bg-red-500 text-white border-red-500" : "border-gray-200 text-gray-500"}`}>
                  نفد
                </button>
              </div>
            </div>

            {form.watch("section") === "limited_edition" && (
              <div className="col-span-2">
                <label className="block text-sm font-bold text-gray-700 mb-2">تاريخ انتهاء العرض</label>
                <input type="datetime-local" {...form.register("limitedEditionExpiry")} className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-black/10" />
              </div>
            )}

            <div className="col-span-2">
              <label className="block text-sm font-bold text-gray-700 mb-2">الوصف</label>
              <textarea {...form.register("description")} rows={3} className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-black/10 resize-none" />
            </div>

            {/* Sizes */}
            <div className="col-span-2">
              <label className="block text-sm font-bold text-gray-700 mb-2">المقاسات المتاحة</label>
              <div className="flex flex-wrap gap-2 mb-2">
                {sizes.map(s => (
                  <span key={s} className="inline-flex items-center gap-1 bg-gray-100 text-gray-800 text-xs font-bold px-3 py-1.5 rounded-lg">
                    {s}
                    <button type="button" onClick={() => removeSize(s)} className="text-gray-400 hover:text-red-500 transition-colors">
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={sizeInput}
                  onChange={e => setSizeInput(e.target.value.toUpperCase())}
                  onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addSize(sizeInput); } }}
                  placeholder="S, M, L, XL ..."
                  dir="ltr"
                  className="flex-1 border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
                />
                <button type="button" onClick={() => addSize(sizeInput)} disabled={!sizeInput.trim()} className="bg-black text-white font-bold rounded-xl px-4 py-2 text-sm hover:bg-gray-800 transition-colors disabled:opacity-40">
                  إضافة
                </button>
              </div>
              <p className="text-xs text-gray-400 mt-1">اضغط Enter أو انقر إضافة لكل مقاس</p>
            </div>

            {/* Colors */}
            <div className="col-span-2">
              <label className="block text-sm font-bold text-gray-700 mb-2">الألوان المتاحة</label>
              <div className="flex flex-wrap gap-2 mb-2">
                {colors.map(c => {
                  const hex = getColorHex(c);
                  const isLight = hex === "#ffffff" || hex === "#f5f0e8" || hex === "#e5e7eb";
                  return (
                    <span key={c} className="inline-flex items-center gap-2 bg-gray-100 text-gray-800 text-xs font-bold px-3 py-1.5 rounded-lg">
                      <span
                        className={`w-4 h-4 rounded-full shrink-0 ${isLight ? "border border-gray-300" : ""}`}
                        style={{ backgroundColor: hex }}
                      />
                      {c}
                      <button type="button" onClick={() => removeColor(c)} className="text-gray-400 hover:text-red-500 transition-colors">
                        <X size={12} />
                      </button>
                    </span>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <input
                    type="text"
                    value={colorInput}
                    onChange={e => setColorInput(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addColor(colorInput); } }}
                    placeholder="Black, White, Red ..."
                    dir="ltr"
                    className="w-full border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
                  />
                  {colorInput.trim() && (
                    <span
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full border border-gray-300"
                      style={{ backgroundColor: getColorHex(Object.keys(COLOR_MAP).find(k => k.toLowerCase() === colorInput.trim().toLowerCase()) || colorInput) }}
                    />
                  )}
                </div>
                <button type="button" onClick={() => addColor(colorInput)} disabled={!colorInput.trim()} className="bg-black text-white font-bold rounded-xl px-4 py-2 text-sm hover:bg-gray-800 transition-colors disabled:opacity-40">
                  إضافة
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {Object.keys(COLOR_MAP).map(colorName => (
                  <button
                    key={colorName}
                    type="button"
                    onClick={() => addColor(colorName)}
                    disabled={colors.some(c => c.toLowerCase() === colorName.toLowerCase())}
                    className="flex items-center gap-1 text-[10px] font-bold text-gray-500 hover:text-gray-900 transition-colors disabled:opacity-30 disabled:cursor-default"
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-gray-200"
                      style={{ backgroundColor: getColorHex(colorName) }}
                    />
                    {colorName}
                  </button>
                ))}
              </div>
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-bold text-gray-700 mb-3">صورة المنتج <span className="text-red-500">*</span></label>
              <div className="flex gap-4">
                {imagePreview && (
                  <img src={imagePreview} alt="preview" className="w-24 h-28 object-cover rounded-xl border border-gray-200 flex-shrink-0" />
                )}
                <div className="flex-1 space-y-3">
                  <div
                    ref={dropRef}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => imgRef.current?.click()}
                    className={`w-full border-2 border-dashed rounded-xl py-6 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all ${
                      isDragging
                        ? "border-black bg-gray-50 scale-[1.01]"
                        : "border-gray-200 hover:border-gray-400 hover:bg-gray-50"
                    }`}
                  >
                    {imageUploading ? (
                      <Loader2 size={20} className="animate-spin text-gray-400" />
                    ) : (
                      <Image size={20} className={isDragging ? "text-black" : "text-gray-400"} />
                    )}
                    <span className={`text-sm font-medium ${isDragging ? "text-black" : "text-gray-500"}`}>
                      {imageUploading ? "جاري الرفع..." : isDragging ? "اتركها هنا!" : "اسحب الصورة هنا أو انقر للرفع"}
                    </span>
                    <span className="text-xs text-gray-400">JPG, PNG, WebP</span>
                  </div>
                  <input
                    type="text"
                    {...form.register("imageUrl")}
                    onChange={e => { form.setValue("imageUrl", e.target.value); setImagePreview(e.target.value); }}
                    placeholder="أو أدخل رابط الصورة"
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
                    dir="ltr"
                  />
                  <input ref={imgRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                </div>
              </div>
              {form.formState.errors.imageUrl && <p className="text-red-500 text-xs mt-1">{form.formState.errors.imageUrl.message}</p>}
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-bold text-gray-700 mb-3">فيديو الكولكشن <span className="text-gray-400 font-normal">(اختياري)</span></label>
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => vidRef.current?.click()}
                  disabled={videoUploading}
                  className="w-full border-2 border-dashed border-gray-200 rounded-xl py-4 flex items-center justify-center gap-2 text-sm font-medium text-gray-500 hover:border-gray-400 hover:text-gray-700 transition-colors"
                >
                  {videoUploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                  {videoUploading ? "جاري رفع الفيديو..." : "رفع فيديو (mp4, webm)"}
                </button>
                {videoUrl && <video src={videoUrl} controls className="w-full rounded-xl max-h-48 bg-gray-100" />}
                <input ref={vidRef} type="file" accept="video/mp4,video/webm,video/mov" className="hidden" onChange={handleVideoUpload} />
              </div>
            </div>

            {uploadError && (
              <div className="col-span-2 flex items-center gap-2 text-red-600 bg-red-50 rounded-xl px-4 py-3">
                <AlertCircle size={16} />
                <span className="text-sm">{uploadError}</span>
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={isPending}
              className="flex-1 bg-black text-white font-bold rounded-xl py-3 hover:bg-gray-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isPending ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
              {isPending ? "جاري الحفظ..." : "حفظ المنتج"}
            </button>
            <button type="button" onClick={onBack} className="px-6 border border-gray-200 text-gray-600 font-bold rounded-xl py-3 hover:bg-gray-50 transition-colors">
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function UsersTab() {
  const [users, setUsers] = useState(getAllUsers);
  const [search, setSearch] = useState("");

  const refresh = () => setUsers(getAllUsers());

  const filtered = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    (u.phone || "").includes(search) ||
    (u.email || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="بحث بالاسم أو الهاتف..."
            className="w-full border border-gray-200 rounded-xl pr-10 pl-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
          />
        </div>
        <button onClick={refresh} className="p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors text-gray-500">
          <RefreshCw size={16} />
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center">
          <Users size={40} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500 font-medium">لا يوجد مستخدمون مسجلون بعد</p>
          <p className="text-gray-400 text-sm mt-1">سيظهر المستخدمون هنا بعد تسجيل دخولهم</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between">
            <p className="text-sm font-bold text-gray-500">{filtered.length} مستخدم</p>
          </div>
          <div className="divide-y divide-gray-50">
            {filtered.map((u, i) => (
              <div key={i} className="flex items-center gap-4 px-6 py-4 hover:bg-gray-50/50 transition-colors">
                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <span className="text-gray-600 font-bold text-sm">{u.name.charAt(0)}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-gray-900 text-sm">{u.name}</p>
                  {u.phone && <p className="text-gray-400 text-xs mt-0.5">📱 {u.phone}</p>}
                  {u.email && <p className="text-gray-400 text-xs mt-0.5">📧 {u.email}</p>}
                </div>
                {u.registeredAt && (
                  <p className="text-xs text-gray-300 whitespace-nowrap">
                    {new Date(u.registeredAt).toLocaleDateString("ar-EG")}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function OrdersTab({ showToast }: { showToast: (msg: string, type: "success" | "error") => void }) {
  const [orders, setOrders] = useState(getAllOrders);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<SavedOrder | null>(null);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "all">("all");

  const refresh = () => setOrders(getAllOrders());

  const filtered = orders.filter(o => {
    const matchSearch = o.userName.toLowerCase().includes(search.toLowerCase()) ||
      o.productName.toLowerCase().includes(search.toLowerCase()) ||
      o.governorate.includes(search);
    const matchStatus = statusFilter === "all" || o.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const WHATSAPP_NUMBER = "201214540380";

  const handleStatusChange = (id: string, status: OrderStatus) => {
    updateOrderStatus(id, status);
    refresh();
    if (selected?.id === id) setSelected(prev => prev ? { ...prev, status } : null);
    showToast("تم تحديث حالة الطلب", "success");
  };

  const handleConfirmWithPoints = (order: SavedOrder) => {
    handleStatusChange(order.id, "confirmed");
    if (!order.pointsConfirmed && (order.pointsEarned || 0) > 0) {
      const userId = order.userPhone || order.userEmail || "";
      if (userId) {
        confirmOrderPoints({ orderId: order.id, userId: userId.trim().toLowerCase(), pointsEarned: order.pointsEarned! });
        markOrderPointsConfirmed(order.id);
      }
    }
    if (selected?.id === order.id) setSelected(prev => prev ? { ...prev, status: "confirmed", pointsConfirmed: true } : null);
    const msg = buildWhatsAppMessage(order, "confirmed");
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`, "_blank");
    showToast("تم تأكيد الطلب وإعطاء النقاط وإرسال واتساب ✅", "success");
    refresh();
  };

  const handleRejectWithoutPoints = (order: SavedOrder) => {
    handleStatusChange(order.id, "cancelled");
    showToast("تم رفض الطلب بدون نقاط ❌", "error");
  };

  const buildWhatsAppMessage = (order: SavedOrder, newStatus: string) => {
    const statusLabel: Record<string, string> = {
      confirmed: "مكتمل ✅",
      cancelled: "ملغي ❌",
      processing: "قيد التجهيز 🔄",
      shipped: "تم الشحن 🚚",
      pending: "تم الاستلام 📦",
    };
    let orderLines = "";
    if (order.isCart && order.cartItems) {
      orderLines = order.cartItems.map(item =>
        `• ${item.name} | المقاس: ${item.size} | اللون: ${item.color} | الكمية: ${item.quantity}`
      ).join("\n");
    } else {
      orderLines = `• ${order.productName} | المقاس: ${order.size} | اللون: ${order.color} | الكمية: ${order.quantity}`;
    }
    const msg =
      `مرحباً ${order.userName}،\n\n` +
      `🛍️ تم تحديث حالة طلبك من ONYX Store:\n` +
      `الحالة: ${statusLabel[newStatus] || newStatus}\n\n` +
      `📦 الطلب:\n${orderLines}\n\n` +
      `💰 الإجمالي: ${order.total.toLocaleString()} جنيه\n` +
      (order.depositAmount ? `💳 العربون: ${order.depositAmount.toLocaleString()} جنيه\n` : "") +
      `📍 ${order.governorate} - ${order.address}\n\n` +
      `شكراً لثقتك بنا! 🖤 ONYX Store`;
    return encodeURIComponent(msg);
  };

  const handleDelete = (id: string) => {
    deleteOrder(id);
    refresh();
    if (selected?.id === id) setSelected(null);
    showToast("تم حذف الطلب", "success");
  };

  useEffect(() => {
    const handler = () => refresh();
    window.addEventListener("onyx_order_placed", handler);
    return () => window.removeEventListener("onyx_order_placed", handler);
  }, []);

  if (selected) {
    return (
      <div className="max-w-xl mx-auto space-y-4">
        <button onClick={() => setSelected(null)} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 font-medium">
          <ChevronRight size={16} className="rotate-180" />
          رجوع إلى الطلبات
        </button>

        <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-gray-400 font-mono mb-1">{selected.id}</p>
              <h2 className="text-lg font-black text-gray-900">{selected.userName}</h2>
            </div>
            <OrderStatusBadge status={selected.status} />
          </div>

          <div className="space-y-4 divide-y divide-gray-100">
            <div className="pb-4">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">بيانات العميل</p>
              <div className="space-y-2">
                <InfoRow label="الاسم" value={selected.userName} />
                {selected.userPhone && <InfoRow label="الهاتف" value={selected.userPhone} />}
                {selected.userEmail && <InfoRow label="البريد الإلكتروني" value={selected.userEmail} />}
              </div>
            </div>

            <div className="py-4">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">تفاصيل الطلب</p>
              {selected.isCart && selected.cartItems ? (
                <div className="space-y-2">
                  {selected.cartItems.map((item, i) => (
                    <div key={i} className="bg-gray-50 rounded-xl p-3">
                      <p className="font-bold text-gray-900 text-sm">{item.name}</p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                        <span>المقاس: {item.size}</span>
                        <span>اللون: {item.color}</span>
                        <span>الكمية: {item.quantity}</span>
                      </div>
                      <p className="text-sm font-bold text-gray-700 mt-1">{(item.price * item.quantity).toLocaleString()} EGP</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-gray-50 rounded-xl p-3 space-y-2">
                  <InfoRow label="المنتج" value={selected.productName} />
                  <InfoRow label="المقاس" value={selected.size} />
                  <InfoRow label="اللون" value={selected.color} />
                  <InfoRow label="الكمية" value={String(selected.quantity)} />
                </div>
              )}
            </div>

            <div className="py-4">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">عنوان التوصيل</p>
              <div className="space-y-2">
                <InfoRow label="المحافظة" value={selected.governorate} />
                <InfoRow label="العنوان" value={selected.address} />
              </div>
            </div>

            <div className="pt-4 flex items-center justify-between">
              <span className="text-sm font-bold text-gray-500">الإجمالي</span>
              <span className="text-xl font-black text-gray-900">{selected.total.toLocaleString()} EGP</span>
            </div>

            {(selected.depositAmount || selected.affiliateName || selected.pointsRedeemed || selected.pointsEarned || selected.affiliateCommission) && (
              <div className="pt-4 space-y-2">
                {selected.depositAmount ? (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 flex items-center justify-between">
                    <span className="text-xs font-bold text-yellow-700 flex items-center gap-1.5"><Banknote size={13} /> العربون المطلوب</span>
                    <span className="text-sm font-black text-yellow-800">{selected.depositAmount.toLocaleString()} EGP</span>
                  </div>
                ) : null}
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">النقاط والعمولة</p>
                {selected.affiliateName ? <InfoRow label="المسوق" value={selected.affiliateName} /> : <InfoRow label="المسوق" value="بدون مسوق" />}
                {selected.affiliateCommission ? <InfoRow label="عمولة الإحالة" value={`${selected.affiliateCommission.toLocaleString()} EGP`} /> : null}
                {selected.pointsRedeemed ? <InfoRow label="نقاط مستخدمة" value={`${selected.pointsRedeemed} نقطة (-${(selected.pointsDiscount || 0).toLocaleString()} EGP)`} /> : null}
                {selected.pointsEarned ? (
                  <div className={`flex items-center justify-between p-2 rounded-lg ${selected.pointsConfirmed ? "bg-green-50" : "bg-yellow-50"}`}>
                    <span className="text-xs font-bold text-gray-500">نقاط مكتسبة</span>
                    <span className={`text-xs font-bold ${selected.pointsConfirmed ? "text-green-700" : "text-yellow-700"}`}>
                      {selected.pointsEarned} نقطة {selected.pointsConfirmed ? "✓ تم الإضافة" : "(انتظار الموافقة)"}
                    </span>
                  </div>
                ) : null}
              </div>
            )}

            <div className="pt-4 text-xs text-gray-400">
              {new Date(selected.createdAt).toLocaleString("ar-EG")}
            </div>
          </div>

          {selected.status === "pending" || selected.status === "processing" ? (
            <div className="space-y-3 pt-2 border-t border-gray-100">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">إجراءات سريعة</p>
              <button
                onClick={() => handleConfirmWithPoints(selected)}
                className="w-full py-3 rounded-xl text-sm font-black border border-green-200 text-green-700 bg-green-50 hover:bg-green-100 transition-colors flex items-center justify-center gap-2"
              >
                <Check size={16} />
                ✅ تأكيد + إعطاء النقاط + إرسال واتساب
              </button>
              <button
                onClick={() => handleRejectWithoutPoints(selected)}
                className="w-full py-3 rounded-xl text-sm font-black border border-red-200 text-red-700 bg-red-50 hover:bg-red-100 transition-colors flex items-center justify-center gap-2"
              >
                <X size={16} />
                ❌ رفض بدون نقاط
              </button>
              <button
                onClick={() => {
                  const msg = buildWhatsAppMessage(selected, selected.status);
                  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`, "_blank");
                }}
                className="w-full py-2.5 rounded-xl text-sm font-bold border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
              >
                <MessageCircle size={15} />
                إرسال واتساب فقط
              </button>
            </div>
          ) : null}

          <div className="space-y-3 pt-2">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">تحديث الحالة</p>
            <div className="grid grid-cols-2 gap-2">
              {(["pending", "processing", "shipped", "confirmed", "cancelled"] as OrderStatus[]).map(s => {
                const styleMap: Record<OrderStatus, string> = {
                  pending: selected.status === s ? "bg-yellow-500 text-white border-yellow-500" : "border-gray-200 text-gray-500 hover:bg-yellow-50",
                  processing: selected.status === s ? "bg-blue-600 text-white border-blue-600" : "border-gray-200 text-gray-500 hover:bg-blue-50",
                  shipped: selected.status === s ? "bg-purple-600 text-white border-purple-600" : "border-gray-200 text-gray-500 hover:bg-purple-50",
                  confirmed: selected.status === s ? "bg-green-600 text-white border-green-600" : "border-gray-200 text-gray-500 hover:bg-green-50",
                  cancelled: selected.status === s ? "bg-red-500 text-white border-red-500" : "border-gray-200 text-gray-500 hover:bg-red-50",
                };
                return (
                  <button
                    key={s}
                    onClick={() => handleStatusChange(selected.id, s)}
                    className={`py-2 rounded-xl text-xs font-bold border transition-all ${styleMap[s]}`}
                  >
                    {ORDER_STATUS_LABELS[s]}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => { if (confirm("هل أنت متأكد من حذف هذا الطلب؟")) handleDelete(selected.id); }}
              className="w-full py-2.5 rounded-xl text-sm font-bold border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
            >
              حذف الطلب
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="بحث بالاسم أو المنتج..."
            className="w-full border border-gray-200 rounded-xl pr-10 pl-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {([["all", "الكل"], ["pending", "استلام"], ["processing", "تجهيز"], ["shipped", "شحن"], ["confirmed", "مكتمل"], ["cancelled", "ملغي"]] as const).map(([val, label]) => (
            <button
              key={val}
              onClick={() => setStatusFilter(val as any)}
              className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all ${statusFilter === val ? "bg-black text-white border-black" : "border-gray-200 text-gray-500 hover:bg-gray-50"}`}
            >
              {label}
            </button>
          ))}
          <button onClick={refresh} className="p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-500">
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center">
          <ShoppingBag size={40} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500 font-medium">لا توجد طلبات</p>
          <p className="text-gray-400 text-sm mt-1">ستظهر الطلبات هنا بعد إتمام العملاء للشراء</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-50">
            <p className="text-sm font-bold text-gray-500">{filtered.length} طلب</p>
          </div>
          <div className="divide-y divide-gray-50">
            {filtered.map(order => (
              <button
                key={order.id}
                onClick={() => setSelected(order)}
                className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50/50 transition-colors text-right"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <ShoppingBag size={16} className="text-gray-500" />
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-sm">{order.userName}</p>
                    <p className="text-gray-400 text-xs mt-0.5 line-clamp-1 max-w-[200px]">{order.productName}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <p className="text-gray-300 text-xs">{new Date(order.createdAt).toLocaleDateString("ar-EG")}</p>
                      {order.affiliateName && order.affiliateName !== "بدون مسوق" && (
                        <span className="text-[10px] font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">🤝 {order.affiliateName}</span>
                      )}
                      {order.depositAmount ? (
                        <span className="text-[10px] font-bold text-yellow-700 bg-yellow-50 px-2 py-0.5 rounded-full">💳 {order.depositAmount} EGP</span>
                      ) : null}
                    </div>
                  </div>
                </div>
                <div className="text-left flex-shrink-0">
                  <p className="font-black text-gray-900 text-sm">{order.total.toLocaleString()} EGP</p>
                  <OrderStatusBadge status={order.status} />
                  {!order.pointsConfirmed && (order.pointsEarned || 0) > 0 && order.status !== "cancelled" && (
                    <span className="text-[10px] text-yellow-600 font-bold">⏳ نقاط معلقة</span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-xs text-gray-400 font-medium whitespace-nowrap">{label}</span>
      <span className="text-sm font-bold text-gray-700 text-left">{value}</span>
    </div>
  );
}
