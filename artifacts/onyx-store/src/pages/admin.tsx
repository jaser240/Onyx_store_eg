import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  useListProducts, useCreateProduct, useUpdateProduct, useDeleteProduct,
  useListCategories, useCreateCategory, useGetStoreStats,
  getListProductsQueryKey, getGetStoreStatsQueryKey, setAuthTokenGetter
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Loader2, Plus, Edit, Trash2, LayoutDashboard, Package, Users, ShoppingBag,
  LogOut, X, Upload, ChevronRight, Check, AlertCircle, Search, RefreshCw, ArrowLeft
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { getAllUsers } from "@/hooks/useAuth";
import { getAllOrders, updateOrderStatus, deleteOrder, type SavedOrder } from "@/lib/orders";
import { useLocation, Link } from "wouter";

const ADMIN_PHONE = "01214540370";
const ADMIN_PASS_HASH = "015512705935mki";

type AdminTab = "dashboard" | "products" | "users" | "orders";

const BASE_URL = import.meta.env.BASE_URL || "/";

async function uploadFile(file: File, type: "image" | "video"): Promise<string> {
  const form = new FormData();
  form.append("file", file);

  const boundary = "----FormBoundary" + Math.random().toString(36).slice(2);
  const body = await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const arr = reader.result as ArrayBuffer;
      const enc = new TextEncoder();
      const header = enc.encode(
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${file.name}"\r\nContent-Type: ${file.type}\r\n\r\n`
      );
      const footer = enc.encode(`\r\n--${boundary}--\r\n`);
      const result = new Uint8Array(header.byteLength + arr.byteLength + footer.byteLength);
      result.set(new Uint8Array(header), 0);
      result.set(new Uint8Array(arr), header.byteLength);
      result.set(new Uint8Array(footer), header.byteLength + arr.byteLength);
      resolve(result.buffer);
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });

  const apiBase = BASE_URL.replace(/\/$/, "");
  const res = await fetch(`${apiBase}/api/uploads/${type}`, {
    method: "POST",
    headers: { "Content-Type": `multipart/form-data; boundary=${boundary}` },
    body,
  });
  if (!res.ok) throw new Error("Upload failed");
  const data = await res.json();
  return data.url;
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

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    const cleaned = phone.replace(/\s/g, "");
    if (cleaned === ADMIN_PHONE && password === ADMIN_PASS_HASH) {
      setIsAuthenticated(true);
      localStorage.setItem("onyx_admin_auth", "true");
      setAuthTokenGetter(() => "ONYX_ADMIN_2024");
    } else {
      setLoginError("رقم الهاتف أو كلمة المرور غير صحيحة");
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
              <label className="block text-sm font-bold text-gray-700 mb-2">رقم الهاتف</label>
              <input
                type="tel"
                value={phone}
                onChange={e => { setPhone(e.target.value); setLoginError(""); }}
                placeholder="01XXXXXXXXX"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black transition-all"
                dir="ltr"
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

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: "dashboard", label: "الرئيسية", icon: <LayoutDashboard size={18} /> },
    { id: "products", label: "المنتجات", icon: <Package size={18} /> },
    { id: "users", label: "المستخدمون", icon: <Users size={18} /> },
    { id: "orders", label: "الطلبات", icon: <ShoppingBag size={18} /> },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex" dir="rtl">
      {/* Sidebar overlay on mobile */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/30 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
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

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => { setActiveTab(item.id); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all text-right ${activeTab === item.id ? "bg-black text-white" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
            >
              {item.icon}
              {item.label}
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

      {/* Main Content */}
      <main className="flex-1 min-w-0 flex flex-col">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button className="md:hidden p-2 rounded-lg hover:bg-gray-50" onClick={() => setSidebarOpen(!sidebarOpen)}>
              <LayoutDashboard size={20} className="text-gray-600" />
            </button>
            <h1 className="text-lg font-black text-gray-900">
              {navItems.find(n => n.id === activeTab)?.label}
            </h1>
          </div>
          <div className="text-sm text-gray-400">مرحباً، Admin</div>
        </header>

        <div className="flex-1 p-6">
          {activeTab === "dashboard" && <DashboardTab onNavigate={setActiveTab} />}
          {activeTab === "products" && <ProductsTab />}
          {activeTab === "users" && <UsersTab />}
          {activeTab === "orders" && <OrdersTab />}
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
  const orders = getAllOrders();
  const users = getAllUsers();

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="إجمالي المنتجات" value={isLoading ? "..." : (stats?.totalProducts ?? 0)} icon={<Package size={20} />} color="blue" onClick={() => onNavigate("products")} />
        <StatCard title="المستخدمون" value={users.length} icon={<Users size={20} />} color="green" onClick={() => onNavigate("users")} />
        <StatCard title="الطلبات" value={orders.length} icon={<ShoppingBag size={20} />} color="orange" onClick={() => onNavigate("orders")} />
        <StatCard title="نفد المخزون" value={isLoading ? "..." : (stats?.outOfStockCount ?? 0)} icon={<AlertCircle size={20} />} color="red" />
      </div>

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
            <h3 className="font-black text-gray-900">تفصيل المنتجات</h3>
          </div>
          <div className="space-y-3">
            {[
              { label: "كولكشن جديد", value: stats?.newCollectionCount ?? 0, color: "bg-blue-100 text-blue-700" },
              { label: "الأكثر مبيعاً", value: stats?.bestSellersCount ?? 0, color: "bg-green-100 text-green-700" },
              { label: "إصدار محدود", value: stats?.limitedEditionCount ?? 0, color: "bg-purple-100 text-purple-700" },
            ].map(item => (
              <div key={item.label} className="flex items-center justify-between py-2">
                <span className="text-sm text-gray-600">{item.label}</span>
                <span className={`text-xs font-bold px-3 py-1 rounded-full ${item.color}`}>{isLoading ? "..." : item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function OrderStatusBadge({ status }: { status: SavedOrder["status"] }) {
  const styles: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-700",
    confirmed: "bg-green-100 text-green-700",
    cancelled: "bg-red-100 text-red-700",
  };
  const labels: Record<string, string> = {
    pending: "قيد الانتظار",
    confirmed: "مؤكد",
    cancelled: "ملغي",
  };
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${styles[status]}`}>
      {labels[status]}
    </span>
  );
}

function ProductsTab() {
  const { data: productsData, isLoading } = useListProducts();
  const deleteProduct = useDeleteProduct();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editData, setEditData] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const products = productsData?.products ?? [];
  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.category.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = (id: number) => {
    deleteProduct.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStoreStatsQueryKey() });
        setDeleteConfirm(null);
      }
    });
  };

  if (showForm || editData) {
    return (
      <ProductFormPage
        initialData={editData}
        onBack={() => { setShowForm(false); setEditData(null); }}
        onSuccess={() => { setShowForm(false); setEditData(null); queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() }); }}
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

      {isLoading ? (
        <div className="flex justify-center py-16"><Loader2 className="animate-spin w-8 h-8 text-gray-400" /></div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center">
          <Package size={40} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500 font-medium">لا توجد منتجات</p>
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
                          <p className="text-xs text-gray-400 mt-0.5">{product.category}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 font-bold text-gray-900 whitespace-nowrap">{product.price.toLocaleString()} EGP</td>
                    <td className="px-4 py-4">
                      <SectionBadge section={product.section} />
                    </td>
                    <td className="px-4 py-4">
                      {product.inStock ? (
                        <span className="flex items-center gap-1.5 text-green-600 text-xs font-bold">
                          <span className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                          متوفر
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-red-500 text-xs font-bold">
                          <span className="w-1.5 h-1.5 bg-red-500 rounded-full" />
                          نفد
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2 justify-end">
                        <button
                          onClick={() => setEditData(product)}
                          className="p-2 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors"
                          title="تعديل"
                        >
                          <Edit size={15} />
                        </button>
                        {deleteConfirm === product.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleDelete(product.id)}
                              className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition-colors font-bold text-xs"
                            >
                              تأكيد
                            </button>
                            <button
                              onClick={() => setDeleteConfirm(null)}
                              className="p-2 rounded-lg text-gray-400 hover:bg-gray-50 transition-colors text-xs"
                            >
                              إلغاء
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setDeleteConfirm(product.id)}
                            className="p-2 rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                            title="حذف"
                          >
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

const productSchema = z.object({
  name: z.string().min(1, "الاسم مطلوب"),
  description: z.string().optional(),
  price: z.coerce.number().min(0, "السعر يجب أن يكون موجباً"),
  imageUrl: z.string().min(1, "صورة المنتج مطلوبة"),
  category: z.string().min(1, "الفئة مطلوبة"),
  section: z.enum(["new_collection", "best_sellers", "limited_edition"]),
  inStock: z.boolean().default(true),
  limitedEditionExpiry: z.string().optional().nullable(),
});

type ProductFormValues = z.infer<typeof productSchema>;

function ProductFormPage({ initialData, onBack, onSuccess }: { initialData?: any; onBack: () => void; onSuccess: () => void }) {
  const { data: categories } = useListCategories();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const queryClient = useQueryClient();

  const [imageUploading, setImageUploading] = useState(false);
  const [videoUploading, setVideoUploading] = useState(false);
  const [imagePreview, setImagePreview] = useState(initialData?.imageUrl || "");
  const [videoUrl, setVideoUrl] = useState("");
  const [uploadError, setUploadError] = useState("");
  const imgRef = useRef<HTMLInputElement>(null);
  const vidRef = useRef<HTMLInputElement>(null);

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: initialData ? {
      name: initialData.name,
      description: initialData.description || "",
      price: initialData.price,
      imageUrl: initialData.imageUrl,
      category: initialData.category,
      section: initialData.section,
      inStock: initialData.inStock,
      limitedEditionExpiry: initialData.limitedEditionExpiry || "",
    } : {
      name: "", description: "", price: 0, imageUrl: "", category: "",
      section: "new_collection", inStock: true, limitedEditionExpiry: "",
    },
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageUploading(true);
    setUploadError("");
    try {
      const url = await uploadFile(file, "image");
      const fullUrl = `${window.location.origin}${url}`;
      form.setValue("imageUrl", fullUrl);
      setImagePreview(fullUrl);
    } catch {
      setUploadError("فشل رفع الصورة، حاول مرة أخرى");
    } finally {
      setImageUploading(false);
    }
  };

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
    const payload = {
      ...data,
      limitedEditionExpiry: data.section === "limited_edition" && data.limitedEditionExpiry
        ? new Date(data.limitedEditionExpiry).toISOString() : null
    };

    if (initialData) {
      updateProduct.mutate({ id: initialData.id, data: payload }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
          onSuccess();
        }
      });
    } else {
      createProduct.mutate({ data: payload }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetStoreStatsQueryKey() });
          onSuccess();
        }
      });
    }
  };

  const isPending = createProduct.isPending || updateProduct.isPending;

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
              <label className="block text-sm font-bold text-gray-700 mb-2">الفئة <span className="text-red-500">*</span></label>
              <select {...form.register("category")} className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-black/10 bg-white">
                <option value="">اختر فئة</option>
                {categories?.categories.map(cat => (
                  <option key={cat.id} value={cat.slug}>{cat.name}</option>
                ))}
              </select>
              {form.formState.errors.category && <p className="text-red-500 text-xs mt-1">{form.formState.errors.category.message}</p>}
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
                <button
                  type="button"
                  onClick={() => form.setValue("inStock", true)}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-bold border transition-all ${form.watch("inStock") ? "bg-green-600 text-white border-green-600" : "border-gray-200 text-gray-500"}`}
                >
                  متوفر
                </button>
                <button
                  type="button"
                  onClick={() => form.setValue("inStock", false)}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-bold border transition-all ${!form.watch("inStock") ? "bg-red-500 text-white border-red-500" : "border-gray-200 text-gray-500"}`}
                >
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

            <div className="col-span-2">
              <label className="block text-sm font-bold text-gray-700 mb-3">صورة المنتج <span className="text-red-500">*</span></label>
              <div className="flex gap-4">
                {imagePreview && (
                  <img src={imagePreview} alt="preview" className="w-24 h-28 object-cover rounded-xl border border-gray-200 flex-shrink-0" />
                )}
                <div className="flex-1 space-y-3">
                  <button
                    type="button"
                    onClick={() => imgRef.current?.click()}
                    disabled={imageUploading}
                    className="w-full border-2 border-dashed border-gray-200 rounded-xl py-4 flex items-center justify-center gap-2 text-sm font-medium text-gray-500 hover:border-gray-400 hover:text-gray-700 transition-colors"
                  >
                    {imageUploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                    {imageUploading ? "جاري الرفع..." : "رفع صورة"}
                  </button>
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
              <label className="block text-sm font-bold text-gray-700 mb-3">فيديو الكولكشن (اختياري)</label>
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
                {videoUrl && (
                  <video src={videoUrl} controls className="w-full rounded-xl max-h-48 bg-gray-100" />
                )}
                <input ref={vidRef} type="file" accept="video/mp4,video/webm,video/mov,video/avi" className="hidden" onChange={handleVideoUpload} />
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
            <button
              type="button"
              onClick={onBack}
              className="px-6 border border-gray-200 text-gray-600 font-bold rounded-xl py-3 hover:bg-gray-50 transition-colors"
            >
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
            {filtered.map((user, i) => (
              <div key={i} className="flex items-center gap-4 px-6 py-4 hover:bg-gray-50/50 transition-colors">
                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <span className="text-gray-600 font-bold text-sm">{user.name.charAt(0)}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-gray-900 text-sm">{user.name}</p>
                  <p className="text-gray-400 text-xs mt-0.5">
                    {user.phone ? `📱 ${user.phone}` : user.email ? `📧 ${user.email}` : "—"}
                  </p>
                </div>
                {user.registeredAt && (
                  <p className="text-xs text-gray-300 whitespace-nowrap">
                    {new Date(user.registeredAt).toLocaleDateString("ar-EG")}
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

function OrdersTab() {
  const [orders, setOrders] = useState(getAllOrders);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<SavedOrder | null>(null);
  const [statusFilter, setStatusFilter] = useState<SavedOrder["status"] | "all">("all");

  const refresh = () => setOrders(getAllOrders());

  const filtered = orders.filter(o => {
    const matchSearch = o.userName.toLowerCase().includes(search.toLowerCase()) ||
      o.productName.toLowerCase().includes(search.toLowerCase()) ||
      o.governorate.includes(search);
    const matchStatus = statusFilter === "all" || o.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const handleStatusChange = (id: string, status: SavedOrder["status"]) => {
    updateOrderStatus(id, status);
    refresh();
    if (selected?.id === id) setSelected(prev => prev ? { ...prev, status } : null);
  };

  const handleDelete = (id: string) => {
    deleteOrder(id);
    refresh();
    if (selected?.id === id) setSelected(null);
  };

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

            <div className="pt-4 text-xs text-gray-400">
              {new Date(selected.createdAt).toLocaleString("ar-EG")}
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">تحديث الحالة</p>
            <div className="flex gap-2">
              {(["pending", "confirmed", "cancelled"] as const).map(s => {
                const labels = { pending: "قيد الانتظار", confirmed: "مؤكد", cancelled: "ملغي" };
                const styles = {
                  pending: selected.status === s ? "bg-yellow-500 text-white border-yellow-500" : "border-gray-200 text-gray-500 hover:bg-yellow-50",
                  confirmed: selected.status === s ? "bg-green-600 text-white border-green-600" : "border-gray-200 text-gray-500 hover:bg-green-50",
                  cancelled: selected.status === s ? "bg-red-500 text-white border-red-500" : "border-gray-200 text-gray-500 hover:bg-red-50",
                };
                return (
                  <button
                    key={s}
                    onClick={() => handleStatusChange(selected.id, s)}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${styles[s]}`}
                  >
                    {labels[s]}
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
        <div className="flex gap-2">
          {([["all","الكل"],["pending","انتظار"],["confirmed","مؤكد"],["cancelled","ملغي"]] as const).map(([val, label]) => (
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
                className="w-full flex items-center gap-4 px-6 py-4 hover:bg-gray-50/50 transition-colors text-right"
              >
                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <span className="text-gray-600 font-bold text-sm">{order.userName.charAt(0)}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-gray-900 text-sm">{order.userName}</p>
                  <p className="text-gray-400 text-xs mt-0.5 truncate">{order.productName || "طلب متعدد"} · {order.governorate}</p>
                </div>
                <div className="text-left flex-shrink-0 space-y-1">
                  <p className="text-sm font-bold text-gray-900">{order.total.toLocaleString()} EGP</p>
                  <OrderStatusBadge status={order.status} />
                </div>
                <ChevronRight size={16} className="text-gray-300 flex-shrink-0" />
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
      <span className="text-xs text-gray-400 whitespace-nowrap">{label}</span>
      <span className="text-sm font-bold text-gray-900 text-left">{value || "—"}</span>
    </div>
  );
}
